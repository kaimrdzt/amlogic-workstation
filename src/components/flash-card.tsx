import { HardDriveDownload, Layers } from "lucide-react";
import { PathField } from "@/components/path-field";
import { SectionCard } from "@/components/section-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FileKind, PartName, PushLog, WorkbenchConfig } from "@/types";
import { PARTS } from "@/types";

interface FlashCardProps {
  config: WorkbenchConfig;
  update: (patch: Partial<WorkbenchConfig>) => void;
  busy: boolean;
  pushLog: PushLog;
  run: (args: string[]) => void;
  onPick: (kind: FileKind) => Promise<string | null>;
}

export function FlashCard({ config, update, busy, pushLog, run, onPick }: FlashCardProps) {
  const partfile = config.partfile.trim();

  const flash = async () => {
    const api = window.amlusb;
    if (partfile.length === 0 || (api && !(await api.exists(partfile)))) {
      pushLog("[UI]", "!! 分区文件路径无效");
      return;
    }
    if (config.part === "bootloader" && !config.allowBootloader) {
      pushLog("[UI]", "!! 刷 bootloader 会重写引导区。回滚 = 再次短接进 ROM 注入代理。");
      pushLog("[UI]", "   确认现场后勾选『允许刷 bootloader』(HARD-RULES §3)");
      return;
    }
    const args = ["flash", config.part, partfile];
    if (config.part === "bootloader") args.push("--type", "bootloader", "--force");
    void run(args);
  };

  const flashDtb = async () => {
    const api = window.amlusb;
    if (partfile.length === 0 || (api && !(await api.exists(partfile)))) {
      pushLog("[UI]", "!! 先选择 DTB 文件");
      return;
    }
    void run(["dtb", partfile]);
  };

  return (
    <SectionCard icon={Layers} title="4 · 刷写" hint="需代理运行；bootloader 需勾选">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={config.part} onValueChange={(value) => update({ part: value as PartName })}>
          <SelectTrigger className="w-[140px] text-xs" aria-label="分区">
            <SelectValue placeholder="分区" />
          </SelectTrigger>
          <SelectContent>
            {PARTS.map((part) => (
              <SelectItem key={part} value={part} className="text-xs">
                {part}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground/70">
          <Checkbox
            checked={config.allowBootloader}
            onChange={(event) => update({ allowBootloader: event.target.checked })}
          />
          允许刷 bootloader
        </label>
      </div>

      <PathField
        value={config.partfile}
        placeholder="选择分区镜像（*.img / *.bin）"
        onChange={(value) => update({ partfile: value })}
        onPick={() => {
          void onPick("img").then((filePath) => {
            if (!filePath) return;
            update({ partfile: filePath });
            if (config.part === "bootloader") update({ allowBootloader: true });
          });
        }}
      />

      <div className="grid grid-cols-2 gap-2">
        <Button className="text-xs" onClick={() => void flash()} disabled={busy}>
          <HardDriveDownload className="h-3.5 w-3.5" />
          刷写
        </Button>
        <Button
          variant="outline"
          className="text-xs"
          onClick={() => void flashDtb()}
          disabled={busy}
        >
          刷 DTB
        </Button>
      </div>
    </SectionCard>
  );
}
