# FlowDesk AI — 技术选型与依赖清单

> **版本**：v1.0-MVP

---

## 一、技术选型总览

```
┌─────────────────────────────────────────────────────────────┐
│                        部署层                                │
│  Docker Compose · Nginx                                     │
├─────────────────────────────────────────────────────────────┤
│           前端                    │         后端             │
│  Next.js 14 (App Router)        │  Python 3.11             │
│  TypeScript 5.x                 │  FastAPI 0.110+          │
│  TailwindCSS 3.4                │  SQLAlchemy 2.0          │
│  shadcn/ui                      │  Alembic                 │
│  Zustand                        │  LangChain 0.2+          │
│  React Query (TanStack)         │  Pydantic 2.x            │
│  Socket.IO Client               │  python-jose (JWT)       │
├─────────────────────────────────────────────────────────────┤
│                      数据层                                  │
│  PostgreSQL 16  ·  Redis 7  ·  ChromaDB 0.5+               │
├─────────────────────────────────────────────────────────────┤
│                      AI 服务                                 │
│  DeepSeek Chat API  ·  bge-large-zh-v1.5 (Embedding)       │
└─────────────────────────────────────────────────────────────┘
```

---

## 二、前端依赖清单

### 2.1 核心框架

| 包名 | 版本 | 用途 |
|------|------|------|
| `next` | ^14.2 | React全栈框架，App Router |
| `react` | ^18.3 | UI库 |
| `react-dom` | ^18.3 | DOM渲染 |
| `typescript` | ^5.4 | 类型系统 |

### 2.2 UI/样式

| 包名 | 版本 | 用途 |
|------|------|------|
| `tailwindcss` | ^3.4 | 原子化CSS |
| `tailwindcss-animate` | ^1.0 | 动画插件 |
| `@radix-ui/*` | latest | shadcn/ui底层原语 |
| `class-variance-authority` | ^0.7 | 组件变体管理 |
| `clsx` | ^2.1 | 条件className合并 |
| `tailwind-merge` | ^2.2 | Tailwind类名冲突解决 |
| `lucide-react` | ^0.370 | 图标库 |

### 2.3 状态/数据

| 包名 | 版本 | 用途 |
|------|------|------|
| `zustand` | ^4.5 | 轻量状态管理（用户认证、UI状态） |
| `@tanstack/react-query` | ^5.28 | 服务端状态管理（API数据缓存） |
| `axios` | ^1.6 | HTTP客户端 |
| `socket.io-client` | ^4.7 | WebSocket客户端 |

### 2.4 工具

| 包名 | 版本 | 用途 |
|------|------|------|
| `react-hook-form` | ^7.51 | 表单管理 |
| `zod` | ^3.22 | Schema验证（配合react-hook-form） |
| `date-fns` | ^3.6 | 日期格式化 |
| `react-markdown` | ^9.0 | Markdown渲染（AI回答） |
| `react-dropzone` | ^14.2 | 拖拽文件上传 |
| `sonner` | ^1.4 | Toast通知 |

### 2.5 开发工具

| 包名 | 版本 | 用途 |
|------|------|------|
| `eslint` | ^8.57 | 代码检查 |
| `prettier` | ^3.2 | 代码格式化 |
| `@types/node` | ^20 | Node类型定义 |
| `@types/react` | ^18 | React类型定义 |

---

## 三、后端依赖清单

### 3.1 核心框架

| 包名 | 版本 | 用途 |
|------|------|------|
| `fastapi` | ^0.110 | Web框架 |
| `uvicorn[standard]` | ^0.29 | ASGI服务器 |
| `pydantic` | ^2.7 | 数据验证/序列化 |
| `pydantic-settings` | ^2.2 | 环境变量管理 |

### 3.2 数据库

