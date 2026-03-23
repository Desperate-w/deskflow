"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { AISuggestion } from "@/components/chat/ai-suggestion";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/utils";
import type { Conversation } from "@/types/models";

interface AuxiliaryPanelProps {
  conversationId: string;
  onAcceptSuggestion?: (content: string) => void;
}

export function AuxiliaryPanel({
  conversationId,
  onAcceptSuggestion,
}: AuxiliaryPanelProps) {
  const { data: convData } = useQuery({
    queryKey: ["workspace-conv", conversationId],
    queryFn: () =>
      api.get(`/conversations/${conversationId}`).then((r) => r.data.data),
  });

  const { data: suggestion, isLoading: suggestionLoading } = useQuery({
    queryKey: ["suggestion", conversationId],
    queryFn: () =>
      api
        .get(`/conversations/${conversationId}/suggestion`)
        .then((r) => r.data.data),
    enabled: convData?.status === "human_processing",
  });

  const conv: Conversation | undefined = convData;

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4">
        {/* Visitor Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">访客信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">访客ID</span>
              <span className="font-mono">{conv?.visitor_id?.slice(0, 12) || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Agent</span>
              <span>{conv?.agent_name || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">状态</span>
              {conv ? <StatusBadge status={conv.status} /> : <span>-</span>}
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">消息数</span>
              <span>{conv?.message_count ?? "-"}</span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground">创建时间</span>
              <span className="text-xs">{conv ? formatDate(conv.created_at) : "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">更新时间</span>
              <span className="text-xs">{conv ? formatDate(conv.updated_at) : "-"}</span>
            </div>
          </CardContent>
        </Card>

        {/* AI Suggestion */}
        {conv?.status === "human_processing" && (
          <div>
            <h3 className="text-sm font-semibold mb-2">AI 智能建议</h3>
            {suggestionLoading ? (
              <div className="h-32 rounded-lg bg-muted animate-pulse" />
            ) : suggestion ? (
              <AISuggestion
                content={suggestion.content}
                citations={suggestion.citations}
                onAccept={() => onAcceptSuggestion?.(suggestion.content)}
                onEdit={() => onAcceptSuggestion?.(suggestion.content)}
              />
            ) : (
              <p className="text-sm text-muted-foreground">暂无建议</p>
            )}
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
