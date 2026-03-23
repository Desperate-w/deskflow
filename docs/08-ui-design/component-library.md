# FlowDesk AI — 组件库规范

> **版本**：v1.0-MVP
> **基础库**：shadcn/ui（基于Radix UI + Tailwind CSS）
> **原则**：优先使用shadcn/ui组件，仅对业务特有组件自行封装

---

## 一、组件分层

```
┌─────────────────────────────────────────────┐
│              页面 Pages                      │
│  (LoginPage, DashboardPage, WorkspacePage)  │
├─────────────────────────────────────────────┤
│            业务组件 Features                 │
│  (ChatWindow, ConversationList, AgentForm)  │
├─────────────────────────────────────────────┤
│            通用组件 Shared                   │
│  (AppLayout, Sidebar, DataCard, StatusBadge)│
├─────────────────────────────────────────────┤
│         基础组件 UI (shadcn/ui)              │
│  (Button, Input, Card, Dialog, Badge, ...)  │
└─────────────────────────────────────────────┘
```

---

## 二、基础组件（来自shadcn/ui）

### 2.1 Button

| 变体 | 样式 | 使用场景 |
|------|------|---------|
| `default` | 蓝底白字 | 主操作：创建、保存、发送 |
| `secondary` | 灰底黑字 | 次要操作：取消、返回 |
| `destructive` | 红底白字 | 危险操作：删除 |
| `outline` | 白底灰边 | 辅助操作：筛选、导出 |
| `ghost` | 无边无底 | 紧凑操作：表格行内编辑、图标按钮 |

| 尺寸 | 高度 | 内边距 | 使用场景 |
|------|------|-------|---------|
| `sm` | 32px | px-3 | 表格行内、紧凑区域 |
| `default` | 36px | px-4 | 标准表单 |
| `lg` | 40px | px-6 | 登录页、重要CTA |

```
┌─────────────────────────────────────────────────────┐
│                   按钮示例                            │
│                                                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐             │
│  │ 创建Agent │ │   取消    │ │   删除    │             │
│  │ (default) │ │(secondary)│ │(destruct.)│            │
│  │ 蓝底白字  │ │ 灰底黑字   │ │ 红底白字   │            │
│  └──────────┘ └──────────┘ └──────────┘             │
│                                                     │
│  ┌──────────┐ ┌────┐                                │
│  │  筛选 ▾   │ │ ⚙  │ ← ghost图标按钮                │
│  │ (outline) │ └────┘                                │
│  └──────────┘                                       │
└─────────────────────────────────────────────────────┘
```

### 2.2 Input / Textarea

| 属性 | 规范 |
|------|------|
| 高度 | 36px（Input）/ 自适应（Textarea） |
| 边框 | 1px `--border`，焦点时2px `--ring` |
| 圆角 | `rounded-md` (6px) |
| 占位符 | `text-muted-foreground` |
| 错误状态 | 边框变为`--destructive`，下方显示红色提示 |
| 禁用状态 | `opacity-50 cursor-not-allowed` |

### 2.3 Card

```
┌─────────────────────────────────────┐  ← border + rounded-lg + shadow-sm
│  Card Header                        │  ← p-6，font-semibold
│─────────────────────────────────────│  ← border-b
│                                     │
│  Card Content                       │  ← p-6
│                                     │
│─────────────────────────────────────│  ← border-t (可选)
│  Card Footer                        │  ← p-6，按钮组靠右
└─────────────────────────────────────┘
```

### 2.4 Badge（状态标签）

| 变体 | 样式 | 使用场景 |
|------|------|---------|
| `default` | 蓝底白字 | 通用标签 |
| `secondary` | 灰底灰字 | 草稿、未激活 |
| `success` (自定义) | 绿底绿字 | 就绪、在线、活跃 |
| `warning` (自定义) | 黄底黄字 | 处理中、等待 |
| `destructive` | 红底红字 | 失败、离线 |

```
  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
  │ ● 活跃  │ │ ● 处理中 │ │ ● 就绪  │ │ ● 失败  │ │ ● 停用  │
  │ blue   │ │ amber  │ │ green  │ │  red   │ │  gray  │
  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘
```

### 2.5 Dialog（弹窗）

| 属性 | 规范 |
|------|------|
| 宽度 | `sm:max-w-md`（确认弹窗）/ `sm:max-w-lg`（表单弹窗） |
| 圆角 | `rounded-xl` |
| 阴影 | `shadow-lg` |
| 遮罩 | 黑色50%透明 |
| 动画 | fade-in + scale（200ms） |

确认弹窗结构：

