import { Zap } from "lucide-react";
import { PathField } from "@/components/path-field";
import { SectionCard } from "@/components/section-card";
import { Button } from "@/components/ui/button";
import type { FileKind, PushLog, WorkbenchConfig } from "@/types";

interface InjectCardProps {
  config: WorkbenchConfig;
  update: (patch: Partial<WorkbenchConfig>) => void;
  busy: boolean;
  pushLog: PushLog;
  run: (args: string[]) => void;
  onPick: (kind: FileKind) => Promise<string | null>;
}

export function InjectCard({ config, update, busy, pushLog, run, onPick }: InjectCardProps) {
  const handleInject = async () => {
    const ddr = config.ddr.trim();
    const uboot = config.uboot.trim();
    const api = window.amlusb;
    const ddrOk = ddr.length > 0 && (!api || (await api.exists(ddr)));
    const ubootOk = uboot.length > 0 && (!api || (await api.exists(uboot)));
    if (!ddrOk || !ubootOk) {
      pushLog("[UI]", "!! DDR.USB / UBOOT.USB 路径无效");
      return;
    }
    void run([
      "inject",
      "--ddr",
      ddr,
      "--uboot",
      uboot,
      "--run-offset",
      "0",
      "--block",
      "0x1000",
    ]);
  };

  return (
    <SectionCard icon={Zap} title="2 · 注入烧录代理" hint="只写 RAM，不动 flash">
      <PathField
        label="DDR.USB"
        value={config.ddr}
        placeholder="选择 DDR.USB（bl2，49152B）"
        onChange={(value) => update({ ddr: value })}
        onPick={() => {
          void onPick("usb").then((filePath) => {
            if (filePath) update({ ddr: filePath });
          });
        }}
      />
      <PathField
        label="UBOOT.USB"
        value={config.uboot}
        placeholder="选择 UBOOT.USB（720896B）"
        onChange={(value) => update({ uboot: value })}
        onPick={() => {
          void onPick("usb").then((filePath) => {
            if (filePath) update({ uboot: filePath });
          });
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void handleInject()} disabled={busy}>
          <Zap className="h-3.5 w-3.5" />
          注入并探活
        </Button>
        <span className="text-xs font-medium text-foreground/70">run-offset=0 · block=0x1000</span>
      </div>
    </SectionCard>
  );
}
