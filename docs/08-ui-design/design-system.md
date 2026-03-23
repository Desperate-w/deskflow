# FlowDesk AI — Design System

> **版本**：v1.0-MVP
> **技术映射**：TailwindCSS 3.4 + shadcn/ui + CSS Custom Properties
> **设计理念**：专业、克制、高效

---

## 一、设计原则

| 原则 | 释义 | 在UI中的体现 |
|------|------|-------------|
| **专业可信** | 企业级SaaS产品需要传递稳定感 | 冷色调主色、充足留白、规整对齐 |
| **效率优先** | 客服场景信息密度高，操作要快 | 紧凑但不拥挤的信息布局、键盘快捷键 |
| **层次分明** | 多角色多场景，信息层级清晰 | 灰度系统区分层级、阴影区分海拔 |
| **一致克制** | 减少认知负担，降低学习成本 | 统一组件、统一交互模式、不做花哨动效 |

---

## 二、色彩系统

### 2.1 品牌色

```
主色 Primary
  ┌───────────────────────────────────────────────────────┐
  │  50     100    200    300    400    500    600    700  │
  │ #EFF6FF #DBEAFE #BFDBFE #93C5FD #60A5FA #3B82F6 #2563EB #1D4ED8 │
  └───────────────────────────────────────────────────────┘
                                           ▲
                                       主色(500)
```

| 用途 | 色值 | Tailwind |
|------|------|---------|
| 主色（按钮、链接、高亮） | `#3B82F6` | `blue-500` |
| 主色悬浮 | `#2563EB` | `blue-600` |
| 主色按下 | `#1D4ED8` | `blue-700` |
| 主色浅背景 | `#EFF6FF` | `blue-50` |
| 主色边框 | `#BFDBFE` | `blue-200` |

### 2.2 语义色

| 语义 | 色值 | Tailwind | 使用场景 |
|------|------|---------|---------|
| 成功 | `#22C55E` | `green-500` | 状态就绪、操作成功Toast |
| 警告 | `#F59E0B` | `amber-500` | 处理中状态、注意提示 |
| 错误 | `#EF4444` | `red-500` | 失败状态、删除确认、校验错误 |
| 信息 | `#3B82F6` | `blue-500` | 信息提示（与主色一致） |

### 2.3 中性色

| 用途 | 色值 | Tailwind |
|------|------|---------|
| 页面背景 | `#F9FAFB` | `gray-50` |
| 卡片背景 | `#FFFFFF` | `white` |
| 侧边栏背景 | `#111827` | `gray-900` |
| 侧边栏文字 | `#D1D5DB` | `gray-300` |
| 一级文字 | `#111827` | `gray-900` |
| 二级文字 | `#6B7280` | `gray-500` |
| 三级文字/占位 | `#9CA3AF` | `gray-400` |
| 边框 | `#E5E7EB` | `gray-200` |
| 分割线 | `#F3F4F6` | `gray-100` |

### 2.4 对话角色色

| 角色 | 气泡背景 | 文字色 | 说明 |
|------|---------|--------|------|
| 访客 | `#3B82F6` (blue-500) | `#FFFFFF` | 右侧蓝底白字 |
| AI | `#F3F4F6` (gray-100) | `#111827` | 左侧灰底黑字 |
| 人工客服 | `#F0FDF4` (green-50) | `#111827` | 左侧绿底黑字，区别于AI |
| 系统消息 | 无背景 | `#9CA3AF` | 居中灰色小字 |

---

## 三、字体系统

### 3.1 字体族

```css
--font-sans: "Inter", "PingFang SC", "Microsoft YaHei", sans-serif;
--font-mono: "JetBrains Mono", "Fira Code", monospace;
```

- **正文**：`--font-sans`（中英混排优化）
- **代码/Prompt编辑器**：`--font-mono`

### 3.2 字号层级

| 层级 | 字号 | 行高 | 字重 | Tailwind | 使用场景 |
|------|------|------|------|---------|---------|
| H1 | 24px | 32px | 700 | `text-2xl font-bold` | 页面标题 |
| H2 | 20px | 28px | 600 | `text-xl font-semibold` | 区块标题 |
| H3 | 16px | 24px | 600 | `text-base font-semibold` | 卡片标题 |
| Body | 14px | 20px | 400 | `text-sm` | 正文（默认） |
| Body-small | 12px | 16px | 400 | `text-xs` | 辅助文字、时间戳 |
| Caption | 11px | 14px | 400 | `text-[11px]` | 极小辅助说明 |
| Data-large | 28px | 36px | 700 | `text-3xl font-bold` | 数据卡片数字 |

