// Web Serial 的最小类型声明（TS 的 DOM lib 尚未内置）与运行时探测

export interface SerialPortHandle extends EventTarget {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open(options: {
    baudRate: number;
    dataBits?: number;
    stopBits?: number;
    parity?: "none" | "even" | "odd";
    bufferSize?: number;
    flowControl?: "none" | "hardware";
  }): Promise<void>;
  close(): Promise<void>;
  getInfo(): { usbVendorId?: number; usbProductId?: number };
}

export interface SerialManager {
  getPorts(): Promise<SerialPortHandle[]>;
  requestPort(options?: {
    filters?: { usbVendorId?: number; usbProductId?: number }[];
  }): Promise<SerialPortHandle>;
}

export function getSerialManager(): SerialManager | null {
  const nav = navigator as unknown as { serial?: SerialManager };
  return nav.serial ?? null;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}
