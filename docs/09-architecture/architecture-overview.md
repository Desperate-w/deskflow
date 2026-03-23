# FlowDesk AI — 整体架构设计

> **版本**：v1.0-MVP
> **技术栈**：Next.js + FastAPI + LangChain + PostgreSQL + ChromaDB + Redis

---

## 一、架构全景图

```mermaid
graph TB
    subgraph 客户端
        Widget["Chat Widget<br/>(嵌入第三方网站)"]
        Dashboard["管理后台<br/>(Next.js)"]
        Workspace["客服工作台<br/>(Next.js)"]
    end

    subgraph 前端层["前端层 - Next.js 14"]
        Pages["Pages/App Router"]
        State["状态管理<br/>Zustand + React Query"]
        WS_Client["WebSocket Client"]
    end

    subgraph 网关层["API 网关层"]
        Nginx["Nginx<br/>反向代理 / 静态资源"]
    end

    subgraph 后端层["后端层 - FastAPI"]
        API["REST API<br/>/api/v1/*"]
        WS_Server["WebSocket Server<br/>/ws/*"]
        Middleware["中间件<br/>Auth / CORS / Logging"]
    end

    subgraph 服务层["业务服务层"]
        AuthService["AuthService<br/>认证授权"]
        AgentService["AgentService<br/>Agent管理"]
        KBService["KBService<br/>知识库管理"]
        ChatService["ChatService<br/>对话管理"]
        AIService["AIService<br/>AI引擎"]
    end

    subgraph AI引擎["AI Pipeline - LangChain"]
        QueryRewrite["查询改写"]
        Retriever["向量检索<br/>ChromaDB"]
        Generator["回答生成<br/>DeepSeek API"]
        Evaluator["置信度评估"]
    end

    subgraph 数据层["数据存储层"]
        PG["PostgreSQL<br/>业务数据"]
        Redis_DB["Redis<br/>会话缓存"]
        Chroma["ChromaDB<br/>向量数据"]
        FileStore["文件存储<br/>本地磁盘"]
    end

    Widget --> Nginx
    Dashboard --> Nginx
    Workspace --> Nginx
    Nginx --> Pages
    Nginx --> API
    Nginx --> WS_Server
    Pages --> State
    State --> API
    WS_Client --> WS_Server
    API --> Middleware
    WS_Server --> Middleware
    Middleware --> AuthService
    Middleware --> AgentService
    Middleware --> KBService
    Middleware --> ChatService
    Middleware --> AIService
    AIService --> QueryRewrite
    QueryRewrite --> Retriever
    Retriever --> Generator
    Generator --> Evaluator
    AuthService --> PG
    AgentService --> PG
    KBService --> PG
    KBService --> Chroma
    KBService --> FileStore
    ChatService --> PG
    ChatService --> Redis_DB
    Retriever --> Chroma
    Generator --> DeepSeek["DeepSeek API<br/>(外部)"]
```

---

## 二、架构分层

| 层级 | 职责 | 技术选型 |
|------|------|---------|
| **客户端层** | 用户界面展示与交互 | Next.js 14 (App Router) + TypeScript |
| **网关层** | 反向代理、SSL终止、静态资源 | Nginx |
| **API层** | HTTP REST + WebSocket接入 | FastAPI |
| **中间件层** | 认证、CORS、日志、限速 | FastAPI Middleware |
| **服务层** | 核心业务逻辑 | Python Services |
| **AI引擎层** | RAG Pipeline编排 | LangChain |
| **数据层** | 持久化存储 | PostgreSQL + ChromaDB + Redis |

---

## 三、核心数据流

### 3.1 访客提问 → AI回答

```mermaid
sequenceDiagram
    participant V as 访客Widget
    participant WS as WebSocket Server
    participant CS as ChatService
    participant AI as AIService
    participant CB as ChromaDB
    participant LLM as DeepSeek API
    participant PG as PostgreSQL

    V->>WS: 发送消息(WebSocket)
    WS->>CS: 分发消息
    CS->>PG: 保存访客消息
    CS->>AI: 调用AI Pipeline
    AI->>AI: 查询改写(多轮上下文)
    AI->>CB: 向量检索(Top-5)
    CB-->>AI: 返回相关切片
    AI->>LLM: 构建Prompt + 流式调用
    loop 流式输出
        LLM-->>AI: Token片段
        AI-->>WS: 推送Token
        WS-->>V: 实时显示
    end
    AI->>AI: 评估置信度
    AI-->>CS: 返回完整结果(回答+引用+置信度)
    CS->>PG: 保存AI消息+引用
    alt 置信度 < 阈值
        CS->>CS: 触发转人工
        CS->>WS: 推送状态变更(pending_human)
        WS->>V: 显示"正在转接人工"
    end
```

