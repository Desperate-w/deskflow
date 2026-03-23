"use client";

import { BookOpen, MoreHorizontal, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { KnowledgeBase } from "@/types/models";
import Link from "next/link";

interface KBCardProps {
  kb: KnowledgeBase;
  onDelete: (id: string) => void;
}

export function KBCard({ kb, onDelete }: KBCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-start justify-between pb-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">
              <Link
                href={`/knowledge/${kb.id}`}
                className="hover:underline focus:outline-none focus:underline"
              >
                {kb.name}
              </Link>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Agent ID: {kb.agent_id}
            </p>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => onDelete(kb.id)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              删除
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
          {kb.description || "暂无描述"}
        </p>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>文档数: {kb.document_count ?? 0}</span>
        </div>
      </CardContent>
    </Card>
  );
}
