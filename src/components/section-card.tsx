import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SectionCardProps {
  icon: LucideIcon;
  title: string;
  hint?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

// 紧凑卡片：图标+标题在左，提示/操作同排右对齐（不额外占行高）
export function SectionCard({ icon: Icon, title, hint, actions, className, children }: SectionCardProps) {
  return (
    <Card className={cn("px-2.5 py-1.5", className)}>
      <div className="mb-1 flex items-center gap-2">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <h2 className="shrink-0 text-sm font-semibold leading-tight text-foreground">{title}</h2>
        <div className="ml-auto flex min-w-0 items-center gap-2 text-xs font-medium text-foreground/70">
          {hint ? <span className="truncate">{hint}</span> : null}
          {actions}
        </div>
      </div>
      <div className="space-y-1.5">{children}</div>
    </Card>
  );
}
