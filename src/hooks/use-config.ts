import { useCallback, useEffect, useState } from "react";
import type { WorkbenchConfig } from "@/types";

const STORAGE_KEY = "amlusb-workbench-config-v1";

export const DEFAULT_CONFIG: WorkbenchConfig = {
  ddr: "",
  uboot: "",
  payload: "",
  partfile: "",
  addr: "0x01000000",
  port: "COM14",
  baud: "115200",
  encoding: "GBK",
  part: "bootloader",
  raw: false,
  allowBootloader: false,
  command: "printenv",
};

function loadConfig(): WorkbenchConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<WorkbenchConfig>;
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function useConfig() {
  const [config, setConfig] = useState<WorkbenchConfig>(loadConfig);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }, [config]);

  const update = useCallback((patch: Partial<WorkbenchConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  return { config, update };
}
