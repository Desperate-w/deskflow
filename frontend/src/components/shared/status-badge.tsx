"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_MAP: Record<
  string,
  { variant: "default" | "secondary" | "destructive" | "outline" | "success" | "warning"; label: string; dotColor: string }
> = {
  active: { variant: "success", label: "活跃", dotColor: "bg-success" },
  inactive: { variant: "secondary", label: "停用", dotColor: "bg-secondary-foreground/60" },
  ready: { variant: "success", label: "就绪", dotColor: "bg-success" },
  processing: { variant: "warning", label: "处理中", dotColor: "bg-warning" },
  uploading: { variant: "warning", label: "上传中", dotColor: "bg-warning" },
  failed: { variant: "destructive", label: "失败", dotColor: "bg-destructive" },
  ai_processing: { variant: "default", label: "AI处理中", dotColor: "bg-primary" },
  pending_human: { variant: "warning", label: "待接入", dotColor: "bg-warning" },
  human_processing: { variant: "success", label: "人工处理中", dotColor: "bg-success" },
  closed: { variant: "secondary", label: "已结束", dotColor: "bg-secondary-foreground/60" },
};

export interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_MAP[status] ?? {
    variant: "secondary" as const,
    label: status,
    dotColor: "bg-muted-foreground",
  };

  return (
    <Badge
      variant={config.variant}
      className={cn("gap-1.5 font-normal", className)}
    >
      <span
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", config.dotColor)}
      />
      {config.label}
    </Badge>
  );
}
