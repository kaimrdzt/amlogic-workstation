// Electron 主进程：托管 amlusb.exe CLI（GBK 输出解码、逐行推送）、文件对话框、Web Serial 权限
const { app, BrowserWindow, Menu, dialog, ipcMain, session } = require("electron");
const { execFile, spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

let win = null;
let busy = false;
let currentChild = null;
// Web Serial 的端口选择由渲染进程通过 IPC 指定，select-serial-port 时使用
let serialTarget = "";

const utf8Fatal = new TextDecoder("utf-8", { fatal: true });
const gbk = new TextDecoder("gbk");

// CLI 输出实测为 GBK；若某行是合法 UTF-8（纯 ASCII 或真 UTF-8）则按 UTF-8 处理
function decodeLine(bytes) {
  try {
    return utf8Fatal.decode(bytes);
  } catch {
    return gbk.decode(bytes);
  }
}

function cliInfo() {
  const candidates = [];
  if (process.env.AMLUSB_CLI_DIR) candidates.push(process.env.AMLUSB_CLI_DIR);
  if (app.isPackaged) {
    candidates.push(path.join(process.resourcesPath, "amlusb"));
  } else {
    candidates.push("D:\\b860\\out\\amlusb\\dist");
  }
  candidates.push(path.join(app.getAppPath(), "vendor", "amlusb"));

  let dir = candidates[candidates.length - 1] || "";
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, "amlusb.exe"))) {
      dir = candidate;
      break;
    }
  }

  // 原 GUI 直接继承进程 cwd，audit 依赖 cmdlists 相对路径；
  // 这里优先使用仓库根目录（preflight 的 out/amlusb、tools/amlusb 相对路径也能命中）
  const workCandidates = [process.env.AMLUSB_WORK_DIR, "D:\\b860", dir].filter(Boolean);
  let cwd = dir;
  for (const candidate of workCandidates) {
    if (fs.existsSync(path.join(candidate, "tools", "amlusb", "cmdlists"))) {
      cwd = candidate;
      break;
    }
  }
  if (process.env.AMLUSB_WORK_DIR && fs.existsSync(process.env.AMLUSB_WORK_DIR)) {
    cwd = process.env.AMLUSB_WORK_DIR;
  }

  const exe = path.join(dir, "amlusb.exe");
  return { exe, cwd, exists: fs.existsSync(exe) };
}

function resolveCmdList(relPath) {
  const info = cliInfo();
  const bases = [path.dirname(info.exe), info.cwd, path.join(info.cwd, "tools", "amlusb")];
  for (const base of bases) {
    const candidate = path.join(base, "cmdlists", relPath);
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.join(info.cwd, "cmdlists", relPath);
}

function materializeArgs(args) {
  return args.map((arg) =>
    arg.startsWith("cmdlists/") ? resolveCmdList(arg.slice("cmdlists/".length)) : arg,
  );
}

function quoteArg(arg) {
  return /[\s"]/.test(arg) ? `"${arg}"` : arg;
}

function emitLog(tag, msg) {
  if (win && !win.isDestroyed()) win.webContents.send("log:line", { tag, msg });
}

function emitBusy(value) {
  if (win && !win.isDestroyed()) win.webContents.send("cli:busy", value);
}

function createSplitter(onLine) {
  let pending = Buffer.alloc(0);
  return {
    push(chunk) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      pending = pending.length ? Buffer.concat([pending, buf]) : buf;
      for (;;) {
        const index = pending.indexOf(0x0a);
        if (index < 0) break;
        let line = pending.subarray(0, index);
        pending = pending.subarray(index + 1);
        if (line.length && line[line.length - 1] === 0x0d) line = line.subarray(0, line.length - 1);
        if (line.length > 0) onLine(decodeLine(line));
      }
    },
    flush() {
      if (!pending.length) return;
      const text = decodeLine(pending);
      pending = Buffer.alloc(0);
      if (text.trim().length > 0) onLine(text);
    },
  };
}

// 启动 CLI 子进程；stream=true 时逐行推送 [CLI] 日志，timeoutMs 到期后强杀
function runProcess(info, args, stream, timeoutMs) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(info.exe, args, { cwd: info.cwd, windowsHide: true });
    } catch (error) {
      emitLog("[ERR]", `CreateProcess 失败: ${error.message}`);
      resolve({ code: -1, text: "" });
      return;
    }
    currentChild = child;
    const lines = [];
    const splitter = createSplitter((line) => {
      lines.push(line);
      if (stream) emitLog("[CLI]", line);
    });

    let timer = null;
    if (timeoutMs) {
      timer = setTimeout(() => {
        try {
          child.kill();
        } catch {
          /* 忽略 */
        }
      }, timeoutMs);
    }

    let settled = false;
    const finish = (code) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      splitter.flush();
      if (currentChild === child) currentChild = null;
      resolve({ code, text: lines.join("\n") });
    };

    child.stdout.on("data", (chunk) => splitter.push(chunk));
    child.stderr.on("data", (chunk) => splitter.push(chunk));
    child.on("error", (error) => {
      emitLog("[ERR]", `CreateProcess 失败: ${error.message}`);
      finish(-1);
    });
    child.on("close", (code) => finish(code === null ? -1 : code));
  });
}

