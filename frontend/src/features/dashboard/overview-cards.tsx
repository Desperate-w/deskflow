"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { DataCard } from "@/components/shared/data-card";
import { Skeleton } from "@/components/ui/skeleton";

export function OverviewCards() {
  const { data: agents } = useQuery({
    queryKey: ["agents-stats"],
    queryFn: () => api.get("/agents?page=1&page_size=1").then((r) => r.data),
  });

  const { data: conversations } = useQuery({
    queryKey: ["conversations-stats"],
    queryFn: () => api.get("/conversations?page=1&page_size=1").then((r) => r.data),
  });

  const { data: knowledge } = useQuery({
    queryKey: ["knowledge-stats"],
    queryFn: () => api.get("/knowledge?page=1&page_size=1").then((r) => r.data),
  });

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <DataCard
        title="活跃 Agent"
        value={agents?.total ?? "-"}
      />
      <DataCard
        title="总对话数"
        value={conversations?.total ?? "-"}
      />
      <DataCard
        title="知识库数量"
        value={knowledge?.total ?? "-"}
      />
      <DataCard
        title="待接入对话"
        value="-"
        subtitle="需人工处理"
      />
    </div>
  );
}
