import { CircleHelp, Moon, Square, Sun, Usb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DeviceState, DeviceTone } from "@/types";

interface WorkbenchHeaderProps {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  device: DeviceState;
  busy: boolean;
  onKill: () => void;
  onHelp: () => void;
}

const toneChip: Record<DeviceTone, string> = {
  idle: "border-amber-300/70 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300",
  warn: "border-amber-300/70 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300",
  ok: "border-emerald-300/70 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300",
  err: "border-red-300/70 bg-red-50 text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300",
};

const toneDot: Record<DeviceTone, string> = {
  idle: "bg-amber-500",
  warn: "bg-amber-500",
  ok: "bg-emerald-500",
  err: "bg-red-500",
};

export function WorkbenchHeader({
  theme,
  onToggleTheme,
  device,
  busy,
  onKill,
  onHelp,
}: WorkbenchHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Usb className="h-4 w-4" />
        </span>
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 className="text-base font-semibold tracking-tight text-foreground">Amlogic 工作站</h1>
            <span className="text-xs text-muted-foreground">晶晨 USB 注入 / 刷机 / 命令审计</span>
          </div>
          <p className="text-xs font-medium leading-tight text-foreground/70">本地 CLI（amlusb.exe）· 串口注入工作台</p>
        </div>
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors duration-150",
            toneChip[device.tone],
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", toneDot[device.tone])} />
          设备: {device.text}
        </span>
        <span className="hidden h-7 items-center rounded-lg border border-border bg-card px-2 text-xs font-medium text-foreground/70 sm:inline-flex">
          通道: USB + Serial
        </span>
        {busy ? (
          <>
            <span className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-amber-500/10 px-2 text-xs font-medium text-amber-600 dark:text-amber-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
              执行中...
            </span>
            <Button variant="outline" size="sm" className="h-7 gap-1.5 px-2 text-xs" onClick={onKill}>
              <Square className="h-3.5 w-3.5" />
              终止
            </Button>
          </>
        ) : null}
        <Button variant="outline" size="sm" className="h-7 gap-1.5 px-2 text-xs" onClick={onHelp}>
          <CircleHelp className="h-3.5 w-3.5" />
          功能说明
        </Button>
        <Button variant="ghost" size="icon" onClick={onToggleTheme} title="切换主题" aria-label="切换主题">
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>
    </header>
  );
}