async function execStreaming(info, args, timeoutMs) {
  emitLog("[CLI]", `> amlusb.exe ${args.map(quoteArg).join(" ")}`);
  const result = await runProcess(info, args, true, timeoutMs);
  emitLog("[CLI]", `exit=${result.code}${result.code === 0 ? " ✓" : ""}`);
  return result;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1346,
    height: 933,
    resizable: false, // 固定窗口尺寸，避免拉伸导致布局/字号变化
    maximizable: false,
    fullscreenable: false,
    backgroundColor: "#F8FAFC",
    title: "Amlogic 工作站",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // 窗口被遮挡时不节流渲染与定时器，保证 CLI 日志/终端持续刷新
      backgroundThrottling: false,
    },
  });

  Menu.setApplicationMenu(null);

  // 右键菜单：Electron 默认不弹菜单，需显式处理（选中文字→复制、输入框→剪切/粘贴）
  win.webContents.on("context-menu", (_event, params) => {
    const target = win;
    if (!target) return;
    const template = [];
    if (params.isEditable) {
      template.push(
        { label: "剪切", enabled: params.editFlags.canCut, click: () => target.webContents.cut() },
        { label: "复制", enabled: params.editFlags.canCopy, click: () => target.webContents.copy() },
        { label: "粘贴", enabled: params.editFlags.canPaste, click: () => target.webContents.paste() },
        { type: "separator" },
        {
          label: "全选",
          enabled: params.editFlags.canSelectAll,
          click: () => target.webContents.selectAll(),
        },
      );
    } else if (params.selectionText.trim().length > 0) {
      template.push({ label: "复制", click: () => target.webContents.copy() });
    } else {
      template.push({ label: "刷新", click: () => target.webContents.reload() });
    }
    try {
      Menu.buildFromTemplate(template).popup({ window: target });
    } catch (error) {
      console.log(`[ctx] popup error: ${error.message}`);
    }
  });

  if (!app.isPackaged && process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.on("closed", () => {
    win = null;
  });
}

