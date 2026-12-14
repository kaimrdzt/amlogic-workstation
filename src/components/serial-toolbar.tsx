import { Plug, RefreshCw, Terminal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BAUDS, ENCODINGS, type Encoding, type WorkbenchConfig } from "@/types";

interface SerialToolbarProps {
  config: WorkbenchConfig;
  update: (patch: Partial<WorkbenchConfig>) => void;
  ports: string[];
  isOpen: boolean;
  onRefreshPorts: () => void;
  onOpen: () => void;
  onClose: () => void;
}

export function SerialToolbar({
  config,
  update,
  ports,
  isOpen,
  onRefreshPorts,
  onOpen,
  onClose,
}: SerialToolbarProps) {
  const portOptions = Array.from(new Set([...(config.port ? [config.port] : []), ...ports]));
  const baudOptions = BAUDS.map(String);

  return (
    <Card className="p-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="mr-auto flex items-center gap-1.5">
          <Terminal className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">串口终端</span>
          <Badge variant={isOpen ? "default" : "outline"} className="gap-1">
            <Plug className="h-3 w-3" />
            {isOpen ? "已连接" : "未连接"}
          </Badge>
        </div>

        <Select value={config.port} onValueChange={(value) => update({ port: value })}>
          <SelectTrigger className="w-[108px] text-xs" aria-label="串口端口">
            <SelectValue placeholder="端口" />
          </SelectTrigger>
          <SelectContent>
            {portOptions.length === 0 ? (
              <SelectItem value={config.port || "COM1"} className="text-xs">
                {config.port || "无端口"}
              </SelectItem>
            ) : (
              portOptions.map((port) => (
                <SelectItem key={port} value={port} className="text-xs">
                  {port}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="icon"
          onClick={onRefreshPorts}
          title="刷新端口列表"
          aria-label="刷新端口列表"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>

        <Select value={config.baud} onValueChange={(value) => update({ baud: value })}>
          <SelectTrigger className="w-[100px] text-xs" aria-label="波特率">
            <SelectValue placeholder="波特率" />
          </SelectTrigger>
          <SelectContent>
            {baudOptions.map((baud) => (
              <SelectItem key={baud} value={baud} className="text-xs">
                {baud}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={config.encoding}
          onValueChange={(value) => update({ encoding: value as Encoding })}
        >
          <SelectTrigger className="w-[88px] text-xs" aria-label="编码">
            <SelectValue placeholder="编码" />
          </SelectTrigger>
          <SelectContent>
            {ENCODINGS.map((encoding) => (
              <SelectItem key={encoding} value={encoding} className="text-xs">
                {encoding}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isOpen ? (
          <Button variant="outline" className="h-8 w-[56px] px-0 text-xs" onClick={onClose}>
            关闭
          </Button>
        ) : (
          <Button className="h-8 w-[56px] px-0 text-xs" onClick={onOpen}>
            打开
          </Button>
        )}
      </div>
    </Card>
  );
}
