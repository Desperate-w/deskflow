"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";

import api from "@/lib/api";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChatBubble } from "@/components/chat/chat-bubble";
import { Skeleton } from "@/components/ui/skeleton";
import type { Message } from "@/types/models";

// Map API role/sender_type to ChatBubble senderType (API may return role or sender_type)
function mapSenderType(msg: Message & { role?: string }): "visitor" | "ai" | "operator" | "system" {
  const st = String(msg.sender_type ?? msg.role ?? "");
  if (st === "visitor" || st === "user") return "visitor";
  if (st === "ai" || st === "assistant") return "ai";
  if (st === "operator") return "operator";
  return "system";
}

// Normalize citations for ChatBubble
function normalizeCitations(
  citations?: Record<string, unknown> | null
): { document_name: string; score: number }[] | undefined {
  if (!citations) return undefined;
  if (Array.isArray(citations)) {
    return citations.map((c: unknown) => {
      const o = c as Record<string, unknown>;
      return {
        document_name: String(o.document_name ?? o.filename ?? ""),
        score: Number(o.score ?? o.similarity ?? 0),
      };
    });
  }
  if (typeof citations === "object" && citations !== null) {
    const entries = Object.entries(citations);
    if (entries.length === 0) return undefined;
    return entries.map(([name, val]) => ({
      document_name: name,
      score: typeof val === "number" ? val : 0,
    }));
  }
  return undefined;
}

export interface ConversationTranscriptProps {
  conversationId: string;
}

export function ConversationTranscript({ conversationId }: ConversationTranscriptProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);

  const { data, isLoading } = useQuery({
    queryKey: ["conversation-messages", conversationId],
    queryFn: async () => {
      const res = await api.get(
        `/conversations/${conversationId}/messages?page=1&page_size=100`
      );
      return res.data;
    },
  });

  const messages: Message[] = data?.data ?? [];
  // API returns newest first; display oldest first
  const ordered = [...messages].reverse();

  useEffect(() => {
    if (ordered.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevCountRef.current = ordered.length;
  }, [ordered.length]);

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-16 w-3/4" />
        <Skeleton className="h-12 w-1/2 ml-auto" />
        <Skeleton className="h-20 w-2/3" />
        <Skeleton className="h-14 w-1/2 ml-auto" />
      </div>
    );
  }

  return (
    <ScrollArea className="h-[calc(100vh-12rem)] rounded-md border">
      <div className="flex flex-col gap-4 p-4">
        {ordered.map((msg) => (
          <ChatBubble
            key={msg.id}
            senderType={mapSenderType(msg)}
            content={msg.content}
            senderName={undefined}
            timestamp={msg.created_at}
            citations={normalizeCitations(msg.citations)}
            confidence={msg.confidence ?? undefined}
          />
        ))}
        {ordered.length === 0 && (
          <p className="text-center text-muted-foreground py-8">暂无消息</p>
        )}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
