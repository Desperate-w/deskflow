"use client";

import { useState } from "react";
import { Bot, User } from "lucide-react";
import { cn, relativeTime } from "@/lib/utils";

export interface ChatBubbleProps {
  senderType: "visitor" | "ai" | "operator" | "system";
  content: string;
  senderName?: string;
  timestamp: string;
  citations?: { document_name: string; score: number }[];
  confidence?: number;
}

export function ChatBubble({
  senderType,
  content,
  senderName,
  timestamp,
  citations,
}: ChatBubbleProps) {
  const [citationsExpanded, setCitationsExpanded] = useState(false);

  if (senderType === "system") {
    return (
      <div className="flex items-center gap-3 py-2">
        <span className="flex-1 border-t border-dashed border-muted-foreground/30" />
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {content}
        </span>
        <span className="flex-1 border-t border-dashed border-muted-foreground/30" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-1 max-w-[80%]",
        senderType === "visitor" && "self-end items-end",
        (senderType === "ai" || senderType === "operator") && "self-start items-start"
      )}
    >
      <div
        className={cn(
          "px-4 py-2.5",
          senderType === "visitor" &&
            "bg-primary text-primary-foreground rounded-2xl rounded-br-md",
          senderType === "ai" &&
            "bg-muted rounded-2xl rounded-bl-md",
          senderType === "operator" &&
            "bg-emerald-50 rounded-2xl rounded-bl-md"
        )}
      >
        {(senderType === "ai" || senderType === "operator") && (
          <div className="flex items-center gap-2 mb-1.5">
            {senderType === "ai" ? (
              <>
                <Bot className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium">FlowDesk AI</span>
              </>
            ) : (
              <>
                <User className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium">{senderName ?? "客服"}</span>
              </>
            )}
          </div>
        )}
        <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
        {senderType === "ai" && citations && citations.length > 0 && (
          <div className="mt-2 pt-2 border-t border-muted-foreground/20">
            <button
              type="button"
              onClick={() => setCitationsExpanded(!citationsExpanded)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {citationsExpanded ? "收起" : "引用来源"} ({citations.length})
            </button>
            {citationsExpanded && (
              <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                {citations.map((c, i) => (
                  <li key={i}>
                    {c.document_name}
                    {typeof c.score === "number" && (
                      <span className="ml-1 opacity-75">({(c.score * 100).toFixed(0)}%)</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <span className="text-xs text-muted-foreground px-1">
        {relativeTime(timestamp)}
      </span>
    </div>
  );
}
