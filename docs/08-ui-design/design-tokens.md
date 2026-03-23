# FlowDesk AI — Design Tokens

> **版本**：v1.0-MVP
> **映射目标**：TailwindCSS `tailwind.config.ts` + CSS Custom Properties
> **组件库**：shadcn/ui

---

## 一、CSS Custom Properties（全局变量）

以下CSS变量定义在`:root`中，由shadcn/ui主题系统驱动。使用HSL格式以便动态调整。

```css
:root {
  /* ===== 基础语义色 ===== */
  --background: 210 20% 98%;        /* #F9FAFB 页面背景 */
  --foreground: 222 47% 11%;        /* #111827 默认文字 */

  --card: 0 0% 100%;                /* #FFFFFF 卡片背景 */
  --card-foreground: 222 47% 11%;

  --popover: 0 0% 100%;             /* 弹出层背景 */
  --popover-foreground: 222 47% 11%;

  /* ===== 主色 ===== */
  --primary: 217 91% 60%;           /* #3B82F6 蓝色主色 */
  --primary-foreground: 0 0% 100%;  /* 主色上的文字（白色）*/

  /* ===== 次要色 ===== */
  --secondary: 210 20% 96%;         /* #F3F4F6 次要按钮背景 */
  --secondary-foreground: 222 47% 11%;

  /* ===== 可变色 ===== */
  --muted: 210 20% 96%;             /* 弱化背景 */
  --muted-foreground: 215 16% 47%;  /* #6B7280 弱化文字 */

  --accent: 210 20% 96%;            /* 高亮行/悬浮背景 */
  --accent-foreground: 222 47% 11%;

  /* ===== 语义色 ===== */
  --destructive: 0 84% 60%;         /* #EF4444 错误/删除 */
  --destructive-foreground: 0 0% 100%;

  --success: 142 71% 45%;           /* #22C55E 成功 */
  --success-foreground: 0 0% 100%;

  --warning: 38 92% 50%;            /* #F59E0B 警告 */
  --warning-foreground: 0 0% 100%;

  /* ===== 边框/输入框/环 ===== */
  --border: 220 13% 91%;            /* #E5E7EB */
  --input: 220 13% 91%;
  --ring: 217 91% 60%;              /* 焦点环 = 主色 */

  /* ===== 圆角 ===== */
  --radius: 0.5rem;                 /* 8px 基础圆角 */

  /* ===== 侧边栏 ===== */
  --sidebar-bg: 222 47% 11%;        /* #111827 深色侧边栏 */
  --sidebar-foreground: 213 27% 84%;/* #D1D5DB */
  --sidebar-active: 217 91% 60%;    /* 选中项用主色 */
  --sidebar-width: 240px;

  /* ===== 对话气泡 ===== */
  --bubble-visitor: 217 91% 60%;    /* #3B82F6 访客气泡 */
  --bubble-ai: 210 20% 96%;         /* #F3F4F6 AI气泡 */
  --bubble-human: 138 76% 97%;      /* #F0FDF4 人工客服气泡 */

  /* ===== Widget ===== */
  --widget-width: 400px;
  --widget-height: 600px;
}
```

---

## 二、TailwindCSS 配置映射

```typescript
// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          bg: "hsl(var(--sidebar-bg))",
          foreground: "hsl(var(--sidebar-foreground))",
          active: "hsl(var(--sidebar-active))",
        },
        bubble: {
          visitor: "hsl(var(--bubble-visitor))",
          ai: "hsl(var(--bubble-ai))",
          human: "hsl(var(--bubble-human))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["Inter", "PingFang SC", "Microsoft YaHei", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
      width: {
        sidebar: "var(--sidebar-width)",
        widget: "var(--widget-width)",
      },
      height: {
        widget: "var(--widget-height)",
      },
      keyframes: {
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
      },
      animation: {
        blink: "blink 1s steps(1) infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
```

---

## 三、Token 命名规则

### 3.1 命名层级

```
--{category}-{element}-{variant}-{state}
```

| 层级 | 示例 | 说明 |
|------|------|------|
| category | `--color`, `--spacing`, `--font` | 大类 |
| element | `--primary`, `--border`, `--sidebar` | 具体元素 |
| variant | `--foreground`, `--bg` | 变体 |
| state | 通过Tailwind类处理（hover:, focus:） | 交互状态 |

### 3.2 shadcn/ui Token映射

shadcn/ui组件直接消费上述CSS变量，无需额外映射：

| shadcn组件 | 使用的Token |
|-----------|------------|
| `<Button>` | `--primary`, `--primary-foreground` |
| `<Button variant="secondary">` | `--secondary`, `--secondary-foreground` |
| `<Button variant="destructive">` | `--destructive`, `--destructive-foreground` |
| `<Button variant="outline">` | `--border`, `--foreground` |
| `<Button variant="ghost">` | `--accent`, `--accent-foreground` |
| `<Input>` | `--input`, `--ring`, `--foreground` |
| `<Card>` | `--card`, `--card-foreground`, `--border` |
| `<Badge>` | 各语义色 |
| `<Toast>` | 各语义色 |
| `<Dialog>` | `--popover`, `--popover-foreground` |

---

## 四、间距 Token

不需要自定义，直接使用Tailwind默认间距系统（4px基准）：

| Token | Tailwind | 像素 | 使用场景 |
|-------|---------|------|---------|
| `spacing-1` | `p-1` / `m-1` | 4px | 最小间距 |
| `spacing-2` | `p-2` / `m-2` | 8px | 紧凑间距 |
| `spacing-3` | `p-3` / `m-3` | 12px | 表格内边距 |
| `spacing-4` | `p-4` / `m-4` | 16px | 标准间距 |
| `spacing-5` | `p-5` / `m-5` | 20px | 卡片内边距 |
| `spacing-6` | `p-6` / `m-6` | 24px | 页面内边距 |
| `spacing-8` | `p-8` / `m-8` | 32px | 大区块间距 |

---

## 五、断点 Token

使用Tailwind默认断点：

| 断点 | 宽度 | Tailwind前缀 | 适用 |
|------|------|-------------|------|
| sm | 640px | `sm:` | — |
| md | 768px | `md:` | 平板 |
| lg | 1024px | `lg:` | 小桌面 |
| xl | 1280px | `xl:` | 标准桌面（管理后台最低） |
| 2xl | 1536px | `2xl:` | 宽屏 |

---

## 六、Z-index 层级

| 层级 | 值 | 使用场景 |
|------|---|---------|
| 基础 | 0 | 普通内容 |
| 浮层 | 10 | 下拉菜单、Tooltip |
| 侧边栏 | 20 | 固定侧边栏 |
| 弹窗遮罩 | 40 | Dialog backdrop |
| 弹窗 | 50 | Dialog/Modal |
| Toast | 60 | Toast通知 |
| Widget | 9999 | Chat Widget（嵌入第三方页面） |
