# FlowDesk AI — 前端架构设计

> **技术栈**：Next.js 14 (App Router) + TypeScript + TailwindCSS + shadcn/ui
> **包管理**：pnpm

---

## 一、项目目录结构

```
flowdesk-web/
├── public/
│   └── favicon.ico
├── src/
│   ├── app/                          ← Next.js App Router
│   │   ├── (auth)/                   ← 认证路由组（无侧边栏布局）
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx            ← 居中卡片布局
│   │   │
│   │   ├── (dashboard)/              ← 管理后台路由组（侧边栏布局）
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx          ← P02 概览
│   │   │   ├── agents/
│   │   │   │   ├── page.tsx          ← P03 Agent列表
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx      ← P04 Agent编辑
│   │   │   ├── knowledge/
│   │   │   │   ├── page.tsx          ← P05 知识库列表
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx      ← P06 知识库详情
│   │   │   ├── conversations/
│   │   │   │   ├── page.tsx          ← P07 对话列表
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx      ← P08 对话详情
│   │   │   └── layout.tsx            ← 侧边栏+顶栏布局
│   │   │
│   │   ├── workspace/                ← 客服工作台（独立布局）
│   │   │   ├── page.tsx              ← P09 工作台
│   │   │   └── layout.tsx            ← 三栏全屏布局
│   │   │
│   │   ├── layout.tsx                ← 根布局（字体、全局样式）
│   │   └── globals.css               ← CSS变量 + Tailwind指令
│   │
│   ├── components/
│   │   ├── ui/                       ← shadcn/ui 基础组件
│   │   ├── shared/                   ← 通用业务组件
│   │   │   ├── app-sidebar.tsx
│   │   │   ├── app-topbar.tsx
│   │   │   ├── data-card.tsx
│   │   │   ├── status-badge.tsx
│   │   │   ├── empty-state.tsx
│   │   │   └── confirm-dialog.tsx
│   │   └── chat/                     ← 对话组件
│   │       ├── chat-bubble.tsx
│   │       ├── chat-input.tsx
│   │       ├── ai-suggestion.tsx
│   │       └── conversation-card.tsx
│   │
│   ├── features/                     ← 页面级业务模块
│   │   ├── auth/
│   │   │   └── login-form.tsx
│   │   ├── dashboard/
│   │   │   ├── overview-cards.tsx
│   │   │   └── recent-conversations.tsx
│   │   ├── agents/
│   │   │   ├── agent-card.tsx
│   │   │   ├── agent-form.tsx
│   │   │   └── agent-test-chat.tsx
│   │   ├── knowledge/
│   │   │   ├── kb-card.tsx
│   │   │   ├── document-upload.tsx
│   │   │   ├── document-table.tsx
│   │   │   └── chunk-preview.tsx
│   │   ├── conversations/
│   │   │   ├── conversation-table.tsx
│   │   │   └── conversation-transcript.tsx
│   │   └── workspace/
│   │       ├── conversation-list.tsx
│   │       ├── chat-window.tsx
│   │       └── auxiliary-panel.tsx
│   │
│   ├── hooks/                        ← 自定义Hooks
│   │   ├── use-auth.ts
│   │   ├── use-websocket.ts
│   │   └── use-debounce.ts
│   │
│   ├── lib/                          ← 工具库
│   │   ├── api.ts                    ← Axios实例配置
│   │   ├── socket.ts                 ← WebSocket连接管理
│   │   ├── utils.ts                  ← cn()等工具函数
│   │   └── constants.ts              ← 常量定义
│   │
│   ├── stores/                       ← Zustand状态仓库
│   │   ├── auth-store.ts             ← 用户认证状态
│   │   ├── workspace-store.ts        ← 工作台UI状态
│   │   └── widget-store.ts           ← Widget状态
│   │
│   └── types/                        ← TypeScript类型定义
│       ├── api.ts                    ← API请求/响应类型
│       ├── models.ts                 ← 数据模型类型
│       └── websocket.ts             ← WebSocket消息类型
│
├── widget/                           ← Chat Widget独立构建
│   ├── src/
│   │   ├── widget.tsx
│   │   └── widget.css
│   └── build.ts                      ← 构建为独立JS文件
│
├── tailwind.config.ts
├── tsconfig.json
├── next.config.mjs
├── package.json
└── .env.local
```

