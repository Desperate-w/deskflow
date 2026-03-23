"use client";

import { useAuth } from "@/hooks/use-auth";
import { AppSidebar } from "@/components/shared/app-sidebar";
import { useAuthStore } from "@/stores/auth-store";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="flex h-screen">
      <AppSidebar
        user={user ? { name: user.name, email: user.email } : { name: "", email: "" }}
        onLogout={logout}
      />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