| 包名 | 版本 | 用途 |
|------|------|------|
| `sqlalchemy` | ^2.0 | ORM |
| `alembic` | ^1.13 | 数据库迁移 |
| `asyncpg` | ^0.29 | PostgreSQL异步驱动 |
| `redis` | ^5.0 | Redis客户端 |

### 3.3 认证/安全

| 包名 | 版本 | 用途 |
|------|------|------|
| `python-jose[cryptography]` | ^3.3 | JWT Token处理 |
| `passlib[bcrypt]` | ^1.7 | 密码哈希 |
| `python-multipart` | ^0.0.9 | 文件上传解析 |

### 3.4 AI/LangChain

| 包名 | 版本 | 用途 |
|------|------|------|
| `langchain` | ^0.2 | AI编排框架 |
| `langchain-community` | ^0.2 | 社区集成 |
| `langchain-openai` | ^0.1 | OpenAI兼容接口（DeepSeek） |
| `chromadb` | ^0.5 | 向量数据库 |
| `sentence-transformers` | ^3.0 | Embedding模型本地推理 |

### 3.5 文档处理

| 包名 | 版本 | 用途 |
|------|------|------|
| `pypdf` | ^4.1 | PDF文本提取 |
| `python-magic` | ^0.4 | 文件类型检测 |

### 3.6 工具

| 包名 | 版本 | 用途 |
|------|------|------|
| `httpx` | ^0.27 | 异步HTTP客户端（LLM调用） |
| `python-dotenv` | ^1.0 | .env文件加载 |
| `structlog` | ^24.1 | 结构化日志 |

### 3.7 开发工具

| 包名 | 版本 | 用途 |
|------|------|------|
| `black` | ^24.3 | 代码格式化 |
| `ruff` | ^0.3 | 快速Linter |
| `mypy` | ^1.9 | 类型检查 |
| `pytest` | ^8.1 | 测试框架 |
| `pytest-asyncio` | ^0.23 | 异步测试 |

---

## 四、基础设施

### 4.1 数据库

| 组件 | 版本 | 部署方式 | 端口 |
|------|------|---------|------|
| PostgreSQL | 16 | Docker | 5432 |
| Redis | 7-alpine | Docker | 6379 |
| ChromaDB | 0.5+ | Docker | 8000 |

### 4.2 反向代理

| 组件 | 版本 | 用途 |
|------|------|------|
| Nginx | 1.25 | 反向代理、静态资源、SSL终止 |

---

## 五、外部服务

| 服务 | 提供商 | 用途 | 计费模式 |
|------|--------|------|---------|
| LLM Chat API | DeepSeek | 对话生成 | 按Token计费 |
| Embedding模型 | 本地部署 bge-large-zh-v1.5 | 文本向量化 | 无（本地推理） |

---

## 六、版本兼容性矩阵

| 运行环境 | 最低要求 |
|---------|---------|
| Node.js | 18.17+ (LTS) |
| Python | 3.11+ |
| Docker | 24.0+ |
| Docker Compose | 2.20+ |
| npm/pnpm | pnpm 9+ (推荐) |

---

## 七、环境变量清单

```bash
# .env.example

# === 数据库 ===
DATABASE_URL=postgresql+asyncpg://flowdesk:password@localhost:5432/flowdesk
REDIS_URL=redis://localhost:6379/0
CHROMA_HOST=localhost
CHROMA_PORT=8000

# === JWT ===
JWT_SECRET_KEY=your-secret-key-change-in-production
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=2

# === DeepSeek API ===
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxx
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEEPSEEK_MODEL=deepseek-chat

# === Embedding ===
EMBEDDING_MODEL=BAAI/bge-large-zh-v1.5
EMBEDDING_DEVICE=cpu

# === 文件存储 ===
UPLOAD_DIR=./uploads
MAX_FILE_SIZE_MB=20

# === 应用配置 ===
APP_NAME=FlowDesk AI
APP_ENV=development
LOG_LEVEL=INFO
CORS_ORIGINS=http://localhost:3000
```
