"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import api from "@/lib/api";
import { AppTopbar } from "@/components/shared/app-topbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DocumentUpload } from "@/features/knowledge/document-upload";
import { DocumentTable } from "@/features/knowledge/document-table";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth-store";
import type { KnowledgeBase, Document } from "@/types/models";

interface Chunk {
  id: string;
  content: string;
  chunk_index: number;
  vector_id: string | null;
}

interface DocumentContent {
  id: string;
  filename: string;
  file_type: string;
  chunks: Chunk[];
}

export default function KnowledgeDetailPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const logout = useAuthStore((s) => s.logout);
  const kbId = params.id as string;
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ id: string; filename: string } | null>(null);

  const { data: previewData, isLoading: previewLoading } = useQuery({
    queryKey: ["document-content", kbId, previewDoc?.id],
    queryFn: () =>
      api
        .get(`/knowledge/${kbId}/documents/${previewDoc?.id}/content`)
        .then((r) => r.data.data as DocumentContent),
    enabled: !!previewDoc?.id,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["knowledge", kbId],
    queryFn: () =>
      api.get(`/knowledge/${kbId}`).then((r) => r.data.data as KnowledgeBase),
  });

  const deleteDocMutation = useMutation({
    mutationFn: (docId: string) =>
      api.delete(`/knowledge/${kbId}/documents/${docId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge", kbId] });
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      toast.success("文档已删除");
      setDeleteDocId(null);
    },
    onError: () => toast.error("删除失败"),
  });

  const documents: Document[] = data?.documents ?? [];

  const refetch = () => {
    queryClient.invalidateQueries({ queryKey: ["knowledge", kbId] });
    queryClient.invalidateQueries({ queryKey: ["knowledge"] });
  };

  return (
    <div className="flex flex-col h-full">
      <AppTopbar
        title={data?.name ?? "知识库详情"}
        user={user ? { name: user.name, email: user.email } : { name: "", email: "" }}
        onLogout={logout}
      />
      <div className="flex-1 p-6">
        <Button variant="ghost" size="sm" className="mb-4 -ml-2" asChild>
          <Link href="/knowledge">
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回知识库列表
          </Link>
        </Button>

        {isLoading ? (
          <div className="space-y-6">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : data ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">知识库信息</h2>
              </CardHeader>
              <CardContent className="space-y-2">
                <div>
                  <span className="text-sm text-muted-foreground">名称：</span>
                  <span className="text-sm font-medium">{data.name}</span>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">描述：</span>
                  <span className="text-sm">
                    {data.description || "暂无描述"}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Agent ID：</span>
                  <span className="text-sm font-mono">{data.agent_id}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">上传文档</h2>
                <p className="text-sm text-muted-foreground">
                  支持 PDF、DOCX、TXT、MD 格式，上传后将在后台自动处理
                </p>
              </CardHeader>
              <CardContent>
                <DocumentUpload kbId={kbId} onUploaded={refetch} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">文档列表</h2>
              </CardHeader>
              <CardContent>
                {documents.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    暂无文档，请上传文档
                  </p>
                ) : (
                  <DocumentTable
                    documents={documents}
                    kbId={kbId}
                    onDelete={setDeleteDocId}
                    onPreview={(docId, filename) => setPreviewDoc({ id: docId, filename })}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          <p className="text-muted-foreground">知识库不存在</p>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteDocId}
        onOpenChange={(open) => !open && setDeleteDocId(null)}
        title="确认删除"
        description="删除后将无法恢复，该文档的分块和向量数据也将被清除。确定要删除这个文档吗？"
        confirmText="删除"
        variant="destructive"
        onConfirm={() =>
          deleteDocId && deleteDocMutation.mutate(deleteDocId)
        }
        loading={deleteDocMutation.isPending}
      />

      <Dialog open={!!previewDoc} onOpenChange={() => setPreviewDoc(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{previewDoc?.filename}</DialogTitle>
          </DialogHeader>
          {previewLoading ? (
            <div className="flex-1 overflow-auto p-4 space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-[80%]" />
              <Skeleton className="h-4 w-[90%]" />
              <Skeleton className="h-4 w-full" />
            </div>
          ) : previewData?.chunks && previewData.chunks.length > 0 ? (
            <ScrollArea className="flex-1 border-t mt-4">
              <div className="p-4 space-y-4">
                {previewData.chunks.map((chunk) => (
                  <div key={chunk.id} className="relative">
                    <div className="text-xs text-muted-foreground mb-1">
                      分块 {chunk.chunk_index + 1}
                    </div>
                    <div className="text-sm whitespace-pre-wrap">{chunk.content}</div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex-1 overflow-auto p-4 text-center text-muted-foreground">
              暂无内容
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
