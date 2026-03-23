"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import api from "@/lib/api";
import { AppTopbar } from "@/components/shared/app-topbar";
import { ConversationTranscript } from "@/features/conversations/conversation-transcript";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth-store";
import type { Conversation } from "@/types/models";
import { UserPlus, Bot, XCircle } from "lucide-react";

export default function ConversationDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { user } = useAuth();
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["conversation", id],
    queryFn: () => api.get(`/conversations/${id}`).then((r) => r.data.data),
  });

  const takeoverMutation = useMutation({
    mutationFn: () => api.post(`/conversations/${id}/takeover`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversation", id] });
      toast.success("已接管对话");
    },
    onError: () => toast.error("接管失败"),
  });

  const returnToAIMutation = useMutation({
    mutationFn: () => api.post(`/conversations/${id}/return-to-ai`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversation", id] });
      toast.success("已归还 AI");
    },
    onError: () => toast.error("归还失败"),
  });

  const closeMutation = useMutation({
    mutationFn: () => api.post(`/conversations/${id}/close`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversation", id] });
      toast.success("对话已关闭");
    },
    onError: () => toast.error("关闭失败"),
  });

  const conversation = data as Conversation | undefined;
  const status = conversation?.status ?? "";
  const canTakeover =
    status === "ai_processing" || status === "pending_human";
  const canReturnToAI = status === "human_processing";
  const canClose = status !== "closed";

  return (
    <div className="flex flex-col h-full">
      <AppTopbar
        title="对话详情"
        user={user ? { name: user.name, email: user.email } : undefined}
        onLogout={logout}
      />
      <div className="flex-1 p-6 flex gap-6 overflow-hidden">
        {/* Left: Transcript (2/3) */}
        <div className="flex-[2] min-w-0 flex flex-col">
          <div className="rounded-md border bg-card">
            {isLoading ? (
              <div className="p-4 space-y-4">
                <Skeleton className="h-16 w-3/4" />
                <Skeleton className="h-12 w-1/2 ml-auto" />
                <Skeleton className="h-20 w-2/3" />
              </div>
            ) : (
              <ConversationTranscript conversationId={id} />
            )}
          </div>
        </div>

        {/* Right: Info panel (1/3) */}
        <div className="flex-1 w-[320px] shrink-0">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">会话信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-full" />
                </div>
              ) : conversation ? (
                <>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">状态</p>
                    <StatusBadge status={conversation.status} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Agent</p>
                    <p className="text-sm font-medium">
                      {conversation.agent_name ?? "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      访客 ID
                    </p>
                    <p className="text-sm font-mono truncate">
                      {conversation.visitor_id ?? "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      消息数
                    </p>
                    <p className="text-sm">{conversation.message_count}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      创建时间
                    </p>
                    <p className="text-sm">
                      {formatDate(conversation.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      更新时间
                    </p>
                    <p className="text-sm">
                      {formatDate(conversation.updated_at)}
                    </p>
                  </div>

                  {/* Action buttons */}
                  <div className="pt-4 space-y-2 border-t">
                    {canTakeover && (
                      <Button
                        className="w-full"
                        onClick={() => takeoverMutation.mutate()}
                        disabled={takeoverMutation.isPending}
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        接管
                      </Button>
                    )}
                    {canReturnToAI && (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => returnToAIMutation.mutate()}
                        disabled={returnToAIMutation.isPending}
                      >
                        <Bot className="h-4 w-4 mr-2" />
                        归还AI
                      </Button>
                    )}
                    {canClose && (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => closeMutation.mutate()}
                        disabled={closeMutation.isPending}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        关闭
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  会话不存在或加载失败
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
