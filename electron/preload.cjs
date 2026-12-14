// 预加载：向渲染进程暴露受控的 amlusb API（不开启 nodeIntegration）
const { contextBridge, ipcRenderer, webFrame } = require("electron");

contextBridge.exposeInMainWorld("amlusb", {
  info: () => ipcRenderer.invoke("cli:info"),
  run: (args) => ipcRenderer.invoke("cli:run", args),
  refresh: () => ipcRenderer.invoke("cli:refresh"),
  kill: () => ipcRenderer.invoke("cli:kill"),
  pickFile: (kind) => ipcRenderer.invoke("dialog:open", kind),
  saveFile: (defaultName) => ipcRenderer.invoke("dialog:save", defaultName),
  exists: (filePath) => ipcRenderer.invoke("fs:exists", filePath),
  listPorts: () => ipcRenderer.invoke("serial:list"),
  setSerialTarget: (portName) => ipcRenderer.invoke("serial:target", portName),
  setZoom: (factor) => webFrame.setZoomFactor(factor),
  getZoom: () => webFrame.getZoomFactor(),
  onLog: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("log:line", handler);
    return () => ipcRenderer.removeListener("log:line", handler);
  },
  onBusy: (callback) => {
    const handler = (_event, value) => callback(value);
    ipcRenderer.on("cli:busy", handler);
    return () => ipcRenderer.removeListener("cli:busy", handler);
  },
});
