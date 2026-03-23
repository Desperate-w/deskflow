export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";
export const WS_BASE_URL =
  process.env.NEXT_PUBLIC_WS_URL ||
  (typeof window !== "undefined"
    ? `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}`
    : "ws://localhost:8000");

export const STATUS_MAP: Record<string, { label: string; variant: string }> = {
  active: { label: "活跃", variant: "success" },
  inactive: { label: "停用", variant: "secondary" },
  ready: { label: "就绪", variant: "success" },
  processing: { label: "处理中", variant: "warning" },
  uploading: { label: "上传中", variant: "warning" },
  failed: { label: "失败", variant: "destructive" },
  ai_processing: { label: "AI处理中", variant: "default" },
  pending_human: { label: "待接入", variant: "warning" },
  human_processing: { label: "人工处理中", variant: "success" },
  closed: { label: "已结束", variant: "secondary" },
};

export const NAV_ITEMS = [
  { label: "概览", href: "/dashboard", icon: "BarChart3" },
  { label: "Agent管理", href: "/agents", icon: "Bot" },
  { label: "知识库", href: "/knowledge", icon: "BookOpen" },
  { label: "对话记录", href: "/conversations", icon: "MessageSquare" },
] as const;

export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_FILE_SIZE_MB = 20;
