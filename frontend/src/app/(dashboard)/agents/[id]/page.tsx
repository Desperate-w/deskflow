"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Settings, MessageSquare } from "lucide-react";

import api from "@/lib/api";
import { AppTopbar } from "@/components/shared/app-topbar";
import { AgentForm } from "@/features/agents/agent-form";
import { AgentTestChat } from "@/features/agents/agent-test-chat";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth-store";
import type { AgentCreateInput, AgentUpdateInput } from "@/types/api";

export default function AgentEditPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const agentId = params.id as string;
  const isNew = agentId === "new";
  const defaultTab = searchParams.get("tab") === "chat" ? "chat" : "config";

  const { data, isLoading } = useQuery({
    queryKey: ["agent", agentId],
    queryFn: () => api.get(`/agents/${agentId}`).then((r) => r.data.data),
    enabled: !isNew,
  });

  const createMutation = useMutation({
    mutationFn: (data: AgentCreateInput) => api.post("/agents", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      toast.success("Agent 创建成功");
      router.push("/agents");
    },
    onError: () => toast.error("创建失败"),
  });

  const updateMutation = useMutation({
    mutationFn: (data: AgentUpdateInput) => api.put(`/agents/${agentId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      queryClient.invalidateQueries({ queryKey: ["agent", agentId] });
      toast.success("Agent 已更新");
    },
    onError: () => toast.error("更新失败"),
  });

  const handleSubmit = async (formData: AgentCreateInput | AgentUpdateInput) => {
    if (isNew) {
      await createMutation.mutateAsync(formData as AgentCreateInput);
    } else {
      await updateMutation.mutateAsync(formData as AgentUpdateInput);
    }
  };

  if (isNew) {
    return (
      <div className="flex flex-col h-full">
        <AppTopbar
          title="创建 Agent"
          user={user ? { name: user.name, email: user.email } : undefined}
          onLogout={logout}
        />
        <div className="flex-1 p-6 max-w-3xl">
          <AgentForm
            onSubmit={handleSubmit}
            isLoading={createMutation.isPending}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <AppTopbar
        title={data?.name ? `Agent — ${data.name}` : "编辑 Agent"}
        user={user ? { name: user.name, email: user.email } : undefined}
        onLogout={logout}
      />
      <div className="flex-1 p-6">
        {isLoading ? (
          <div className="space-y-4 max-w-3xl">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <Tabs defaultValue={defaultTab} className="h-full">
            <TabsList>
              <TabsTrigger value="config" className="gap-1.5">
                <Settings className="h-4 w-4" />
                配置
              </TabsTrigger>
              <TabsTrigger value="chat" className="gap-1.5">
                <MessageSquare className="h-4 w-4" />
                对话测试
              </TabsTrigger>
            </TabsList>

            <TabsContent value="config" className="max-w-3xl">
              <AgentForm
                agent={data}
                onSubmit={handleSubmit}
                isLoading={updateMutation.isPending}
              />
            </TabsContent>

            <TabsContent value="chat">
              <AgentTestChat
                agentId={agentId}
                agentName={data?.name || "Agent"}
              />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
