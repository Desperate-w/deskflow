"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { ConversationCard } from "@/components/chat/conversation-card";
import { Search } from "lucide-react";
import api from "@/lib/api";
import type { Conversation } from "@/types/models";

type TabType = "pending" | "active" | "closed";

const TAB_TO_STATUS: Record<TabType, string> = {
  pending: "pending_human",
  active: "human_processing",
  closed: "closed",
};

interface ConversationListProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function ConversationList({
  selectedId,
  onSelect,
  activeTab,
  onTabChange,
}: ConversationListProps) {
  const [search, setSearch] = useState("");

  const { data } = useQuery({
    queryKey: ["workspace-conversations", activeTab],
    queryFn: () =>
      api
        .get(`/conversations?status=${TAB_TO_STATUS[activeTab]}&page_size=50`)
        .then((r) => r.data),
    refetchInterval: 5000,
  });

  const conversations: Conversation[] = data?.data || [];
  const filtered = search
    ? conversations.filter(
        (c) =>
          c.id.includes(search) ||
          c.agent_name?.includes(search) ||
          c.visitor_id?.includes(search)
      )
    : conversations;

  return (
    <div className="flex flex-col h-full border-r">
      <div className="p-3 border-b space-y-3">
        <h2 className="font-semibold text-sm">对话列表</h2>
        <Tabs value={activeTab} onValueChange={(v) => onTabChange(v as TabType)}>
          <TabsList className="w-full">
            <TabsTrigger value="pending" className="flex-1 text-xs">待接入</TabsTrigger>
            <TabsTrigger value="active" className="flex-1 text-xs">处理中</TabsTrigger>
            <TabsTrigger value="closed" className="flex-1 text-xs">已结束</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="搜索对话..."
            className="pl-8 h-8 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {filtered.map((conv) => (
            <ConversationCard
              key={conv.id}
              id={conv.id}
              visitorId={conv.visitor_id}
              status={conv.status}
              agentName={conv.agent_name}
              updatedAt={conv.updated_at}
              isSelected={conv.id === selectedId}
              onClick={() => onSelect(conv.id)}
            />
          ))}
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              暂无对话
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
