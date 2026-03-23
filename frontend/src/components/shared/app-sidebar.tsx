"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bot,
  BookOpen,
  MessageSquare,
  Headphones,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const navItems = [
  { href: "/dashboard", label: "概览", icon: BarChart3 },
  { href: "/agents", label: "Agent管理", icon: Bot },
  { href: "/knowledge", label: "知识库", icon: BookOpen },
  { href: "/conversations", label: "对话记录", icon: MessageSquare },
];

const externalLink = {
  href: "/workspace",
  label: "客服工作台",
  icon: Headphones,
};

export interface AppSidebarProps {
  user: { name: string; email: string };
  onLogout: () => void;
}

export function AppSidebar({ user, onLogout }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className="flex h-screen w-[240px] flex-col bg-[hsl(222_47%_11%)]"
      style={{ width: 240 }}
    >
      {/* Logo */}
      <div className="flex h-14 items-center px-6">
        <span className="text-lg font-semibold text-white">FlowDesk AI</span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-blue-500/10 text-white"
                  : "text-[hsl(213_27%_84%)] hover:bg-white/10 hover:text-white"
              )}
            >
              {isActive && (
                <span className="absolute inset-y-0 left-0 w-[3px] rounded-r bg-blue-500" />
              )}
              <Icon className="h-5 w-5 shrink-0" />
              {item.label}
            </Link>
          );
        })}

        <Separator className="my-4 bg-white/20" />

        {/* External link */}
        <a
          href={externalLink.href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-[hsl(213_27%_84%)] transition-colors hover:bg-white/10 hover:text-white"
        >
          <externalLink.icon className="h-5 w-5 shrink-0" />
          {externalLink.label}
        </a>
      </nav>

      {/* User info at bottom */}
      <div className="border-t border-white/20 p-4">
        <div className="mb-3 truncate text-sm text-[hsl(213_27%_84%)]">
          {user.email}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-[hsl(213_27%_84%)] hover:bg-white/10 hover:text-white"
          onClick={onLogout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          退出登录
        </Button>
      </div>
    </aside>
  );
}
