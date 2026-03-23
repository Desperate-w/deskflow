"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import api from "@/lib/api";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ChatBubble } from "@/components/chat/chat-bubble";
import { ChatInput } from "@/components/chat/chat-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { ArrowLeftRight, ArrowRightLeft, X } from "lucide-react";
import type { Message, Conversation } from "@/types/models";

interface ChatWindowProps {
  conversationId: string;
  onSendOperatorMessage?: (conversationId: string, content: string) => void;
}

export function ChatWindow({ conversationId, onSendOperatorMessage }: ChatWindowProps) {
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: convData } = useQuery({
    queryKey: ["workspace-conv", conversationId],
    queryFn: () =>
      api.get(`/conversations/${conversationId}`).then((r) => r.data.data),
  });

  const { data: msgData, refetch: refetchMessages } = useQuery({
    queryKey: ["workspace-messages", conversationId],
    queryFn: () =>
      api
        .get(`/conversations/${conversationId}/messages?page_size=100`)
        .then((r) => r.data),
    refetchInterval: 3000,
  });

  const conv: Conversation | undefined = convData;
  const messages: Message[] = msgData?.data || [];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const takeoverMutation = useMutation({
    mutationFn: () => api.post(`/conversations/${conversationId}/takeover`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-conv", conversationId] });
      toast.success("已接管对话");
    },
  });

  const returnMutation = useMutation({
    mutationFn: () => api.post(`/conversations/${conversationId}/return-to-ai`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-conv", conversationId] });
      toast.success("已归还AI");
    },
  });

  const closeMutation = useMutation({
    mutationFn: () => api.post(`/conversations/${conversationId}/close`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-conv", conversationId] });
      toast.success("对话已关闭");
    },
  });

  const handleSend = (content: string) => {
    if (onSendOperatorMessage) {
      onSendOperatorMessage(conversationId, content);
    }
    setTimeout(() => refetchMessages(), 500);
  };

  const isHumanProcessing = conv?.status === "human_processing";
  const canTakeover = conv?.status === "ai_processing" || conv?.status === "pending_human";
  const isClosed = conv?.status === "closed";

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-sm">
            访客 #{conv?.visitor_id?.slice(0, 6) || "..."}
          </span>
          {conv && <StatusBadge status={conv.status} />}
        </div>
        <div className="flex items-center gap-2">
          {canTakeover && (
            <Button
              size="sm"
              onClick={() => takeoverMutation.mutate()}
              disabled={takeoverMutation.isPending}
            >
              <ArrowLeftRight className="h-3.5 w-3.5 mr-1.5" />
              接管
            </Button>
          )}
          {isHumanProcessing && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => returnMutation.mutate()}
              disabled={returnMutation.isPending}
            >
              <ArrowRightLeft className="h-3.5 w-3.5 mr-1.5" />
              归还AI
            </Button>
          )}
          {!isClosed && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => closeMutation.mutate()}
              disabled={closeMutation.isPending}
            >
              <X className="h-3.5 w-3.5 mr-1.5" />
              关闭
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              senderType={msg.sender_type}
              content={msg.content}
              timestamp={msg.created_at}
              confidence={msg.confidence ?? undefined}
            />
          ))}
          {messages.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-12">
              暂无消息
            </p>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      {isHumanProcessing && (
        <div className="border-t p-3">
          <ChatInput onSend={handleSend} placeholder="输入回复..." />
        </div>
      )}
    </div>
  );
}
