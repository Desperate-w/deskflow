# FlowDesk AI — 本地快速启动指南

> 面试展示用，假设环境已初始化过一次。3 条命令，60 秒启动。

---

## 一、首次准备（只需做一次）

```bash
# 1. 填入你的 DeepSeek API Key
#    编辑项目根目录 .env 文件，修改 DEEPSEEK_API_KEY

# 2. 一键初始化（启动数据库 + 安装依赖 + 建表 + 创建管理员）
bash scripts/dev-start.sh

# 3. 创建演示用 Agent（会输出访客对话地址）
cd backend && source .venv/bin/activate && python scripts/seed_demo.py
```

---

## 二、日常启动（面试前执行）

打开终端，依次执行以下 3 条命令：

### 命令 1：启动数据库（在项目根目录）

```bash
cd ~/Desktop/mystudy && docker compose -f docker-compose.dev.yml up -d
```

### 命令 2：启动后端（新开终端标签页 ⌘T）

```bash
cd ~/Desktop/mystudy/backend && source .venv/bin/activate && uvicorn app.main:app --reload
```

### 命令 3：启动前端（再开终端标签页 ⌘T）

```bash
cd ~/Desktop/mystudy/frontend && npm run dev
```

---

## 三、打开浏览器

### 管理后台

访问 **http://localhost:3000**

| 账号 | 密码 |
|------|------|
| admin@flowdesk.ai | admin123 |

### 访客对话（演示 AI 聊天）

访问 **http://localhost:3000/chat/{agent_id}**

> 首次初始化时 `seed_demo.py` 会输出完整地址，例如：
> `http://localhost:3000/chat/d862a7f6-fec9-49b2-b5df-9a785d760979`
>
> 也可以登录管理后台 → Agent 管理，查看 Agent ID。

打开对话页面后直接输入消息，AI 会通过 WebSocket 流式回复。

---

## 四、展示结束后关闭

```bash
# 在后端和前端终端分别按 Ctrl+C
# 然后关闭数据库
cd ~/Desktop/mystudy && docker compose -f docker-compose.dev.yml down
```

---

## 五、演示路线建议

| 步骤 | 操作 | 要点 |
|------|------|------|
| 1 | 打开管理后台登录页 | JWT 认证、表单校验 |
| 2 | 进入仪表盘 | 数据统计卡片、响应式布局 |
| 3 | 进入 Agent 管理 | CRUD 操作、状态管理 |
| 4 | 新建/编辑 Agent | System Prompt、温度、转人工阈值配置 |
| 5 | 进入知识库 | RAG 知识库管理、文档上传 |
| 6 | 打开访客对话页 | **核心亮点** — 用户发消息，AI 实时流式回复 |
| 7 | 回到管理后台对话记录 | 查看完整对话历史、消息引用来源 |
| 8 | 进入工作台 | 三栏布局、人工坐席接管能力 |

---

## 六、面试讲解要点速查

```
技术架构：
  前端  → Next.js 14 + TypeScript + TailwindCSS + shadcn/ui + Zustand
  后端  → FastAPI + SQLAlchemy 2.0 + Pydantic v2
  AI    → DeepSeek API + RAG Pipeline + ChromaDB 向量检索
  实时  → WebSocket 双向通信（流式 token 输出）
  数据库 → PostgreSQL + Redis

核心亮点：
  1. RAG 管道：查询改写 → 向量检索 → 上下文组装 → 流式生成 → 置信度评估
  2. 人机协作：AI 置信度低于阈值自动转人工，人工坐席可获得 AI 建议回复
  3. 知识库：文档上传 → 文本提取 → 分块 → Embedding → 向量存储，全异步处理
  4. WebSocket：访客端和坐席端实时通信，支持流式 token 推送、状态变更通知
  5. 前端架构：App Router + 中间件鉴权 + React Query 缓存 + Zustand 状态管理

项目规模：
  后端  52 个源文件  |  前端  71 个源文件
  完整文档  12 个阶段  |  HTML 原型  10 个页面
```

---

## 七、如果忘了 Agent ID

```bash
cd ~/Desktop/mystudy/backend && source .venv/bin/activate && python scripts/seed_demo.py
```

会输出已有的 Agent ID 和对话地址。