function registerIpc() {
  ipcMain.handle("cli:info", () => cliInfo());

  ipcMain.handle("cli:run", async (_event, rawArgs) => {
    if (busy) {
      emitLog("[UI]", "!! 已有操作在执行，请等待");
      return { ok: false, error: "busy" };
    }
    const info = cliInfo();
    if (!info.exists) {
      emitLog("[ERR]", `找不到 amlusb.exe（应与本程序同目录）: ${info.exe}`);
      return { ok: false, error: "missing" };
    }
    const args = Array.isArray(rawArgs) ? rawArgs.map(String) : [];
    busy = true;
    emitBusy(true);
    const result = await execStreaming(info, materializeArgs(args));
    busy = false;
    emitBusy(false);
    return { ok: result.code >= 0, code: result.code };
  });

  // 刷新状态：identify（流式日志）→ list（静默捕获，8s 超时），全程占用 busy
  ipcMain.handle("cli:refresh", async () => {
    if (busy) {
      emitLog("[UI]", "!! 已有操作在执行，请等待");
      return { ok: false };
    }
    const info = cliInfo();
    if (!info.exists) {
      emitLog("[ERR]", `找不到 amlusb.exe（应与本程序同目录）: ${info.exe}`);
      return { ok: false };
    }
    busy = true;
    emitBusy(true);
    try {
      const identify = await Promise.race([
        execStreaming(info, ["identify"], 30000),
        new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), 30000)),
      ]);
      if (identify && identify.timedOut) {
        emitLog("[UI]", "!! 设备状态刷新超时（identify 仍在执行）");
        return { ok: true, timedOut: true };
      }
      const capture = await runProcess(info, ["list"], false, 8000);
      return { ok: true, capture: { code: capture.code, text: capture.text } };
    } finally {
      busy = false;
      emitBusy(false);
    }
  });

  ipcMain.handle("cli:kill", () => {
    if (!currentChild) return;
    try {
      currentChild.kill();
      emitLog("[UI]", "已请求终止当前 amlusb.exe");
    } catch {
      /* 忽略 */
    }
  });

  ipcMain.handle("dialog:open", async (_event, kind) => {
    const filters =
      kind === "usb"
        ? [
            { name: "USB 载荷", extensions: ["USB", "bin"] },
            { name: "所有文件", extensions: ["*"] },
          ]
        : kind === "img"
          ? [
              { name: "分区镜像", extensions: ["img", "bin"] },
              { name: "所有文件", extensions: ["*"] },
            ]
          : [
              { name: "镜像", extensions: ["bin", "USB"] },
              { name: "所有文件", extensions: ["*"] },
            ];
    const result = await dialog.showOpenDialog(win, { properties: ["openFile"], filters });
    return result.canceled ? null : (result.filePaths[0] ?? null);
  });

  ipcMain.handle("dialog:save", async (_event, defaultName) => {
    const result = await dialog.showSaveDialog(win, {
      defaultPath: defaultName,
      filters: [{ name: "二进制", extensions: ["bin"] }],
    });
    return result.canceled ? null : (result.filePath ?? null);
  });

  ipcMain.handle("fs:exists", (_event, filePath) => {
    try {
      return fs.statSync(String(filePath)).isFile();
    } catch {
      return false;
    }
  });

  // 枚举串口（与 Chromium 的 USB 串口枚举互补，用于下拉展示）
  ipcMain.handle("serial:list", () => {
    return new Promise((resolve) => {
      execFile(
        "powershell.exe",
        [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          "[System.IO.Ports.SerialPort]::GetPortNames() | Sort-Object",
        ],
        { windowsHide: true, timeout: 8000 },
        (error, stdout) => {
          if (error) {
            resolve([]);
            return;
          }
          const ports = stdout
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => /^COM\d+$/i.test(line))
            .sort((a, b) => Number(a.slice(3)) - Number(b.slice(3)));
          resolve(ports);
        },
      );
    });
  });

  ipcMain.handle("serial:target", (_event, portName) => {
    serialTarget = String(portName || "");
  });
}

app.whenReady().then(() => {
  const ses = session.defaultSession;
  // Web Serial：由主进程按渲染进程指定的端口自动应答选择框
  ses.on("select-serial-port", (event, portList, _webContents, callback) => {
    event.preventDefault();
    const target =
      portList.find((port) => String(port.portName).toLowerCase() === serialTarget.toLowerCase()) ||
      portList[0];
    callback(target ? target.portId : "");
  });
  ses.setPermissionCheckHandler(
    (_webContents, permission) =>
      permission === "serial" || permission === "clipboard-sanitized-write",
  );
  ses.setDevicePermissionHandler((details) => details.deviceType === "serial");

  registerIpc();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// 退出时确保没有遗留的 amlusb.exe 子进程
app.on("before-quit", () => {
  if (!currentChild) return;
  try {
    currentChild.kill();
  } catch {
    /* 忽略 */
  }
});
