import { useEffect, useRef, useState } from "react";
import { Copy, CopyPlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TERM_DEFAULT_COLOR, type TermSegment } from "@/lib/vte";
import { cn } from "@/lib/utils";

interface SerialTerminalProps {
  rows: TermSegment[][];
  input: string;
  onInputChange: (value: string) => void;
  onSubmit: () => void;
  onCopy: () => void;
  onCopyAll: () => void;
  onClear: () => void;
  className?: string;
}

// 行级着色：整行无 ANSI 颜色时按内容识别 错误(红)/告警(黄)/成功(绿)，深色终端底
const LINE_ERR_RE = /错误|失败|error|fail|无效|无法|拒绝|denied|not found|超时/i;
const LINE_WARN_RE = /警告|warn|短接|未打开|未找到|找不到|timeout/i;
const LINE_OK_RE = /成功|success|完成|已打开|done/i;
const lineTone = (text: string): string | null =>
  LINE_ERR_RE.test(text)
    ? "#F87171"
    : LINE_WARN_RE.test(text)
      ? "#FBBF24"
      : LINE_OK_RE.test(text)
        ? "#4ADE80"
        : null;

export function SerialTerminal({
  rows,
  input,
  onInputChange,
  onSubmit,
  onCopy,
  onCopyAll,
  onClear,
  className,
}: SerialTerminalProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pinnedRef = useRef(true);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const element = scrollRef.current;
    if (element && pinnedRef.current) element.scrollTop = element.scrollHeight;
  }, [rows]);

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    pinnedRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
  };

  return (
    <div
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#1E2A3B] bg-[#0B0F16]",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-white/5 px-3 py-1.5">
        <span className="text-sm font-medium text-slate-300">终端输出</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-slate-300 hover:bg-white/5 hover:text-slate-100"
            onClick={onCopy}
            title="复制选中文本；未选中时复制全部"
          >
            <Copy className="h-3.5 w-3.5" />
            复制
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-slate-300 hover:bg-white/5 hover:text-slate-100"
            onClick={onCopyAll}
            title="复制全部终端输出"
          >
            <CopyPlus className="h-3.5 w-3.5" />
            全部复制
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-slate-300 hover:bg-white/5 hover:text-slate-100"
            onClick={onClear}
            title="清除终端输出"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清除输出
          </Button>
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onMouseUp={() => {
          if (!window.getSelection()?.toString()) inputRef.current?.focus();
        }}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-2 font-mono text-sm leading-[1.55]"
      >
        {rows.map((segments, index) => {
          const lineText = segments.map((segment) => segment.text).join("");
          const tone = segments.some((segment) => segment.color) ? null : lineTone(lineText);
          return (
            <div key={index} className="whitespace-pre-wrap break-all">
              {segments.length === 0
                ? "\u00A0"
                : segments.map((segment, segmentIndex) => (
                    <span
                      key={segmentIndex}
                      style={{ color: segment.color ?? tone ?? TERM_DEFAULT_COLOR }}
                    >
                      {segment.text}
                    </span>
                  ))}
            </div>
          );
        })}

        <div className="flex items-center gap-1.5">
          <span className="select-none text-[#9FE0DB]">&gt;</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onSubmit();
              } else if (event.key === "Escape") {
                event.preventDefault();
                onInputChange("");
              }
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            spellCheck={false}
            autoComplete="off"
            aria-label="终端输入"
            placeholder="输入命令，回车发送（固定 \r）"
            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-[#9FE0DB] caret-transparent outline-none placeholder:text-slate-500"
          />
          {focused ? <span className="h-3.5 w-[2px] animate-pulse bg-[#9FE0DB]" /> : null}
        </div>
      </div>
    </div>
  );
}