```
┌──────────────────────────────────┐
│  ⚠ 确认删除                      │  ← 标题 + 图标
│                                  │
│  删除后无法恢复，确定要删除        │  ← 描述
│  文档"产品手册.pdf"吗？            │
│                                  │
│              ┌────────┐ ┌──────┐ │
│              │  取消   │ │ 删除  │ │  ← 按钮靠右
│              │secondary│ │destru│ │
│              └────────┘ └──────┘ │
└──────────────────────────────────┘
```

### 2.6 Table

| 属性 | 规范 |
|------|------|
| 表头 | `bg-muted` 灰色背景，`font-medium`，文字左对齐 |
| 行高 | 48px |
| 行悬浮 | `hover:bg-muted/50` |
| 边框 | 行底`border-b` |
| 分页 | 底部靠右，每页10/20/50条 |

### 2.7 Toast

| 类型 | 图标 | 背景色 | 持续时间 |
|------|------|--------|---------|
| success | ✓ (CheckCircle) | 白底 + 左侧绿色条 | 3秒 |
| error | ✕ (XCircle) | 白底 + 左侧红色条 | 5秒（需手动关闭） |
| warning | ⚠ (AlertTriangle) | 白底 + 左侧黄色条 | 4秒 |
| info | ℹ (Info) | 白底 + 左侧蓝色条 | 3秒 |

```
┌──────────────────────────────────┐
│ ┃  ✓ Agent创建成功                │  ← 左侧绿色条
│ ┃     已自动跳转到Agent配置页      │
│ ┃                            [×] │  ← 关闭按钮
└──────────────────────────────────┘
```

### 2.8 其他基础组件

| 组件 | 来源 | 说明 |
|------|------|------|
| Select | shadcn/ui | 模型选择、状态筛选 |
| Slider | shadcn/ui | 温度、阈值调整 |
| Tabs | shadcn/ui | 对话列表分组、Agent详情Tab |
| Tooltip | shadcn/ui | 图标按钮悬浮说明 |
| Skeleton | shadcn/ui | 骨架屏加载 |
| ScrollArea | shadcn/ui | 对话消息滚动区域 |
| DropdownMenu | shadcn/ui | 用户菜单、行操作菜单 |
| Switch | shadcn/ui | Agent启用/停用 |

---

## 三、通用业务组件

### 3.1 AppSidebar — 管理后台侧边栏

```
┌──────────────────┐
│   FlowDesk AI    │  ← Logo + 产品名，白色
│                  │
│  📊 概览          │  ← 活跃项：蓝色背景条 + 白色文字
│  🤖 Agent管理     │     默认项：灰色文字
│  📚 知识库        │
│  💬 对话记录      │
│  🎧 客服工作台 →  │  ← 外链，新Tab打开
│                  │
│    ·····         │
│                  │
│  👤 admin@co.com │  ← 底部用户信息
│     退出登录      │
└──────────────────┘

宽度：240px
背景：gray-900
文字：gray-300（默认）/ white（活跃）
活跃指示器：左侧3px蓝色竖条 + bg-blue-500/10
```

### 3.2 AppTopbar — 顶部栏

```
┌──────────────────────────────────────────────────────┐
│  概览 > Agent管理 > 编辑                    👤 Admin ▾ │
│  ← 面包屑导航                              用户下拉菜单  │
└──────────────────────────────────────────────────────┘

高度：56px
背景：white
底部边框：border-b
```

### 3.3 DataCard — 数据统计卡片

```
┌─────────────────────┐
│  总对话数             │  ← text-sm text-muted-foreground
│  1,234        ↑12%  │  ← text-3xl font-bold + 绿色趋势
│  较昨日 +148         │  ← text-xs text-muted-foreground
└─────────────────────┘

内边距：p-6
背景：card
圆角：rounded-lg
阴影：shadow-sm
```

### 3.4 StatusBadge — 状态标签

映射关系：

| 状态值 | 显示文字 | Badge变体 |
|--------|---------|----------|
| `active` | 活跃 | success |
| `inactive` | 停用 | secondary |
| `ready` | 就绪 | success |
| `processing` | 处理中 | warning |
| `failed` | 失败 | destructive |
| `ai_processing` | AI处理中 | default |
| `pending_human` | 待接入 | warning |
| `human_processing` | 人工处理中 | success |
| `closed` | 已结束 | secondary |

### 3.5 EmptyState — 空状态

```
┌─────────────────────────────────────┐
│                                     │
│           ┌─────────┐              │
│           │  📦 48px │              │  ← Lucide图标
│           └─────────┘              │
│                                     │
│        还没有创建任何Agent           │  ← text-base font-medium
│     创建你的第一个AI Agent，         │  ← text-sm text-muted-foreground
│     开始智能客服之旅                 │
│                                     │
│        ┌────────────────┐          │
│        │  + 创建Agent    │          │  ← Button default
│        └────────────────┘          │
│                                     │
└─────────────────────────────────────┘
```

