"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, BookOpen, FileUp, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import api from "@/lib/api";
import { AppTopbar } from "@/components/shared/app-topbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { KBCard } from "@/features/knowledge/kb-card";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth-store";
import type { KnowledgeBase, Agent } from "@/types/models";
import type { KBCreateInput } from "@/types/api";

export default function KnowledgePage() {
  const { user } = useAuth();
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState<KBCreateInput>({
    name: "",
    description: "",
    agent_id: "",
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["knowledge"],
    queryFn: () =>
      api.get("/knowledge?page=1&page_size=50").then((r) => r.data),
  });

  const { data: agentsData } = useQuery({
    queryKey: ["agents"],
    queryFn: () => api.get("/agents?page=1&page_size=50").then((r) => r.data),
  });

  const agents: Agent[] = agentsData?.data || [];

  const createMutation = useMutation({
    mutationFn: async (input: KBCreateInput) => {
      const res = await api.post("/knowledge", input);
      const kbId = res.data.data.id;

      // Upload files if any
      if (selectedFiles.length > 0) {
        setUploading(true);
        for (const file of selectedFiles) {
          const formData = new FormData();
          formData.append("file", file);
          await api.post(`/knowledge/${kbId}/documents`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        }
        setUploading(false);
      }

      return kbId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      toast.success("知识库创建成功");
      setCreateOpen(false);
      setFormData({ name: "", description: "", agent_id: "" });
      setSelectedFiles([]);
    },
    onError: () => {
      setUploading(false);
      toast.error("创建失败");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/knowledge/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      toast.success("知识库已删除");
      setDeleteId(null);
    },
    onError: () => toast.error("删除失败"),
  });

  const kbs: KnowledgeBase[] = data?.data || [];

  const activeAgents = agents.filter((a) => a.status === "active");

  const ACCEPTED_TYPES = [".pdf", ".txt", ".md", ".docx"];

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter((file) => {
      const ext = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");
      if (!ACCEPTED_TYPES.includes(ext)) {
        toast.error(`${file.name} 格式不支持`);
        return false;
      }
      return true;
    });
    setSelectedFiles((prev) => [...prev, ...validFiles]);
    e.target.value = "";
  }, []);

  const removeFile = useCallback((index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleCreate = () => {
    if (!formData.name.trim()) {
      toast.error("请输入知识库名称");
      return;
    }
    if (!formData.agent_id.trim()) {
      toast.error("请选择关联的 Agent");
      return;
    }
    createMutation.mutate(formData);
  };

  return (
    <div className="flex flex-col h-full">
      <AppTopbar
        title="知识库"
        user={user ? { name: user.name, email: user.email } : { name: "", email: "" }}
        onLogout={logout}
      />
      <div className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">所有知识库</h2>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            新建知识库
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-48 rounded-lg bg-muted animate-pulse"
              />
            ))}
          </div>
        ) : kbs.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-12 w-12 text-muted-foreground" />}
            title="还没有创建任何知识库"
            description="创建知识库并上传文档，让 AI Agent 拥有专业知识"
            action={{
              label: "新建知识库",
              onClick: () => setCreateOpen(true),
            }}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {kbs.map((kb) => (
              <KBCard key={kb.id} kb={kb} onDelete={setDeleteId} />
            ))}
          </div>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建知识库</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="kb-name">名称</Label>
              <Input
                id="kb-name"
                placeholder="知识库名称"
                value={formData.name}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, name: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kb-desc">描述</Label>
              <Textarea
                id="kb-desc"
                placeholder="知识库描述（可选）"
                value={formData.description ?? ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, description: e.target.value }))
                }
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kb-agent">关联 Agent</Label>
              <Select
                value={formData.agent_id}
                onValueChange={(value) =>
                  setFormData((p) => ({ ...p, agent_id: value }))
                }
              >
                <SelectTrigger id="kb-agent">
                  <SelectValue placeholder="请选择 Agent" />
                </SelectTrigger>
                <SelectContent>
                  {activeAgents.length === 0 ? (
                    <SelectItem value="__none__" disabled>
                      暂无可用 Agent，请先创建
                    </SelectItem>
                  ) : (
                    activeAgents.map((agent) => (
                      <SelectItem key={agent.id} value={agent.id}>
                        {agent.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>上传文档（可选）</Label>
              <div
                className={cn(
                  "relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-4 transition-colors",
                  "border-muted-foreground/25 hover:border-muted-foreground/50"
                )}
              >
                <input
                  type="file"
                  accept={ACCEPTED_TYPES.join(",")}
                  onChange={handleFileSelect}
                  multiple
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                <FileUp className="h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">
                  拖拽文件到此处，或点击选择文件
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  支持 PDF、DOCX、TXT、MD 格式
                </p>
              </div>
              {selectedFiles.length > 0 && (
                <div className="space-y-2 mt-2">
                  {selectedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between text-sm bg-muted rounded px-3 py-2"
                    >
                      <span className="truncate">{file.name}</span>
                      <button
                        onClick={() => removeFile(index)}
                        className="ml-2 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateOpen(false);
                setSelectedFiles([]);
              }}
              disabled={createMutation.isPending}
            >
              取消
            </Button>
            <Button
              onClick={handleCreate}
              disabled={createMutation.isPending || uploading}
            >
              {createMutation.isPending || uploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {uploading ? "上传中..." : "创建中..."}
                </>
              ) : (
                "创建"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="确认删除"
        description="删除后将无法恢复，相关知识库及其文档、分块和向量数据也将被清除。确定要删除这个知识库吗？"
        confirmText="删除"
        variant="destructive"
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
