export const PARTS = ["boot", "logo", "bootloader", "system", "conf", "dtbo"] as const;
export type PartName = (typeof PARTS)[number];

export const BAUDS = [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600] as const;

export const ENCODINGS = ["GBK", "UTF-8", "ASCII"] as const;
export type Encoding = (typeof ENCODINGS)[number];

export type LogTag = "[CLI]" | "[UI]" | "[ERR]" | "[SYS]";
export type PushLog = (tag: LogTag, msg: string) => void;

export interface LogEntry {
  id: number;
  tag: LogTag;
  msg: string;
}

export type DeviceTone = "idle" | "ok" | "warn" | "err";

export interface DeviceState {
  text: string;
  tone: DeviceTone;
}

export interface WorkbenchConfig {
  ddr: string;
  uboot: string;
  payload: string;
  partfile: string;
  addr: string;
  port: string;
  baud: string;
  encoding: Encoding;
  part: PartName;
  raw: boolean;
  allowBootloader: boolean;
  command: string;
}

export interface CliInfo {
  exe: string;
  cwd: string;
  exists: boolean;
}

export type CliError = "busy" | "missing" | "spawn";

export interface CliRunResult {
  ok: boolean;
  code?: number;
  error?: CliError;
}

export interface CaptureResult {
  code: number;
  text: string;
}

export interface RefreshResult {
  ok: boolean;
  timedOut?: boolean;
  capture?: CaptureResult;
}

export type FileKind = "usb" | "bin" | "img";

export interface BridgeLog {
  tag: LogTag;
  msg: string;
}

export interface AmlusbBridge {
  info(): Promise<CliInfo>;
  run(args: string[]): Promise<CliRunResult>;
  refresh(): Promise<RefreshResult>;
  kill(): Promise<void>;
  pickFile(kind: FileKind): Promise<string | null>;
  saveFile(defaultName: string): Promise<string | null>;
  exists(filePath: string): Promise<boolean>;
  listPorts(): Promise<string[]>;
  setSerialTarget(portName: string): Promise<void>;
  setZoom(factor: number): void;
  getZoom(): number;
  onLog(callback: (entry: BridgeLog) => void): () => void;
  onBusy(callback: (busy: boolean) => void): () => void;
}

declare global {
  interface Window {
    amlusb?: AmlusbBridge;
  }
}
