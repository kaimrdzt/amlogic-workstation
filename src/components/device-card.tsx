import { ClipboardList, Cpu, RefreshCw, Satellite, ShieldCheck } from "lucide-react";
import { SectionCard } from "@/components/section-card";
import { Button } from "@/components/ui/button";

interface DeviceCardProps {
  busy: boolean;
  serialOpen: boolean;
  onRefresh: () => void;
  run: (args: string[]) => void;
}

// 设备状态精简：状态显示在顶部标题栏的“设备:”徽章里，此卡只留操作按钮
export function DeviceCard({ busy, serialOpen, onRefresh, run }: DeviceCardProps) {
  return (
    <SectionCard
      icon={Satellite}
      title="1 · 设备"
      hint="短接进 ROM（1b8e:c003）后刷新"
      actions={
        serialOpen ? (
          <span className="shrink-0 text-xs font-medium text-foreground/70">串口占用</span>
        ) : null
      }
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Button className="px-1.5 text-xs" onClick={onRefresh} disabled={busy}>
          <RefreshCw className="h-3.5 w-3.5" />
          刷新状态
        </Button>
        <Button
          variant="outline"
          className="px-1.5 text-xs"
          onClick={() => void run(["chipid"])}
          disabled={busy}
        >
          <Cpu className="h-3.5 w-3.5" />
          读 ChipID
        </Button>
        <Button
          variant="outline"
          className="px-1.5 text-xs"
          onClick={() => void run(["preflight", "--json"])}
          disabled={busy}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          预检
        </Button>
        <Button
          variant="outline"
          className="px-1.5 text-xs"
          disabled={serialOpen}
          title={serialOpen ? "串口已打开，审计计划不可用" : "生成只读命令审计计划"}
          onClick={() =>
            void run([
              "audit-plan",
              "--commands",
              "cmdlists/highan_probe.txt",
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
          审计计划
        </Button>
      </div>
    </SectionCard>
  );
}
