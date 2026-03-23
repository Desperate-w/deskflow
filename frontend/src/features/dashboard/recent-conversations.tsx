"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { relativeTime } from "@/lib/utils";
import type { Conversation } from "@/types/models";
import Link from "next/link";

export function RecentConversations() {
  const { data, isLoading } = useQuery({
    queryKey: ["recent-conversations"],
    queryFn: () =>
      api.get("/conversations?page=1&page_size=5").then((r) => r.data),
  });

  const conversations: Conversation[] = data?.data || [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>最近对话</CardTitle>
        <Link
          href="/conversations"
          className="text-sm text-primary hover:underline"
        >
          查看全部
        </Link>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>对话ID</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>消息数</TableHead>
                <TableHead>时间</TableHead>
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
                      {conv.id.slice(0, 8)}...
                    </Link>
                  </TableCell>
                  <TableCell>{conv.agent_name || "-"}</TableCell>
                  <TableCell>
                    <StatusBadge status={conv.status} />
                  </TableCell>
                  <TableCell>{conv.message_count}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {relativeTime(conv.updated_at)}
                  </TableCell>
                </TableRow>
              ))}
              {conversations.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    暂无对话记录
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