### 3.6 ConfirmDialog — 确认弹窗

基于shadcn/ui的`AlertDialog`封装：

| 属性 | 类型 | 说明 |
|------|------|------|
| `title` | string | 弹窗标题 |
| `description` | string | 描述文字 |
| `confirmText` | string | 确认按钮文字（默认"确认"） |
| `variant` | "default" \| "destructive" | 确认按钮样式 |
| `onConfirm` | () => void | 确认回调 |

---

## 四、对话相关业务组件

### 4.1 ChatBubble — 对话气泡

```
访客消息（右对齐）：
                          ┌──────────────────────┐
                          │  你们产品怎么收费？    │ ← bg-bubble-visitor
                          │                      │   text-white
                          └──────────────────────┘
                                         14:32  ← text-xs text-muted

AI消息（左对齐）：
  ┌─────────────────────────────────────┐
  │ 🤖 FlowDesk AI                      │ ← 角色标识
  ├─────────────────────────────────────┤
  │  我们提供三种套餐方案：              │ ← bg-bubble-ai
  │  1. 基础版：¥99/月                  │   text-foreground
  │  2. 专业版：¥299/月                 │   支持Markdown渲染
  │  3. 企业版：定制报价                 │
  │                                     │
  │  📎 引用来源                         │ ← 可折叠引用区域
  │  ├ 产品手册.pdf (相关度92%)          │   text-xs
  │  └ 价格说明.md (相关度87%)           │
  └─────────────────────────────────────┘
  14:32

人工客服消息（左对齐）：
  ┌─────────────────────────────────────┐
  │ 👤 客服小王                          │
  ├─────────────────────────────────────┤
  │  您好，我来为您详细介绍...           │ ← bg-bubble-human
  └─────────────────────────────────────┘
  14:35

系统消息（居中）：
           ── AI正在为您转接人工客服 ──     ← text-muted-foreground
                                            text-xs 居中
```

### 4.2 ChatInput — 消息输入框

```
┌─────────────────────────────────────────┐
│                                         │
│  请输入您的问题...              ┌──────┐ │
│                                │ 发送  │ │ ← disabled when empty
│                                └──────┘ │
├─────────────────────────────────────────┤
│  字数：0/1000                           │ ← 接近上限时变红
└─────────────────────────────────────────┘
```

### 4.3 AISuggestion — AI建议卡片（客服工作台）

```
┌─────────────────────────────────────┐
│  💡 AI建议回复                       │ ← 标题
├─────────────────────────────────────┤
│                                     │
│  根据知识库，该用户的问题答案是...    │ ← 建议内容
│                                     │
│  📎 引用来源                         │
│  └ 产品手册.pdf (相关度92%)          │
│                                     │
│  ┌────────┐ ┌──────────────┐       │
│  │  采纳   │ │  编辑后发送   │       │
│  │ default │ │   outline    │       │
│  └────────┘ └──────────────┘       │
└─────────────────────────────────────┘

背景：blue-50
边框：blue-200
```

### 4.4 ConversationCard — 对话列表卡片

```
┌─────────────────────────────────────┐
│ 🟢 访客 #v8f3a  ← source_url      │  ← 左侧状态圆点
│ "你们产品怎么收费？"                │  ← 最后消息摘要，单行截断
│ 2分钟前           Agent: 智能客服   │  ← 时间 + Agent名称
│                               (2)  │  ← 未读数Badge
└─────────────────────────────────────┘

选中态：bg-accent + 左侧3px蓝色竖条
悬浮态：bg-accent/50
```

---

## 五、组件目录结构

```
src/
├── components/
│   ├── ui/               ← shadcn/ui 基础组件
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── badge.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   ├── toast.tsx
│   │   ├── select.tsx
│   │   ├── slider.tsx
│   │   ├── skeleton.tsx
│   │   ├── scroll-area.tsx
│   │   ├── dropdown-menu.tsx
│   │   └── switch.tsx
│   │
│   ├── shared/           ← 通用业务组件
│   │   ├── app-sidebar.tsx
│   │   ├── app-topbar.tsx
│   │   ├── data-card.tsx
│   │   ├── status-badge.tsx
│   │   ├── empty-state.tsx
│   │   └── confirm-dialog.tsx
│   │
│   └── chat/             ← 对话相关组件
│       ├── chat-bubble.tsx
│       ├── chat-input.tsx
│       ├── ai-suggestion.tsx
│       └── conversation-card.tsx
│
├── features/             ← 页面级业务组件
│   ├── dashboard/
│   ├── agents/
│   ├── knowledge/
│   ├── conversations/
│   ├── workspace/
│   └── widget/
```
