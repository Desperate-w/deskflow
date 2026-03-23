"use client";

import { cn, relativeTime, truncate } from "@/lib/utils";

const STATUS_DOT_COLORS: Record<string, string> = {
  ai_processing: "bg-blue-500",
  pending_human: "bg-amber-500",
  human_processing: "bg-green-500",
  closed: "bg-gray-400",
};

export interface ConversationCardProps {
  id: string;
  visitorId?: string;
  status: string;
  lastMessage?: string;
  agentName?: string;
  updatedAt: string;
  unreadCount?: number;
  isSelected: boolean;
  onClick: () => void;
}

export function ConversationCard({
  visitorId,
  status,
  lastMessage,
  agentName,
  updatedAt,
  unreadCount = 0,
  isSelected,
  onClick,
}: ConversationCardProps) {
  const dotColor = STATUS_DOT_COLORS[status] ?? "bg-gray-400";
  const displayVisitorId = visitorId ? truncate(visitorId, 12) : "未知";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-start gap-3 px-3 py-3 text-left rounded-lg transition-colors",
        "hover:bg-accent/50",
        isSelected && "bg-accent border-l-[3px] border-l-primary pl-[calc(0.75rem-3px)]"
      )}
    >
      <div
        className={cn(
          "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full",
          dotColor
        )}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-sm truncate">
            访客 #{displayVisitorId}
          </span>
          {unreadCount > 0 && (
            <span className="shrink-0 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-xs font-medium rounded-full bg-primary text-primary-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {lastMessage || "暂无消息"}
        </p>
      </div>
      <div className="shrink-0 flex flex-col items-end gap-0.5">
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {relativeTime(updatedAt)}
        </span>
        {agentName && (
          <span className="text-xs text-muted-foreground truncate max-w-[80px]">
            {agentName}
          </span>
        )}
      </div>
    </button>
  );
}