### 3.2 文档上传 → 向量化

```mermaid
sequenceDiagram
    participant Admin as 管理员
    participant API as REST API
    participant KB as KBService
    participant FS as 文件存储
    participant PG as PostgreSQL
    participant CB as ChromaDB

    Admin->>API: POST /knowledge/{id}/documents (文件)
    API->>KB: 处理上传
    KB->>FS: 保存原文件
    KB->>PG: 创建document记录(status=uploading)
    KB-->>Admin: 返回202 Accepted
    Note over KB: 后台异步任务
    KB->>KB: 提取文本(PDF/TXT/MD)
    KB->>PG: 更新status=processing
    KB->>KB: RecursiveCharacterTextSplitter分段
    KB->>PG: 批量创建chunk记录
    KB->>KB: bge-large-zh Embedding
    KB->>CB: 批量写入向量
    KB->>PG: 更新status=ready, chunk_count
```

### 3.3 人工接管 → AI辅助

```mermaid
sequenceDiagram
    participant Op as 客服
    participant WS_Op as WS(客服)
    participant CS as ChatService
    participant WS_V as WS(访客)
    participant AI as AIService
    participant V as 访客

    Op->>WS_Op: 点击"接管"
    WS_Op->>CS: 接管对话
    CS->>CS: 状态→human_processing
    CS->>WS_V: 推送"人工已接入"
    WS_V->>V: 显示系统消息

    V->>WS_V: 发送新消息
    WS_V->>CS: 分发消息
    CS->>WS_Op: 推送访客消息给客服
    par AI建议(异步)
        CS->>AI: 生成建议回复
        AI-->>CS: 建议+引用
        CS->>WS_Op: 推送AI建议到辅助面板
    end
    Op->>WS_Op: 采纳/编辑后发送
    WS_Op->>CS: 客服消息
    CS->>WS_V: 推送给访客
```

---

## 四、服务模块划分

| 服务 | 文件 | 职责 |
|------|------|------|
| **AuthService** | `services/auth.py` | JWT签发/验证、密码哈希、角色校验 |
| **AgentService** | `services/agent.py` | Agent CRUD、配置管理、Widget代码生成 |
| **KBService** | `services/knowledge.py` | 知识库CRUD、文档上传、分段/向量化异步任务 |
| **ChatService** | `services/chat.py` | 会话管理、消息收发、状态机流转、转人工逻辑 |
| **AIService** | `services/ai.py` | RAG Pipeline编排、流式生成、置信度评估、建议生成 |

---

## 五、跨切面关注点

| 关注点 | 方案 |
|--------|------|
| **认证** | JWT Token，中间件全局校验，Widget接口白名单 |
| **日志** | 结构化JSON日志，请求ID贯穿全链路 |
| **错误处理** | 全局异常处理器，统一`{error:{code,message}}`格式 |
| **限速** | 基于Redis的Token Bucket，API 50 QPS / WebSocket 100连接 |
| **CORS** | 白名单域名，Widget接口允许`*`(P1收紧) |
| **健康检查** | `/health`端点检测PG/Redis/ChromaDB连通性 |

---

## 六、关键设计决策

| 决策 | 选择 | 理由 |
|------|------|------|
| 前后端分离 vs SSR | 前后端分离（Next.js CSR为主） | Widget需独立部署；管理后台SPA体验更好 |
| 同步 vs 异步文档处理 | 异步（后台任务） | 大文件处理耗时，不阻塞API响应 |
| WebSocket vs SSE | WebSocket | 双向通信需求（客服发消息）；SSE仅单向 |
| 单体 vs 微服务 | 单体（模块化） | MVP阶段简化部署，服务层按模块组织便于后续拆分 |
| ORM vs 原始SQL | SQLAlchemy ORM | 防SQL注入、类型安全、迁移管理 |
| 任务队列选型 | asyncio后台任务（MVP） | 轻量；后续可切换为Celery+Redis |
