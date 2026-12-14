import { FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PathFieldProps {
  label?: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onPick: () => void;
  disabled?: boolean;
}

// 紧凑路径行：label 与输入框同行，省一行高度
export function PathField({ label, value, placeholder, onChange, onPick, disabled }: PathFieldProps) {
  return (
    <div className="flex items-center gap-2">
      {label ? (
        <span className="w-[80px] shrink-0 text-xs font-medium text-foreground/70">
          {label}
        </span>
      ) : null}
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        spellCheck={false}
        className="h-8 min-w-0 flex-1 font-mono"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={disabled}
        onClick={onPick}
        title="选择文件"
        aria-label="选择文件"
      >
        <FolderOpen className="h-4 w-4" />
      </Button>
    </div>
  );
}
