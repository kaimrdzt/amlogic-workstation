import { ClipboardList, Download, FolderOpen, Rocket } from "lucide-react";
import { SectionCard } from "@/components/section-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { FileKind, PushLog, WorkbenchConfig } from "@/types";

interface PayloadCardProps {
  config: WorkbenchConfig;
  update: (patch: Partial<WorkbenchConfig>) => void;
  busy: boolean;
  serialOpen: boolean;
  pushLog: PushLog;
  run: (args: string[]) => void;
  onPick: (kind: FileKind) => Promise<string | null>;
  onSave: (defaultName: string) => Promise<string | null>;
}

export function PayloadCard({
  config,
  update,
  busy,
  serialOpen,
  pushLog,
  run,
  onPick,
  onSave,
}: PayloadCardProps) {
  const payload = config.payload.trim();
  const addr = config.addr.trim();

  const payloadExists = async (): Promise<boolean> => {
    const api = window.amlusb;
    return payload.length > 0 && (!api || (await api.exists(payload)));
  };

  const injectAny = async () => {
    if (!(await payloadExists())) {
      pushLog("[UI]", "!! payload 路径无效");
      return;
    }
    const args = ["inject-any", payload, addr];
    if (config.raw) args.push("--raw");
    void run(args);
  };

  const chainload = async () => {
    if (!(await payloadExists())) {
      pushLog("[UI]", "!! 先选择要 chainload 的 U-Boot 文件");
      return;
    }
    const args = ["chainload", payload, addr];
    if (config.raw) args.push("--raw");
    void run(args);
  };

  const dumpUboot = async () => {
    const dest = await onSave("stock-bl33-raw.bin");
    if (!dest) return;
    void run(["dump-mem", addr, "0x80000", dest, "--chunk", "0x10000"]);
  };

  return (
    <SectionCard icon={Rocket} title="3 · 任意 U-Boot / chainload" hint="USB 可能失联，看串口">
      {/* payload + 加载地址 + raw 同行，压缩纵向空间 */}
      <div className="flex items-center gap-2">
        <Input
          value={config.payload}
          onChange={(event) => update({ payload: event.target.value })}
          placeholder="payload（*.bin / *.USB）"
          spellCheck={false}
          aria-label="payload 路径"
          className="h-8 min-w-0 flex-1 font-mono"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => {
            void onPick("bin").then((filePath) => {
              if (filePath) update({ payload: filePath });
            });
          }}
          title="选择文件"
          aria-label="选择文件"
        >
          <FolderOpen className="h-4 w-4" />
        </Button>
        <Input
          value={config.addr}
          onChange={(event) => update({ addr: event.target.value })}
          spellCheck={false}
          className="h-8 w-[112px] font-mono"
          aria-label="加载地址"
          placeholder="0x01000000"
        />
        <label className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-foreground/70">
          <Checkbox checked={config.raw} onChange={(event) => update({ raw: event.target.checked })} />
          raw
        </label>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button className="text-xs" onClick={() => void injectAny()} disabled={busy}>
          <Rocket className="h-3.5 w-3.5" />
          注入任意 U-Boot
        </Button>
        <Button variant="outline" className="text-xs" onClick={() => void chainload()} disabled={busy}>
          chainload 跳板
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button variant="outline" className="text-xs" onClick={() => void dumpUboot()} disabled={busy}>
          <Download className="h-3.5 w-3.5" />
          dump 原厂U-Boot
        </Button>
        <Button
          variant="outline"
          className="text-xs"
          disabled={serialOpen}
          title={serialOpen ? "串口已打开，命令审计不可用" : "只读命令审计"}
          onClick={() =>
            void run([
              "audit",
              "--commands",
              "cmdlists/read.txt",
              "--profile",
              "read",
              "--channel",
              "serial",
              "--term",
              "cr",
              "--json",
            ])
          }
        >
          <ClipboardList className="h-3.5 w-3.5" />
          命令审计(只读)
        </Button>
      </div>
    </SectionCard>
  );
}
