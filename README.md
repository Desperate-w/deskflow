# FlowDesk AI - 智能客服 Agent 系统

企业级多轮对话智能客服系统，基于 RAG 技术实现知识库问答、AI 自动回复与人工坐席协作。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Next.js 14 / TypeScript / TailwindCSS / shadcn/ui / Zustand |
| 后端 | Python 3.9+ / FastAPI / SQLAlchemy 2.0 / Pydantic v2 |
| AI | DeepSeek API / bge-large-zh-v1.5 / ChromaDB / RAG Pipeline |
| 基础设施 | PostgreSQL 16 / Redis 7 / Nginx / Docker Compose |

## 项目结构

```
.
├── backend/                  # FastAPI 后端
│   ├── app/                  # 应用代码
│   │   ├── ai/              # RAG 管道 (embedder, retriever, generator, evaluator)
│   │   ├── api/v1/          # REST API 路由
│   │   ├── core/            # 数据库、Redis、安全、异常
│   │   ├── models/          # SQLAlchemy ORM 模型
│   │   ├── schemas/         # Pydantic 请求/响应 Schema
│   │   ├── services/        # 业务逻辑层
│   │   ├── ws/              # WebSocket 端点
│   │   └── main.py          # 应用入口
│   ├── alembic/             # 数据库迁移
│   ├── scripts/             # 管理脚本
│   └── requirements.txt
├── frontend/                 # Next.js 前端
│   └── src/
│       ├── app/             # Next.js App Router 页面
│       ├── components/      # UI 组件 (shadcn/ui + 自定义)
│       ├── features/        # 功能模块
│       ├── hooks/           # 自定义 React Hooks
│       ├── lib/             # 工具库 (API client, WebSocket, 常量)
│       ├── stores/          # Zustand 状态管理
│       └── types/           # TypeScript 类型定义
├── nginx/                    # Nginx 反向代理配置
├── scripts/                  # 项目级启动脚本
├── docs/                     # 项目文档 (12 阶段)
├── prototype/                # HTML 原型页面
├── docker-compose.yml        # 生产 - 全容器部署
├── docker-compose.dev.yml    # 开发 - 仅基础设施
├── .env                      # 开发环境变量
└── .env.docker               # Docker 部署环境变量
```

---

## 快速开始

### 前置条件

