"use client";

import { AppTopbar } from "@/components/shared/app-topbar";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth-store";
import { OverviewCards } from "@/features/dashboard/overview-cards";
import { RecentConversations } from "@/features/dashboard/recent-conversations";

export default function DashboardPage() {
  const { user } = useAuth();
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="flex flex-col h-full">
      <AppTopbar
        title="概览"
        user={user ? { name: user.name, email: user.email } : undefined}
        onLogout={logout}
      />
      <div className="flex-1 p-6 space-y-6">
        <OverviewCards />
        <RecentConversations />
      </div>
    </div>
  );
}
