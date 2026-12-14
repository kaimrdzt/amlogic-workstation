import { CornerDownLeft, Keyboard, Search, Send } from "lucide-react";
import { SectionCard } from "@/components/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WorkbenchConfig } from "@/types";

interface CommandCardProps {
  config: WorkbenchConfig;
  update: (patch: Partial<WorkbenchConfig>) => void;
  busy: boolean;
  serialOpen: boolean;
  run: (args: string[]) => void;
  onSerial: (command: string, eol: "\r" | "\n" | "\r\n") => void;
}

export function CommandCard({ config, update, busy, serialOpen, run, onSerial }: CommandCardProps) {
  const sendBulk = () => {
    void run(["bulkcmd", config.command]);
  };

  return (
    <SectionCard icon={Keyboard} title="5 · U-Boot 命令透传" hint="回车=发送 · 串口直发需先打开串口">
      <div className="flex gap-2">
        <Input
          value={config.command}
          onChange={(event) => update({ command: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !busy) {
              event.preventDefault();
              sendBulk();
            }
          }}
          spellCheck={false}
          className="h-8 min-w-0 flex-1 font-mono"
          aria-label="U-Boot 命令"
          placeholder="输入 U-Boot 命令，回车=发送"
        />
        <Button className="shrink-0 text-xs" onClick={sendBulk} disabled={busy}>
          <CornerDownLeft className="h-3.5 w-3.5" />
          发送
        </Button>
        <Button
          variant="outline"
          className="shrink-0 text-xs"
          onClick={() => void run(["bulkcmd", "burn_complete 1"])}
          disabled={busy}
        >
          burn_complete
        </Button>
        <Button
          variant="outline"
          className="shrink-0 text-xs"
          disabled={serialOpen}
          title={serialOpen ? "串口已打开，串口探测不可用" : "尝试 CR/LF/CRLF 探测（与本卡命令共用）"}
          onClick={() =>
            void run(["serialprobe", config.command, "--port", config.port, "--baud", config.baud])
          }
        >
          <Search className="h-3.5 w-3.5" />
          串口探测
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Button variant="outline" className="text-xs" onClick={() => void onSerial(config.command, "\r")}>
          <Send className="h-3.5 w-3.5" />
          串口 CR
        </Button>
        <Button variant="outline" className="text-xs" onClick={() => void onSerial(config.command, "\n")}>
          串口 LF
        </Button>
        <Button variant="outline" className="text-xs" onClick={() => void onSerial(config.command, "\r\n")}>
          串口 CRLF
        </Button>
      </div>
    </SectionCard>
  );
}
