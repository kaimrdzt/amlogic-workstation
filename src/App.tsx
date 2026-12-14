import { useCallback, useEffect, useState } from "react";
import { CommandCard } from "@/components/command-card";
import { DeviceCard } from "@/components/device-card";
import { FlashCard } from "@/components/flash-card";
import { HelpDialog } from "@/components/help-dialog";
import { InjectCard } from "@/components/inject-card";
import { LogPanel } from "@/components/log-panel";
import { PayloadCard } from "@/components/payload-card";
import { SerialTerminal } from "@/components/serial-terminal";
import { SerialToolbar } from "@/components/serial-toolbar";
import { WorkbenchHeader } from "@/components/workbench-header";
import { WorkbenchSkeleton } from "@/components/workbench-skeleton";
import { useConfig } from "@/hooks/use-config";
import { useSerial } from "@/hooks/use-serial";
import { useTheme } from "@/hooks/use-theme";
import { useWorkbench } from "@/hooks/use-workbench";
import type { FileKind } from "@/types";

// 缩放档位：整数百分比档位在 Windows 下按档重新栅格化，避免 1.1 这类小数倍率导致字体发虚
const ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5];
const snapZoom = (value: number): number =>
  ZOOM_LEVELS.reduce((best, level) => (Math.abs(level - value) < Math.abs(best - value) ? level : best), 1);

export default function App() {
  const { theme, toggle } = useTheme();
  const { config, update } = useConfig();
  const workbench = useWorkbench(config.port);
  const serial = useSerial({ encoding: config.encoding, pushLog: workbench.pushLog });
  const [booted, setBooted] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setBooted(true), 450);
    return () => window.clearTimeout(timer);
  }, []);

  // 自由缩放：Ctrl+滚轮 / Ctrl+= / Ctrl+- / Ctrl+0，按 50/75/100/125/150% 档位切换并记住
  useEffect(() => {
    const api = window.amlusb;
    if (!api) return;
    const ZOOM_KEY = "amlusb-zoom";
    let zoom = 1;
    const saved = Number(localStorage.getItem(ZOOM_KEY));
    if (Number.isFinite(saved)) zoom = snapZoom(saved);
    const apply = (next: number) => {
      zoom = next;
      api.setZoom(zoom);
      localStorage.setItem(ZOOM_KEY, String(zoom));
    };
    apply(zoom);
    const step = (dir: 1 | -1) => {
      const index = ZOOM_LEVELS.indexOf(zoom);
      const base = index < 0 ? ZOOM_LEVELS.indexOf(1) : index;
      const target = Math.min(ZOOM_LEVELS.length - 1, Math.max(0, base + dir));
      apply(ZOOM_LEVELS[target]);
    };

    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      step(event.deltaY < 0 ? 1 : -1);
    };
    const onKey = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      if (event.key === "=" || event.key === "+") {
        event.preventDefault();
        step(1);
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        step(-1);
      } else if (event.key === "0") {
        event.preventDefault();
        apply(1);
      }
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const pickFile = useCallback(async (kind: FileKind) => {
    const filePath = await window.amlusb?.pickFile(kind);
    return filePath ?? null;
  }, []);

  const saveFile = useCallback(async (defaultName: string) => {
    const filePath = await window.amlusb?.saveFile(defaultName);
    return filePath ?? null;
  }, []);

  return (
    <div className="min-h-screen bg-background min-[760px]:h-screen min-[760px]:overflow-hidden">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col px-6 pb-3 min-[760px]:h-full">
        <WorkbenchHeader
          theme={theme}
          onToggleTheme={toggle}
          device={workbench.device}
          busy={workbench.busy}
          onKill={() => void workbench.kill()}
          onHelp={() => setHelpOpen(true)}
        />

        {booted ? (
          <main className="grid grid-cols-1 gap-3 min-[760px]:min-h-0 min-[760px]:flex-1 min-[760px]:grid-cols-[396px_minmax(0,1fr)] min-[1200px]:grid-cols-[430px_minmax(0,1fr)]">
            {/* 左栏 5 张功能卡：压缩间距后一屏放全；justify-between 把剩余高度均匀分到卡间隙 */}
            <section className="flex flex-col gap-2 min-[760px]:min-h-0 min-[760px]:justify-between min-[760px]:overflow-y-auto min-[760px]:pr-1">
              <DeviceCard
                busy={workbench.busy}
                serialOpen={serial.isOpen}
                onRefresh={() => void workbench.refresh()}
                run={workbench.run}
              />
              <InjectCard
                config={config}
                update={update}
                busy={workbench.busy}
                pushLog={workbench.pushLog}
                run={workbench.run}
                onPick={pickFile}
              />
              <PayloadCard
                config={config}
                update={update}
                busy={workbench.busy}
                serialOpen={serial.isOpen}
                pushLog={workbench.pushLog}
                run={workbench.run}
                onPick={pickFile}
                onSave={saveFile}
              />
              <FlashCard
                config={config}
                update={update}
                busy={workbench.busy}
                pushLog={workbench.pushLog}
                run={workbench.run}
                onPick={pickFile}
              />
              <CommandCard
                config={config}
                update={update}
                busy={workbench.busy}
                serialOpen={serial.isOpen}
                run={workbench.run}
                onSerial={(command, eol) => void serial.sendCommand(command, eol)}
              />
            </section>

            {/* 右栏：串口工具栏 + 终端（弹性）+ 日志（固定） */}
            <section className="flex min-h-[540px] flex-col gap-3 min-[760px]:min-h-0">
              <SerialToolbar
                config={config}
                update={update}
                ports={serial.ports}
                isOpen={serial.isOpen}
                onRefreshPorts={() => void serial.refreshPorts()}
                onOpen={() => void serial.open(config.port, Number(config.baud) || 115200)}
                onClose={() => void serial.close()}
              />
              <SerialTerminal
                rows={serial.rows}
                input={serial.input}
                onInputChange={serial.setInput}
                onSubmit={() => void serial.submitInput()}
                onCopy={() => void serial.copyText()}
                onCopyAll={() => void serial.copyAll()}
                onClear={() => serial.clearOutput()}
                className="h-[300px] shrink-0 min-[760px]:h-auto min-[760px]:min-h-[180px] min-[760px]:flex-1"
              />
              <LogPanel logs={workbench.logs} className="h-[184px] shrink-0" />
            </section>
          </main>
        ) : (
          <WorkbenchSkeleton />
        )}
      </div>
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