### 3.3 字重

| 字重 | 数值 | Tailwind | 用途 |
|------|------|---------|------|
| Regular | 400 | `font-normal` | 正文 |
| Medium | 500 | `font-medium` | 按钮文字、表头 |
| Semibold | 600 | `font-semibold` | 小标题 |
| Bold | 700 | `font-bold` | 页面标题、数据数字 |

---

## 四、间距系统

### 4.1 基准网格

**基准单位**：4px（Tailwind默认）

| 间距 | 像素 | Tailwind | 使用场景 |
|------|------|---------|---------|
| xs | 4px | `1` | 图标与文字间距 |
| sm | 8px | `2` | 紧凑元素间距 |
| md | 12px | `3` | 表单项间距 |
| base | 16px | `4` | 标准内边距、段间距 |
| lg | 20px | `5` | 卡片内边距 |
| xl | 24px | `6` | 区块间距 |
| 2xl | 32px | `8` | 页面级区块间距 |
| 3xl | 48px | `12` | 大区块分隔 |

### 4.2 页面间距规范

| 区域 | 规范 |
|------|------|
| 页面外边距（内容区到边缘） | 24px (`p-6`) |
| 卡片内边距 | 20px (`p-5`) 或 24px (`p-6`) |
| 表格单元格内边距 | 12px 16px (`px-4 py-3`) |
| 表单项垂直间距 | 16px (`space-y-4`) |
| 按钮组间距 | 8px (`gap-2`) |

---

## 五、圆角系统

| 用途 | 半径 | Tailwind |
|------|------|---------|
| 按钮 | 6px | `rounded-md` |
| 输入框 | 6px | `rounded-md` |
| 卡片 | 8px | `rounded-lg` |
| 对话气泡 | 12px | `rounded-xl` |
| 头像/Badge | 9999px | `rounded-full` |
| 弹窗 | 12px | `rounded-xl` |

---

## 六、阴影系统

| 层级 | 效果 | Tailwind | 使用场景 |
|------|------|---------|---------|
| 无 | — | `shadow-none` | 列表项 |
| 低 | 0 1px 2px rgba(0,0,0,0.05) | `shadow-sm` | 卡片 |
| 中 | 0 4px 6px rgba(0,0,0,0.07) | `shadow-md` | 下拉菜单、悬浮卡片 |
| 高 | 0 10px 15px rgba(0,0,0,0.1) | `shadow-lg` | 弹窗 |
| 极高 | 0 20px 25px rgba(0,0,0,0.15) | `shadow-xl` | Chat Widget浮窗 |

---

## 七、图标系统

| 属性 | 规范 |
|------|------|
| 图标库 | Lucide React（shadcn/ui默认） |
| 默认尺寸 | 16px (`w-4 h-4`) |
| 导航图标 | 20px (`w-5 h-5`) |
| 空状态图标 | 48px (`w-12 h-12`) |
| 图标颜色 | 跟随文字颜色，或使用`text-gray-400` |
| 图标与文字间距 | 8px (`gap-2`) |

---

## 八、动效规范

| 类型 | 时长 | 缓动函数 | Tailwind |
|------|------|---------|---------|
| 悬浮状态变化 | 150ms | ease-in-out | `transition-colors duration-150` |
| 展开/收起 | 200ms | ease-out | `transition-all duration-200` |
| 弹窗出现 | 200ms | ease-out | `animate-in fade-in` |
| 弹窗消失 | 150ms | ease-in | `animate-out fade-out` |
| Toast滑入 | 300ms | ease-out | `animate-in slide-in-from-top` |
| 骨架屏闪烁 | 1.5s | linear (循环) | `animate-pulse` |
| 打字机光标 | 1s | steps (循环) | `animate-blink` 自定义 |

---

## 九、暗色模式（P1）

MVP阶段仅支持亮色模式。暗色模式作为P1预留：

- Design Token使用CSS变量，便于切换
- 组件使用`bg-background`、`text-foreground`等语义化类名
- shadcn/ui原生支持`dark:`前缀
