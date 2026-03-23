"use client";

import { useState, useCallback } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import api from "@/lib/api";
import { toast } from "sonner";

const ACCEPTED_TYPES = [".pdf", ".txt", ".md", ".docx"];

interface DocumentUploadProps {
  kbId: string;
  onUploaded: () => void;
}

export function DocumentUpload({ kbId, onUploaded }: DocumentUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadFile = useCallback(
    async (file: File) => {
      const ext = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");
      if (!ACCEPTED_TYPES.includes(ext)) {
        toast.error("仅支持 PDF、DOCX、TXT、MD 格式文件");
        return;
      }

      setUploading(true);
      setProgress(0);

      const formData = new FormData();
      formData.append("file", file);

      try {
        await api.post(`/knowledge/${kbId}/documents`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (e) => {
            if (e.total) {
              setProgress(Math.round((e.loaded / e.total) * 100));
            }
          },
        });
        toast.success("文档上传成功");
        onUploaded();
      } catch {
        toast.error("上传失败");
      } finally {
        setUploading(false);
        setProgress(0);
      }
    },
    [kbId, onUploaded]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (uploading) return;
      const file = e.dataTransfer.files[0];
      if (file) uploadFile(file);
    },
    [uploading, uploadFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) uploadFile(file);
      e.target.value = "";
    },
    [uploadFile]
  );

  return (
    <div className="space-y-2">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25",
          uploading && "pointer-events-none opacity-80"
        )}
      >
        <input
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          onChange={handleFileSelect}
          disabled={uploading}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
        {uploading ? (
          <>
            <Loader2 className="h-10 w-10 text-primary animate-spin mb-2" />
            <p className="text-sm font-medium">上传中...</p>
            <div className="mt-2 w-48 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        ) : (
          <>
            <FileUp className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-sm font-medium">
              拖拽文件到此处，或点击选择文件
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              支持 PDF、DOCX、TXT、MD 格式
            </p>
          </>
        )}
      </div>
    </div>
  );
}
