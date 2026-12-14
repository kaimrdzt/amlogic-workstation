import { useEffect, useRef } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LogEntry, LogTag } from "@/types";

interface LogPanelProps {
  logs: LogEntry[];
  className?: string;
}

const tagClass: Record<LogTag, string> = {
  "[ERR]": "text-red-600 dark:text-red-400",
  "[UI]": "text-slate-600 dark:text-slate-400",
  "[CLI]": "text-slate-700 dark:text-slate-300",
  "[SYS]": "text-primary",
};

// 正文按标签着色：错误整行红；SYS 含告警词（短接/失败/超时…）用琥珀色，普通提示天蓝，便于扫读
const SYS_WARN_RE = /短接|!!|警告|失败|错误|超时|无效|找不到|未接入/;
const bodyTone = (entry: LogEntry): string => {
  if (entry.tag === "[ERR]") return "text-red-600 dark:text-red-400";
  if (entry.tag === "[SYS]") {
    return SYS_WARN_RE.test(entry.msg)
      ? "text-amber-700 dark:text-amber-300"
      : "text-sky-700 dark:text-sky-300";
  }
  if (entry.tag === "[UI]") return "text-slate-700 dark:text-slate-300";
  return "text-foreground/90";
};

export function LogPanel({ logs, className }: LogPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);

  useEffect(() => {
    const element = scrollRef.current;
    if (element && pinnedRef.current) element.scrollTop = element.scrollHeight;
  }, [logs]);

  const handleCopy = async () => {
    const selection = window.getSelection()?.toString() ?? "";
    const text =
      selection.trim().length > 0
        ? selection
        : logs.map((entry) => `${entry.tag}  ${entry.msg}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* 忽略剪贴板失败 */
    }
  };

  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden p-0", className)}>
      <div className="flex items-center justify-between border-b border-border px-4 py-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          日志
          <span className="ml-2 text-muted-foreground/70">{logs.length}/800</span>
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-muted-foreground"
          onClick={() => void handleCopy()}
        >
          <Copy className="h-3.5 w-3.5" />
          复制
        </Button>
      </div>

      <div
        ref={scrollRef}
        onScroll={() => {
          const element = scrollRef.current;
          if (!element) return;
          pinnedRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-2 font-mono text-sm leading-[1.6]"
      >
        {logs.length === 0 ? (
          <p className="px-1 py-2 text-muted-foreground">暂无日志</p>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} className="whitespace-pre-wrap break-all">
              <span className={cn("font-medium", tagClass[entry.tag])}>{entry.tag}</span>
              <span className={bodyTone(entry)}>{"  "}{entry.msg}</span>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
