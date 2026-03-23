# 导航与页面结构设计

> 最后更新：2026-03-19

---

## 一、导航结构

### 管理后台（Dashboard）— 侧边栏导航

```
┌─────────────────────────────────────────────────────┐
│ 🤖 FlowDesk AI                                     │
├──────────┬──────────────────────────────────────────┤
│          │                                          │
│ 📊 概览   │              页面内容区                   │
│          │                                          │
│ 🤖 Agent │                                          │
│  · 列表   │                                          │
│  · 创建   │                                          │
│          │                                          │
│ 📚 知识库  │                                          │
│  · 列表   │                                          │
│          │                                          │
│ 💬 对话记录│                                          │
│          │                                          │
│ 📈 数据(P1)│                                         │
│          │                                          │
│ ──────── │                                          │
│ ⚙️ 设置  │                                          │
│          │                                          │
├──────────┴──────────────────────────────────────────┤
│  客服工作台入口    ·    文档    ·    退出登录          │
└─────────────────────────────────────────────────────┘
```

**侧边栏菜单项**：

| 菜单项 | 图标 | 路由 | 说明 |
|--------|------|------|------|
| 概览 | BarChart | `/dashboard` | 首页，数据摘要+快速入口 |
| Agent管理 | Bot | `/dashboard/agents` | 父菜单，可展开 |
| · Agent列表 | - | `/dashboard/agents` | Agent卡片列表 |
| · 创建Agent | - | `/dashboard/agents/new` | 创建表单 |
| 知识库 | BookOpen | `/dashboard/knowledge` | 知识库列表 |
| 对话记录 | MessageSquare | `/dashboard/conversations` | 历史对话 |
| 数据看板 | TrendingUp | `/dashboard/analytics` | P1功能 |
| 设置 | Settings | `/dashboard/settings` | 个人设置 |

**侧边栏交互**：
- 宽度：240px（桌面端），可收起为64px（仅显示图标）
- 当前页面对应菜单高亮
- 子菜单展开/折叠

### 客服工作台（Operator Console）— 无传统导航

工作台采用全屏三栏布局，不使用传统侧边栏导航：

```
┌──────────────────────────────────────────────────────┐
│ FlowDesk AI 工作台          🔍 搜索   小周 ▼  返回后台│
├─────────┬────────────────────────┬───────────────────┤
│ 对话列表 │      对话窗口            │    辅助面板        │
│ 240px   │      自适应              │    320px          │
└─────────┴────────────────────────┴───────────────────┘
```

顶栏功能：
- 左侧：产品Logo和名称
- 中间：搜索对话（按访客名/消息内容）
- 右侧：当前用户名 + 返回管理后台入口

### 访客Chat Widget — 无导航

Widget是嵌入式组件，不包含导航结构：

```
┌─────────────────────┐
│ 🤖 FlowDesk 客服  ✕ │  ← 头部（Agent名称 + 关闭）
├─────────────────────┤
│                     │
│   消息区域           │  ← 主体（可滚动）
│                     │
├─────────────────────┤
│ 输入消息...    发送  │  ← 底部（输入框 + 发送）
├─────────────────────┤
│ Powered by FlowDesk │  ← 脚部（品牌标识）
└─────────────────────┘
```

---

## 二、页面路由设计

### 管理后台路由表

| 路由 | 页面 | 布局 | 权限 |
|------|------|------|------|
| `/login` | 登录页 | 无侧边栏 | 公开 |
| `/dashboard` | 概览首页 | 侧边栏 | admin, operator |
| `/dashboard/agents` | Agent列表 | 侧边栏 | admin |
| `/dashboard/agents/new` | 创建Agent | 侧边栏 | admin |
| `/dashboard/agents/[id]` | Agent详情/编辑 | 侧边栏 | admin |
| `/dashboard/knowledge` | 知识库列表 | 侧边栏 | admin |
| `/dashboard/knowledge/[id]` | 知识库详情 | 侧边栏 | admin |
| `/dashboard/conversations` | 对话记录列表 | 侧边栏 | admin, operator |
| `/dashboard/conversations/[id]` | 对话详情 | 侧边栏 | admin, operator |
| `/dashboard/analytics` | 数据看板(P1) | 侧边栏 | admin |
| `/dashboard/settings` | 系统设置 | 侧边栏 | admin, operator |

### 客服工作台路由表

| 路由 | 页面 | 布局 | 权限 |
|------|------|------|------|
| `/operator` | 工作台主页 | 三栏全屏 | operator, admin |
| `/operator/history` | 历史对话 | 三栏全屏 | operator, admin |

### 访客Widget路由

| 路由 | 说明 |
|------|------|
| `/widget/[agent_id]` | Widget独立页面（也可用iframe嵌入） |

---

## 三、面包屑导航

管理后台的内容页面使用面包屑导航，帮助用户理解层级位置：

| 页面 | 面包屑 |
|------|--------|
| Agent列表 | 概览 / Agent管理 |
| Agent详情 | 概览 / Agent管理 / FlowDesk客服助手 |
| 知识库详情 | 概览 / 知识库 / 产品文档 |
| 知识库文档详情 | 概览 / 知识库 / 产品文档 / 使用手册.pdf |
| 对话详情 | 概览 / 对话记录 / #1234 |

---

## 四、响应式设计策略

### 断点定义

| 断点 | 宽度 | 适用设备 |
|------|------|---------|
| sm | < 768px | 手机（MVP不优先） |
| md | 768-1024px | 平板 |
| lg | 1024-1440px | 笔记本 |
| xl | > 1440px | 外接显示器 |

### 各端响应式策略

**管理后台**：
- lg及以上：侧边栏展开 + 内容区
- md：侧边栏收起为图标模式（64px）
- sm：侧边栏变为抽屉式（点击汉堡菜单弹出）

**客服工作台**：
- xl：三栏完整显示（240px + auto + 320px）
- lg：三栏，辅助面板可折叠
- md及以下：两栏（对话列表为抽屉式），辅助面板为弹出层

**Chat Widget**：
- lg及以上：悬浮窗口（400px × 600px）
- md及以下：全屏对话界面

---

## 五、导航间的跳转关系

```mermaid
graph LR
    Login[登录页] -->|admin| Dashboard[管理后台]
    Login -->|operator| Operator[客服工作台]
    Dashboard -->|顶栏链接| Operator
    Operator -->|顶栏链接| Dashboard
    Dashboard -->|Agent详情-嵌入代码| Widget[Chat Widget]

    Dashboard -->|Agent详情| AgentEdit[Agent编辑]
    Dashboard -->|知识库详情| KBDetail[知识库管理]
    Dashboard -->|对话记录| ConvDetail[对话详情]
```

**角色默认着陆页**：
- `admin` 角色 → `/dashboard`（管理后台概览）
- `operator` 角色 → `/operator`（客服工作台）
- 两种角色均可通过顶栏切换到另一个应用
