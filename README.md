# 🔌 Amlogic 工作站 (amlusb-desktop)

> 🖥️ 晶晨（Amlogic）USB 注入 / 刷机 / 命令审计 —— 桌面工作台
> 单个便携 exe 📦，复制到任意 Windows 机器即可运行，无需安装！

[![Electron](https://img.shields.io/badge/Electron-45-blue?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

---

## ✨ 功能特性

- 🔄 **设备管理** —— 刷新状态、读 ChipID、预检、审计计划，实时设备徽章
- ⚡ **注入烧录代理** —— DDR + U-Boot 注入 RAM，**不动 flash**，可反复执行
- 🚀 **任意 U-Boot / chainload** —— 自定义载荷注入、跳板执行、dump 原厂 U-Boot
- 💾 **分区刷写** —— flash / dtb 分区镜像刷写，bootloader 防呆勾选 🛡️
- 🧰 **U-Boot 命令透传** —— bulkcmd 批量命令、burn_complete、串口探测
- 🖥️ **串口终端** —— Web Serial 直连、ANSI 彩色解析、错误/警告/成功自动着色 🟡🔴🟢
- 📜 **命令日志** —— [CLI] / [UI] / [ERR] / [SYS] 四色标签、告警词整行高亮、一键复制
- 🌗 **暗色模式** + **五档缩放**（50–150%）+ **固定窗口布局**
- 📖 **内置功能说明** —— 右上角弹窗，逐按钮写清底层 CLI 命令与前置条件
- 🖱️ **右键菜单** —— 复制 / 剪切 / 粘贴 / 全选 / 刷新

## 📸 运行截图

| 🖥️ 主界面（浅色） | 📖 功能说明 |
|---|---|
| ![主界面](docs/screenshots/01-主界面-浅色.png) | ![功能说明](docs/screenshots/02-功能说明.png) |

| 🌗 暗色模式 | 🔌 串口运行中（真实 U-Boot 回显） |
|---|---|
| ![暗色](docs/screenshots/03-主界面-暗色.png) | ![串口](docs/screenshots/04-串口运行中.png) |

## 🚀 快速开始

1️⃣ 下载 `amlusb-desktop.exe`（Releases 或自行构建）
2️⃣ 双击运行 🖱️（便携版，首次启动自动解压）
3️⃣ 短接设备进 ROM 模式（USB 识别为 `1b8e:c003`）🔧
4️⃣ 点「刷新状态」→ 绿色徽章即连接成功 ✅

> ⚠️ **安全须知**：只有「刷写 / 刷 DTB」会改动 flash；注入与命令操作均在 RAM 中进行。刷 bootloader 前务必确认，回滚 = 再次短接进 ROM。

## 🏗️ 技术架构

```
🖥️ React 18 + TS + Tailwind（渲染层，沙箱隔离）
        ⇄ preload 白名单桥 (contextBridge)
⚙️ Electron 主进程（唯一 spawn CLI / 弹对话框 / 管菜单）
        ⇄ amlusb.exe（GBK 输出，UTF-8 自适应解码）
        ⇄ Web Serial（串口直连）
```

- 📦 打包：`electron-builder --win portable`，内置 CLI 与 cmdlists
- 🧪 自检：CDP 功能断言 20 项 + 真实输入注入 4 项（`selfcheck.ps1` / `selfcheck.mjs`）
- 🔍 缩放用整数档位、字号 17px rem 基准、保留次像素渲染 —— 字体锐利不发虚 🔤

## 📖 文档

- 📄 [说明文档（原理 + 完整命令表 + 测试记录）](docs/说明文档.md)
- 📕 [使用说明（操作手册）](docs/使用说明.md)

## 🛠️ 开发

```bash
npm install
npm run dev          # 开发模式
npm run build        # 类型检查 + 打包前端
npm run desktop:build  # 打包便携 exe
```

自检：

```powershell
pwsh -File selfcheck.ps1 -ExePath release\amlusb-desktop.exe
```

## 📝 许可证

MIT 🎉

---

> 💡 项目复刻原 Rust/ImGui 晶晨工具的界面与工作流，调用真实 `amlusb.exe` CLI，非 mock。
