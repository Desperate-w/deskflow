"use client";

import { AppTopbar } from "@/components/shared/app-topbar";
import { ConversationTable } from "@/features/conversations/conversation-table";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth-store";

export default function ConversationsPage() {
  const { user } = useAuth();
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="flex flex-col h-full">
      <AppTopbar
        title="对话记录"
        user={user ? { name: user.name, email: user.email } : undefined}
        onLogout={logout}
      />
      <div className="flex-1 p-6">
        <h2 className="text-lg font-semibold mb-6">所有对话</h2>
        <ConversationTable />
      </div>
    </div>
  );
}
