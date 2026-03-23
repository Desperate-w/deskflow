"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Bot } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import api from "@/lib/api";
import { AppTopbar } from "@/components/shared/app-topbar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AgentCard } from "@/features/agents/agent-card";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth-store";
import type { Agent } from "@/types/models";

export default function AgentsPage() {
  const { user } = useAuth();
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["agents"],
    queryFn: () => api.get("/agents?page=1&page_size=50").then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/agents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      toast.success("Agent 已删除");
      setDeleteId(null);
    },
    onError: () => toast.error("删除失败"),
  });

  const agents: Agent[] = data?.data || [];

  return (
    <div className="flex flex-col h-full">
      <AppTopbar
        title="Agent 管理"
        user={user ? { name: user.name, email: user.email } : undefined}
        onLogout={logout}
      />
      <div className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">所有 Agent</h2>
          <Button asChild>
            <Link href="/agents/new">
              <Plus className="h-4 w-4 mr-2" />
              创建 Agent
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-48 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : agents.length === 0 ? (
          <EmptyState
            icon={<Bot className="h-12 w-12 text-muted-foreground" />}
            title="还没有创建任何 Agent"
            description="创建你的第一个 AI Agent，开始智能客服之旅"
            action={{ label: "创建 Agent", onClick: () => window.location.href = "/agents/new" }}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} onDelete={setDeleteId} />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="确认删除"
        description="删除后将无法恢复，相关知识库和对话数据也将被清除。确定要删除这个 Agent 吗？"
        confirmText="删除"
        variant="destructive"
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