---

## 二、路由设计

### 2.1 路由表

| 路由 | 页面 | 路由组 | 布局 | 权限 |
|------|------|--------|------|------|
| `/login` | 登录页 | `(auth)` | 居中卡片 | 公开 |
| `/dashboard` | 概览 | `(dashboard)` | 侧边栏 | admin |
| `/agents` | Agent列表 | `(dashboard)` | 侧边栏 | admin |
| `/agents/new` | 创建Agent | `(dashboard)` | 侧边栏 | admin |
| `/agents/[id]` | 编辑Agent | `(dashboard)` | 侧边栏 | admin |
| `/knowledge` | 知识库列表 | `(dashboard)` | 侧边栏 | admin |
| `/knowledge/[id]` | 知识库详情 | `(dashboard)` | 侧边栏 | admin |
| `/conversations` | 对话列表 | `(dashboard)` | 侧边栏 | admin, operator |
| `/conversations/[id]` | 对话详情 | `(dashboard)` | 侧边栏 | admin, operator |
| `/workspace` | 客服工作台 | 独立 | 三栏全屏 | admin, operator |

### 2.2 路由守卫

```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  if (pathname === '/login') {
    if (token) return NextResponse.redirect('/dashboard');
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect('/login');
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

---

## 三、状态管理策略

### 3.1 状态分类

| 类别 | 工具 | 示例 |
|------|------|------|
| **服务端状态** | React Query | Agent列表、对话记录、知识库数据 |
| **客户端状态** | Zustand | 登录用户信息、工作台当前选中对话、Widget开关 |
| **表单状态** | react-hook-form | Agent配置表单、登录表单 |
| **实时状态** | WebSocket + Zustand | 新消息、对话状态变更、在线状态 |

### 3.2 React Query配置

```typescript
// lib/api.ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,      // 30秒内不重新请求
      retry: 1,                // 失败重试1次
      refetchOnWindowFocus: false,
    },
  },
});
```

### 3.3 Zustand Store示例

```typescript
// stores/auth-store.ts
interface AuthState {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

// stores/workspace-store.ts
interface WorkspaceState {
  selectedConversationId: string | null;
  activeTab: 'pending' | 'active' | 'closed';
  selectConversation: (id: string) => void;
  setTab: (tab: string) => void;
}
```

---

## 四、API调用层

### 4.1 Axios实例

```typescript
// lib/api.ts
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL + '/api/v1',
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

### 4.2 React Query Hooks

```typescript
// hooks/use-agents.ts
export function useAgents() {
  return useQuery({
    queryKey: ['agents'],
    queryFn: () => api.get('/agents').then(r => r.data),
  });
}

export function useCreateAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAgentInput) => api.post('/agents', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['agents'] }),
  });
}
```

---

## 五、WebSocket集成

```typescript
// lib/socket.ts
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function connectWorkspace(token: string) {
  socket = io(process.env.NEXT_PUBLIC_WS_URL + '/ws/operator', {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('new_message', (data) => { /* 更新对话 */ });
  socket.on('conversation_update', (data) => { /* 状态变更 */ });
  socket.on('ai_suggestion', (data) => { /* AI建议 */ });

  return socket;
}
```

---

## 六、Chat Widget架构

Widget作为独立JS构建，嵌入第三方网站：

```
widget/src/widget.tsx
  → 使用Preact（轻量）或React
  → Shadow DOM隔离样式
  → 独立WebSocket连接
  → 构建产出: flowdesk-widget.min.js (~50KB gzipped)
```

加载方式：
```html
<script src="https://cdn.flowdesk.ai/widget.js" data-agent-id="ag_xxx" async></script>
```

Widget在`DOMContentLoaded`后自动：
1. 创建Shadow DOM容器
2. 注入Widget样式
3. 渲染聊天气泡
4. 点击后建立WebSocket连接

---

## 七、构建与部署

| 命令 | 用途 |
|------|------|
| `pnpm dev` | 开发模式 (localhost:3000) |
| `pnpm build` | 生产构建 |
| `pnpm start` | 生产运行 |
| `pnpm lint` | ESLint检查 |
| `pnpm build:widget` | 构建Widget独立JS |
