import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TERM_INPUT_COLOR, TERM_LOCAL_COLOR, TerminalBuffer } from "@/lib/vte";
import { errorMessage, getSerialManager, type SerialPortHandle } from "@/lib/web-serial";
import type { Encoding, LogTag } from "@/types";

interface UseSerialOptions {
  encoding: Encoding;
  pushLog: (tag: LogTag, msg: string) => void;
}

export function useSerial({ encoding, pushLog }: UseSerialOptions) {
  const bufferRef = useRef(new TerminalBuffer());
  const [version, setVersion] = useState(0);
  const timerRef = useRef(0);

  // 用 setTimeout 而非 requestAnimationFrame：窗口被遮挡/最小化时 rAF 会被暂停，导致终端不刷新
  const schedule = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = 0;
      setVersion((value) => value + 1);
    }, 30);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const [ports, setPorts] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const inputRef = useRef(input);
  inputRef.current = input;

  const portRef = useRef<SerialPortHandle | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const encodingRef = useRef<Encoding>(encoding);
  const decoderRef = useRef<TextDecoder | null>(null);
  const decoderKeyRef = useRef("");

  useEffect(() => {
    encodingRef.current = encoding;
    decoderRef.current = null;
    decoderKeyRef.current = "";
  }, [encoding]);

  const feed = useCallback(
    (text: string) => {
      bufferRef.current.feed(text);
      schedule();
    },
    [schedule],
  );

  const note = useCallback(
    (text: string, color: string = TERM_LOCAL_COLOR) => {
      bufferRef.current.writeText(`\n${text}\n`, color);
      schedule();
    },
    [schedule],
  );

  const decode = (bytes: Uint8Array): string => {
    const current = encodingRef.current;
    if (current === "ASCII") {
      let out = "";
      for (let index = 0; index < bytes.length; index += 1) {
        out += String.fromCharCode(bytes[index] & 0x7f);
      }
      return out;
    }
    const key = current === "GBK" ? "gbk" : "utf-8";
    if (!decoderRef.current || decoderKeyRef.current !== key) {
      try {
        decoderRef.current = new TextDecoder(key);
        decoderKeyRef.current = key;
      } catch {
        decoderRef.current = new TextDecoder("utf-8");
        decoderKeyRef.current = "utf-8";
      }
    }
    try {
      return decoderRef.current.decode(bytes, { stream: true });
    } catch {
      return "";
    }
  };

  const readLoop = useCallback(
    async (port: SerialPortHandle) => {
      while (port.readable) {
        const reader = port.readable.getReader();
        readerRef.current = reader;
        try {
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value && value.length > 0) feed(decode(value));
          }
        } catch {
          // 串口关闭 / 设备拔出时读取会抛错，按断开处理
        } finally {
          readerRef.current = null;
          try {
            reader.releaseLock();
          } catch {
            /* 忽略 */
          }
        }
        break;
      }
    },
    [feed],
  );

  const refreshPorts = useCallback(async () => {
    const api = window.amlusb;
    if (!api) {
      setPorts([]);
      return;
    }
    try {
      setPorts(await api.listPorts());
    } catch {
      setPorts([]);
    }
  }, []);

  useEffect(() => {
    void refreshPorts();
  }, [refreshPorts]);

  const open = useCallback(
    async (portName: string, baud: number) => {
      if (portRef.current) return;
      const manager = getSerialManager();
      if (!manager) {
        note(`[打开失败 ${portName}] 当前运行时不支持 Web Serial`);
        pushLog("[ERR]", "当前运行时不支持 Web Serial，请使用桌面版");
        return;
      }
      try {
        await window.amlusb?.setSerialTarget(portName);
        const port = await manager.requestPort();
        await port.open({
          baudRate: baud,
          dataBits: 8,
          stopBits: 1,
          parity: "none",
          bufferSize: 4096,
        });
        portRef.current = port;
        setIsOpen(true);
        decoderRef.current = null;
        decoderKeyRef.current = "";
        note(`[已打开 ${portName} @${baud}]`);
        void readLoop(port);
      } catch (error) {
        note(`[打开失败 ${portName}] ${errorMessage(error)}`);
      }
    },
    [note, pushLog, readLoop],
  );

  const close = useCallback(async () => {
    const port = portRef.current;
    portRef.current = null;
    setIsOpen(false);
    try {
      await readerRef.current?.cancel();
    } catch {
      /* 忽略 */
    }
    try {
      await port?.close();
    } catch {
      /* 忽略 */
    }
    try {
      decoderRef.current?.decode();
    } catch {
      /* 忽略 */
    }
    decoderRef.current = null;
    decoderKeyRef.current = "";
    note("[已关闭]");
  }, [note]);

  const writeRaw = useCallback(async (text: string): Promise<boolean> => {
    const port = portRef.current;
    if (!port || !port.writable) return false;
    const writer = port.writable.getWriter();
    try {
      await writer.write(new TextEncoder().encode(text));
      return true;
    } catch {
      return false;
    } finally {
      try {
        writer.releaseLock();
      } catch {
        /* 忽略 */
      }
    }
  }, []);

  // 卡片上的“串口 CR/LF/CRLF”直发
  const sendCommand = useCallback(
    async (command: string, eol: "\r" | "\n" | "\r\n") => {
      if (!portRef.current) {
        pushLog("[UI]", "!! 未打开串口（先在右侧『打开』）");
        return;
      }
      const ok = await writeRaw(command + eol);
      if (ok) note(`> ${command}`);
      else note("[发送失败]");
    },
    [note, pushLog, writeRaw],
  );

  // 终端输入行回车：固定 \r
  const submitInput = useCallback(async () => {
    const line = inputRef.current;
    inputRef.current = "";
    setInput("");
    if (!portRef.current) {
      note("[未打开串口]");
      return;
    }
    const ok = await writeRaw(`${line}\r`);
    if (ok) note(`> ${line}`, TERM_INPUT_COLOR);
    else note("[发送失败]");
  }, [note, writeRaw]);

  const copyText = useCallback(async () => {
    const selection = window.getSelection()?.toString() ?? "";
    const text = selection.trim().length > 0 ? selection : bufferRef.current.getText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* 忽略 */
    }
  }, []);

  // 全部复制：忽略选区，始终复制整个终端输出
  const copyAll = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(bufferRef.current.getText());
    } catch {
      /* 忽略 */
    }
  }, []);

  // 清除输出：清空终端缓冲
  const clearOutput = useCallback(() => {
    bufferRef.current = new TerminalBuffer();
    schedule();
  }, [schedule]);

  const rows = useMemo(() => bufferRef.current.getRows(), [version]);

  return {
    rows,
    input,
    setInput,
    isOpen,
    ports,
    refreshPorts,
    open,
    close,
    sendCommand,
    submitInput,
    copyText,
    copyAll,
    clearOutput,
    note,
  };
}