| 依赖 | 最低版本 | 用途 |
|------|---------|------|
| Docker Desktop | 最新版 | 运行 PostgreSQL、Redis、ChromaDB |
| Python | 3.9+ | 后端运行时 |
| Node.js | 18+ | 前端运行时 |
| DeepSeek API Key | — | AI 对话能力 ([申请地址](https://platform.deepseek.com/)) |

### 第一步：配置环境变量

编辑项目根目录的 `.env` 文件，填入你的 DeepSeek API Key：

```bash
# 打开 .env 文件，找到这一行并替换为真实的 Key
DEEPSEEK_API_KEY=sk-your-deepseek-api-key
```

`.env` 文件中的其他配置项及其说明：

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `DATABASE_URL` | `postgresql+asyncpg://flowdesk:flowdesk_dev@localhost:5432/flowdesk` | PostgreSQL 连接串 |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis 连接串 |
| `CHROMA_HOST` | `localhost` | ChromaDB 地址 |
| `CHROMA_PORT` | `8100` | ChromaDB 端口 (Docker 映射后) |
| `JWT_SECRET_KEY` | `dev-secret-key-...` | JWT 签名密钥 (生产环境务必修改) |
| `JWT_EXPIRE_HOURS` | `24` | Token 过期时间 |
| `DEEPSEEK_API_KEY` | (空) | **必填** - DeepSeek API Key |
| `DEEPSEEK_MODEL` | `deepseek-chat` | 使用的模型 |
| `EMBEDDING_MODEL` | `BAAI/bge-large-zh-v1.5` | Embedding 模型 (首次启动会自动下载约 1.2GB) |
| `CORS_ORIGINS` | `http://localhost:3000,...` | 允许的跨域来源 |

### 第二步：启动基础设施

确保 Docker Desktop 已启动（状态栏图标为绿色），然后执行：

```bash
docker compose -f docker-compose.dev.yml up -d
```

这会启动三个容器：

| 服务 | 端口 | 说明 |
|------|------|------|
| PostgreSQL 16 | 5432 | 关系型数据库 |
| Redis 7 | 6379 | 缓存和会话 |
| ChromaDB | 8100 | 向量数据库 |

验证是否就绪：

```bash
# PostgreSQL
docker compose -f docker-compose.dev.yml exec -T postgres pg_isready -U flowdesk

# Redis
docker compose -f docker-compose.dev.yml exec -T redis redis-cli ping
```

### 第三步：初始化后端

```bash
# 进入后端目录
cd backend

# 创建 Python 虚拟环境
python3 -m venv .venv

# 激活虚拟环境
source .venv/bin/activate

# 安装依赖 (首次约需 2-5 分钟)
pip install -r requirements.txt

# 运行数据库迁移 (创建所有表)
alembic upgrade head

# 创建默认管理员账户
python scripts/init_admin.py
```

执行成功后会看到：
```
管理员创建成功: admin@flowdesk.ai / admin123
```

### 第四步：启动后端

```bash
# 确保在 backend 目录且虚拟环境已激活
cd backend
source .venv/bin/activate

# 启动 FastAPI 开发服务器
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

看到以下输出表示启动成功：
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete.
```

验证后端：
```bash
curl http://localhost:8000/health
# 应返回: {"status":"ok","service":"FlowDesk AI"}
```

> **注意**: 首次启动时，Embedding 模型 (bge-large-zh-v1.5, 约 1.2GB) 会在后台下载。
> 下载期间，登录、Agent 管理等基础功能正常可用，仅 AI 对话功能需等待下载完成。

### 第五步：启动前端

打开一个**新的终端窗口**：

```bash
# 进入前端目录
cd frontend

# 安装依赖 (首次约需 1-2 分钟)
npm install

# 启动 Next.js 开发服务器
npm run dev
```

看到以下输出表示启动成功：
```
▲ Next.js 14.x
- Local: http://localhost:3000
✓ Ready in xxxms
```

### 第六步：访问系统

打开浏览器访问 **http://localhost:3000**

使用默认管理员账户登录：

| 字段 | 值 |
|------|-----|
| 邮箱 | `admin@flowdesk.ai` |
| 密码 | `admin123` |

> 首次登录后请立即修改默认密码。

---

## 一键启动（快捷方式）

如果不想手动执行上述步骤，可以使用一键脚本：

```bash
# 一键初始化（启动基础设施 + 安装依赖 + 建表 + 创建管理员）
bash scripts/dev-start.sh

# 然后分别在两个终端启动：
# 终端 1 - 后端
cd backend && source .venv/bin/activate && uvicorn app.main:app --reload

# 终端 2 - 前端
cd frontend && npm run dev
```

---

## 停止服务

```bash
# 停止前端：在前端终端按 Ctrl+C
# 停止后端：在后端终端按 Ctrl+C

# 停止基础设施容器
bash scripts/dev-stop.sh
# 或手动: docker compose -f docker-compose.dev.yml down

# 如需清除数据重来（删除数据库数据）
docker compose -f docker-compose.dev.yml down -v
```

---

## Docker 全容器部署（生产模式）

适用于不想本地安装 Python/Node.js 的场景：

```bash
# 1. 配置生产环境变量
#    编辑 .env.docker，填入 DEEPSEEK_API_KEY 和安全的 JWT_SECRET_KEY

# 2. 一键构建并启动
bash scripts/docker-start.sh

# 3. 访问 http://localhost (Nginx 反向代理)
```

生产模式架构：
```
浏览器 → Nginx (:80)
              ├─ /api/*  → FastAPI 后端 (:8000)
              ├─ /ws/*   → FastAPI WebSocket
              └─ /*      → Next.js 前端 (:3000)
```

---

## 数据库操作

```bash
cd backend
source .venv/bin/activate

# 应用所有待执行的迁移
alembic upgrade head

# 查看当前迁移版本
alembic current

# 回滚上一个迁移
alembic downgrade -1

# 创建新迁移（修改 models 后执行）
alembic revision --autogenerate -m "描述你的变更"
```

---

## 核心 API 端点

启动后端后可访问 Swagger 文档：**http://localhost:8000/docs**

| 方法 | 路径 | 描述 |
|------|------|------|
| `POST` | `/api/v1/auth/login` | 用户登录，返回 JWT Token |
| `GET` | `/api/v1/auth/me` | 获取当前用户信息 |
| `GET` | `/api/v1/agents` | Agent 列表 |
| `POST` | `/api/v1/agents` | 创建 Agent |
| `PUT` | `/api/v1/agents/{id}` | 更新 Agent |
| `GET` | `/api/v1/knowledge` | 知识库列表 |
| `POST` | `/api/v1/knowledge/{id}/documents` | 上传文档到知识库 |
| `GET` | `/api/v1/conversations` | 对话记录列表 |
| `GET` | `/api/v1/conversations/{id}` | 对话详情含消息 |
| `WS` | `/ws/visitor/{agent_id}` | 访客实时对话 |
| `WS` | `/ws/operator` | 客服坐席工作台 |

完整 API 规范见 `docs/09-architecture/api-contract.md`。

---

## 端口占用一览

| 端口 | 服务 | 来源 |
|------|------|------|
| 3000 | Next.js 前端 | 本地 npm |
| 8000 | FastAPI 后端 | 本地 uvicorn |
| 5432 | PostgreSQL | Docker |
| 6379 | Redis | Docker |
| 8100 | ChromaDB | Docker |

---

## 常见问题

### Q: `docker compose` 命令报错？
确保 Docker Desktop 已安装并正在运行。macOS 可在 https://www.docker.com/products/docker-desktop/ 下载。

### Q: 后端启动报 `DEEPSEEK_API_KEY` 为空？
编辑项目根目录的 `.env` 文件，填入你的 DeepSeek API Key。

### Q: 数据库连接失败 `password authentication failed`？
数据库容器可能残留了旧密码的数据。执行以下命令清除并重建：
```bash
docker compose -f docker-compose.dev.yml down -v
docker compose -f docker-compose.dev.yml up -d
```

### Q: `alembic upgrade head` 报类型错误？
Python 3.9 下需要 `eval_type_backport` 包。已包含在 `requirements.txt` 中，确保执行了 `pip install -r requirements.txt`。

### Q: bcrypt / passlib 报错？
passlib 与 bcrypt 5.x 不兼容。`requirements.txt` 已锁定 `bcrypt>=4.1,<4.2`，重新安装依赖即可：
```bash
pip install -r requirements.txt
```

### Q: Embedding 模型下载太慢？
`BAAI/bge-large-zh-v1.5` 约 1.2GB，从 HuggingFace 下载。国内网络可能较慢，可：
- 设置 HuggingFace 镜像：`export HF_ENDPOINT=https://hf-mirror.com`
- 或手动下载后放入 `~/.cache/huggingface/` 目录

### Q: 端口被占用？
查找并释放端口：
```bash
# 查看占用端口的进程
lsof -i :8000   # 或 :3000, :5432, :6379, :8100
# 终止进程
kill -9 <PID>
```

---

## 项目文档

完整的 12 阶段项目文档位于 `docs/` 目录：

| 阶段 | 目录 | 内容 |
|------|------|------|
| 01 | `docs/01-market-research` | 市场调研 |
| 02 | `docs/02-competitive-analysis` | 竞品功能拆解 |
| 03 | `docs/03-business-model` | 商业模式设计 |
| 04 | `docs/04-business-modeling` | 业务建模 |
| 05 | `docs/05-interaction-design` | 核心交互设计 |
| 06 | `docs/06-prototype` | 产品原型设计 |
| 07 | `docs/07-prd` | PRD 需求文档 |
| 08 | `docs/08-ui-design` | UI 视觉设计 |
| 09 | `docs/09-architecture` | 前后端技术架构 |
| 10 | `docs/10-development` | 代码开发 |
| 11 | `docs/11-testing` | 测试方案 |
| 12 | `docs/12-deployment` | 部署上线 |
