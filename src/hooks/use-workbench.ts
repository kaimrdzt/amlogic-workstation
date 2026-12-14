import { useCallback, useEffect, useRef, useState } from "react";
import { judgeDevice } from "@/lib/device";
import type { CliInfo, DeviceState, LogEntry, LogTag, PushLog } from "@/types";

const MAX_LOGS = 800;
const TRIM_LOGS = 600;

export function useWorkbench(defaultPort: string) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [device, setDevice] = useState<DeviceState>({ text: "未检测（点刷新）", tone: "idle" });
  const [info, setInfo] = useState<CliInfo | null>(null);

  const seq = useRef(0);
  const bootLogged = useRef(false);
  const portRef = useRef(defaultPort);
  portRef.current = defaultPort;

  const pushLog = useCallback<PushLog>((tag: LogTag, msg: string) => {
    setLogs((prev) => {
      seq.current += 1;
      const next = prev.concat({ id: seq.current, tag, msg });
      return next.length > MAX_LOGS ? next.slice(next.length - TRIM_LOGS) : next;
    });
  }, []);

  useEffect(() => {
    const api = window.amlusb;
    if (!api) {
      pushLog("[ERR]", "未检测到桌面运行时，请使用打包后的 amlusb 桌面版");
      pushLog("[SYS]", "浏览器预览模式下 CLI 与串口功能不可用");
      return;
    }
    const offLog = api.onLog((entry) => pushLog(entry.tag, entry.msg));
    const offBusy = api.onBusy(setBusy);
    let cancelled = false;
    void api.info().then((result) => {
      if (cancelled) return;
      setInfo(result);
      if (bootLogged.current) return;
      bootLogged.current = true;
      pushLog("[SYS]", `Amlogic 工作站启动 — amlusb.exe: ${result.exe}`);
      if (!result.exists) {
        pushLog("[ERR]", "未找到 amlusb.exe，请将本程序与 amlusb.exe 放同一目录");
      } else {
        pushLog(
          "[SYS]",
          `设备操作前请短接进 ROM（1b8e:c003），串口默认 ${portRef.current}`,
        );
      }
    });
    return () => {
      cancelled = true;
      offLog();
      offBusy();
    };
  }, [pushLog]);

  const run = useCallback(
    async (args: string[]) => {
      const api = window.amlusb;
      if (!api) {
        pushLog("[ERR]", "未检测到桌面运行时，无法执行 CLI");
        return;
      }
      await api.run(args);
    },
    [pushLog],
  );

  const refresh = useCallback(async () => {
    const api = window.amlusb;
    if (!api) {
      pushLog("[ERR]", "未检测到桌面运行时，无法执行 CLI");
      return;
    }
    const result = await api.refresh();
    if (!result.ok || result.timedOut || !result.capture) return;
    const present = judgeDevice(result.capture.text, result.capture.code);
    setDevice(
      present
        ? { text: "在位 (1b8e:c003)", tone: "ok" }
        : { text: "未接入 (1b8e:c003)", tone: "warn" },
    );
  }, [pushLog]);

  const kill = useCallback(async () => {
    await window.amlusb?.kill();
  }, []);

  return { logs, busy, device, info, run, refresh, kill, pushLog };
}
