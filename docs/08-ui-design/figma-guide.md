# FlowDesk AI — Figma设计稿使用指南

> **版本**：v1.0-MVP
> **适用对象**：前端开发工程师

---

## 一、设计稿组织结构

由于MVP阶段未使用Figma工具产出设计稿，本项目以**文档化Design System + 高保真ASCII原型**替代。前端开发应参照以下文档体系：

```
docs/08-ui-design/
├── design-system.md         ← 色彩/字体/间距/圆角/阴影/动效规范
├── design-tokens.md         ← CSS变量 + TailwindCSS配置
├── component-library.md     ← 组件库规范（基础组件+业务组件）
├── responsive-strategy.md   ← 响应式断点与适配策略
├── page-designs/
│   └── all-pages.md         ← 10个P0页面高保真视觉描述
└── figma-guide.md           ← 本文档（开发查阅指南）
```

---

## 二、从文档到代码的映射流程

### 2.1 初始化项目

```
1. 创建Next.js项目
2. 安装TailwindCSS
3. 初始化shadcn/ui（npx shadcn-ui@latest init）
4. 将 design-tokens.md 中的CSS变量写入 globals.css
5. 将 design-tokens.md 中的Tailwind配置写入 tailwind.config.ts
```

### 2.2 安装shadcn/ui组件

根据 `component-library.md` 列出的基础组件，逐个安装：

```bash
npx shadcn-ui@latest add button
npx shadcn-ui@latest add input
npx shadcn-ui@latest add card
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add table
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add select
npx shadcn-ui@latest add slider
npx shadcn-ui@latest add skeleton
npx shadcn-ui@latest add scroll-area
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add switch
npx shadcn-ui@latest add alert-dialog
npx shadcn-ui@latest add tooltip
```

### 2.3 开发自定义组件

根据 `component-library.md` 第三、四部分：

| 组件 | 文件路径 | 参考章节 |
|------|---------|---------|
| AppSidebar | `src/components/shared/app-sidebar.tsx` | 组件库 3.1 |
| AppTopbar | `src/components/shared/app-topbar.tsx` | 组件库 3.2 |
| DataCard | `src/components/shared/data-card.tsx` | 组件库 3.3 |
| StatusBadge | `src/components/shared/status-badge.tsx` | 组件库 3.4 |
| EmptyState | `src/components/shared/empty-state.tsx` | 组件库 3.5 |
| ConfirmDialog | `src/components/shared/confirm-dialog.tsx` | 组件库 3.6 |
| ChatBubble | `src/components/chat/chat-bubble.tsx` | 组件库 4.1 |
| ChatInput | `src/components/chat/chat-input.tsx` | 组件库 4.2 |
| AISuggestion | `src/components/chat/ai-suggestion.tsx` | 组件库 4.3 |
| ConversationCard | `src/components/chat/conversation-card.tsx` | 组件库 4.4 |

### 2.4 实现页面

按 `page-designs/all-pages.md` 中的视觉描述逐页实现：

| 优先级 | 页面 | 布局模式 | 路由 |
|--------|------|---------|------|
| 1 | P01 登录页 | 独立居中 | `/login` |
| 2 | P02 概览页 | Sidebar+Content | `/dashboard` |
| 3 | P03 Agent列表 | Sidebar+Content | `/agents` |
| 4 | P04 Agent编辑 | Sidebar+Content | `/agents/[id]` |
| 5 | P05 知识库列表 | Sidebar+Content | `/knowledge` |
| 6 | P06 知识库详情 | Sidebar+Content | `/knowledge/[id]` |
| 7 | P07 对话列表 | Sidebar+Content | `/conversations` |
| 8 | P08 对话详情 | Sidebar+Content | `/conversations/[id]` |
| 9 | P09 工作台 | 三栏全屏 | `/workspace` |
| 10 | P10 Widget | 悬浮窗口 | 独立部署 |

---

## 三、设计规范速查

### 3.1 色彩速查

| 用途 | 类名 |
|------|------|
| 主按钮 | `bg-primary text-primary-foreground` |
| 页面背景 | `bg-background` |
| 卡片 | `bg-card border rounded-lg shadow-sm` |
| 一级文字 | `text-foreground` |
| 二级文字 | `text-muted-foreground` |
| 边框 | `border` |
| 成功状态 | `text-success` / `bg-success` |
| 错误状态 | `text-destructive` / `bg-destructive` |

### 3.2 间距速查

| 场景 | 类名 |
|------|------|
| 页面内边距 | `p-6` |
| 卡片内边距 | `p-5` 或 `p-6` |
| 元素间距 | `gap-4` 或 `space-y-4` |
| 紧凑间距 | `gap-2` 或 `space-y-2` |
| 区块间距 | `space-y-8` |

### 3.3 常用组合

```
// 页面标题
<h1 className="text-2xl font-bold text-foreground">页面标题</h1>

// 区块标题
<h2 className="text-xl font-semibold text-foreground">区块标题</h2>

// 辅助说明
<p className="text-sm text-muted-foreground">辅助说明文字</p>

// 页面布局容器
<div className="p-6 space-y-6">...</div>

// 卡片网格
<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">...</div>
```

---

## 四、设计QA检查清单

每个页面开发完成后，按以下清单验收：

### 4.1 视觉检查

- [ ] 颜色与Design System一致
- [ ] 字号/字重/行高符合字体层级规范
- [ ] 间距遵循4px基准网格
- [ ] 圆角使用正确（按钮md/卡片lg/气泡xl）
- [ ] 阴影层级正确（卡片sm/下拉md/弹窗lg）

### 4.2 组件检查

- [ ] 使用shadcn/ui标准组件，未自行实现已有组件
- [ ] 按钮变体正确（主操作default/次要secondary/危险destructive）
- [ ] Badge颜色与状态映射正确
- [ ] 空状态使用EmptyState组件
- [ ] 确认弹窗使用ConfirmDialog组件

### 4.3 交互检查

- [ ] 按钮hover/active/disabled状态完整
- [ ] 输入框focus/error/disabled状态完整
- [ ] 加载状态使用Skeleton组件
- [ ] 操作反馈使用Toast组件
- [ ] 动效时长和缓动函数正确

### 4.4 响应式检查

- [ ] ≥1280px桌面端显示正常
- [ ] 1024-1279px侧边栏折叠
- [ ] <768px管理后台显示不支持提示
- [ ] Chat Widget在各尺寸下表现正常

---

## 五、设计与开发协作约定

| 约定 | 说明 |
|------|------|
| 文档为准 | 以本系列文档为最终设计依据 |
| 统一语言 | 使用Tailwind类名和shadcn/ui组件名作为沟通语言 |
| 变更流程 | 设计变更先更新文档，再通知开发 |
| 组件优先 | 新需求优先考虑是否可用已有组件组合实现 |
| 像素容差 | ±2px可接受（非像素完美要求，MVP优先级） |
