"use client";

import { Trash2, Eye } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDate, formatFileSize } from "@/lib/utils";
import type { Document } from "@/types/models";

interface DocumentTableProps {
  documents: Document[];
  kbId: string;
  onDelete: (docId: string) => void;
  onPreview: (docId: string, filename: string) => void;
}

interface DocumentTableProps {
  documents: Document[];
  kbId: string;
  onDelete: (docId: string) => void;
}

export function DocumentTable({
  documents,
  kbId,
  onDelete,
  onPreview,
}: DocumentTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>文件名</TableHead>
          <TableHead>文件类型</TableHead>
          <TableHead>文件大小</TableHead>
          <TableHead>状态</TableHead>
          <TableHead>分块数</TableHead>
          <TableHead>创建时间</TableHead>
          <TableHead className="w-[80px]">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.map((doc) => (
          <TableRow key={doc.id}>
            <TableCell className="font-medium">{doc.filename}</TableCell>
            <TableCell className="text-muted-foreground">
              {doc.file_type?.toUpperCase() ?? "-"}
            </TableCell>
            <TableCell className="text-muted-foreground">
              {doc.file_size != null ? formatFileSize(doc.file_size) : "-"}
            </TableCell>
            <TableCell>
              <StatusBadge status={doc.status} />
            </TableCell>
            <TableCell className="text-muted-foreground">
              {doc.chunk_count ?? 0}
            </TableCell>
            <TableCell className="text-muted-foreground">
              {formatDate(doc.created_at)}
            </TableCell>
            <TableCell className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => onPreview(doc.id, doc.filename)}
                title="预览"
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive hover:text-destructive"
                onClick={() => onDelete(doc.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
