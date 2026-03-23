"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import api from "@/lib/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, truncate } from "@/lib/utils";
import type { Conversation } from "@/types/models";
import { useDebounce } from "@/hooks/use-debounce";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

const STATUS_OPTIONS = [
  { value: "all", label: "全部" },
  { value: "ai_processing", label: "AI处理中" },
  { value: "pending_human", label: "待接入" },
  { value: "human_processing", label: "人工处理中" },
  { value: "closed", label: "已结束" },
] as const;

const PAGE_SIZE = 20;

export function ConversationTable() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("all");
  const [agentFilter, setAgentFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedAgent = useDebounce(agentFilter, 300);
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useQuery({
    queryKey: [
      "conversations",
      page,
      status === "all" ? undefined : status,
      debouncedAgent || undefined,
      debouncedSearch || undefined,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("page_size", String(PAGE_SIZE));
      if (status !== "all") params.set("status", status);
      if (debouncedAgent) params.set("agent_id", debouncedAgent);
      if (debouncedSearch) params.set("search", debouncedSearch);
      const res = await api.get(`/conversations?${params.toString()}`);
      return res.data;
    },
  });

  const conversations: Conversation[] = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE) || 1;

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="状态" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="搜索..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-[200px]"
          />
        </div>
        <Input
          placeholder="Agent ID 筛选"
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="w-[180px]"
        />
      </div>

      {/* Table */}
      <div className="rounded-md border">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>消息数</TableHead>
                <TableHead>创建时间</TableHead>
                <TableHead>更新时间</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {conversations.map((conv) => (
                <TableRow key={conv.id}>
                  <TableCell className="font-mono text-sm">
                    <Link
                      href={`/conversations/${conv.id}`}
                      className="text-primary hover:underline"
                    >
                      {truncate(conv.id, 12)}
                    </Link>
                  </TableCell>
                  <TableCell>{conv.agent_name ?? "-"}</TableCell>
                  <TableCell>
                    <StatusBadge status={conv.status} />
                  </TableCell>
                  <TableCell>{conv.message_count}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(conv.created_at)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(conv.updated_at)}
                  </TableCell>
                </TableRow>
              ))}
              {conversations.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-12"
                  >
                    暂无对话记录
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Pagination */}
      {total > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            共 {total} 条，第 {page} / {totalPages} 页
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
