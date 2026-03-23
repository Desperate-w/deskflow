# FlowDesk AI — 后端架构设计

> **技术栈**：Python 3.11 + FastAPI + SQLAlchemy 2.0 + Alembic
> **架构模式**：分层架构（Router → Service → Repository → Model）

---

## 一、项目目录结构

```
flowdesk-api/
├── alembic/                          ← 数据库迁移
│   ├── versions/
│   └── env.py
├── app/
│   ├── main.py                       ← FastAPI应用入口
│   ├── config.py                     ← 环境变量配置（Pydantic Settings）
│   │
│   ├── api/                          ← API路由层
│   │   ├── __init__.py
│   │   ├── deps.py                   ← 依赖注入（get_db, get_current_user）
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── router.py             ← 路由汇总
│   │       ├── auth.py               ← /auth/*
│   │       ├── agents.py             ← /agents/*
│   │       ├── knowledge.py          ← /knowledge/*
│   │       ├── conversations.py      ← /conversations/*
│   │       └── widget.py             ← /widget/*
│   │
│   ├── ws/                           ← WebSocket处理
│   │   ├── __init__.py
│   │   ├── manager.py               ← 连接管理器
│   │   ├── visitor.py                ← 访客WebSocket
│   │   └── operator.py              ← 客服WebSocket
│   │
│   ├── services/                     ← 业务服务层
│   │   ├── __init__.py
│   │   ├── auth.py                   ← AuthService
│   │   ├── agent.py                  ← AgentService
│   │   ├── knowledge.py              ← KBService
│   │   ├── chat.py                   ← ChatService
│   │   └── ai.py                     ← AIService
│   │
│   ├── ai/                           ← AI Pipeline
│   │   ├── __init__.py
│   │   ├── pipeline.py               ← RAG主流程编排
│   │   ├── retriever.py              ← 向量检索
│   │   ├── generator.py              ← LLM调用（流式）
│   │   ├── rewriter.py               ← 查询改写
│   │   ├── evaluator.py              ← 置信度评估
│   │   └── embedder.py               ← Embedding管理
│   │
│   ├── models/                       ← SQLAlchemy ORM模型
│   │   ├── __init__.py
│   │   ├── base.py                   ← Base, 公共字段
│   │   ├── user.py
│   │   ├── agent.py
│   │   ├── knowledge.py              ← KnowledgeBase, Document, Chunk
│   │   ├── conversation.py           ← Conversation, Message
│   │   └── visitor.py
│   │
│   ├── schemas/                      ← Pydantic Schema
│   │   ├── __init__.py
│   │   ├── auth.py                   ← LoginRequest, TokenResponse
│   │   ├── agent.py                  ← AgentCreate, AgentResponse
│   │   ├── knowledge.py              ← KBCreate, DocumentResponse
│   │   ├── conversation.py           ← ConversationResponse, MessageResponse
│   │   └── common.py                 ← PaginationParams, ErrorResponse
│   │
│   ├── core/                         ← 核心工具
│   │   ├── __init__.py
│   │   ├── database.py               ← 异步数据库引擎/会话
│   │   ├── redis.py                  ← Redis客户端
│   │   ├── security.py               ← JWT/密码工具
│   │   ├── exceptions.py             ← 自定义异常
│   │   └── logging.py                ← 结构化日志配置
│   │
│   └── middleware/                    ← 中间件
│       ├── __init__.py
│       ├── auth.py                   ← JWT验证中间件
│       ├── cors.py                   ← CORS配置
│       ├── logging.py                ← 请求日志中间件
│       └── error_handler.py          ← 全局异常处理
│
├── tests/
│   ├── conftest.py
│   ├── test_auth.py
│   ├── test_agents.py
│   └── test_knowledge.py
│
├── uploads/                          ← 上传文件存储
├── alembic.ini
├── requirements.txt
├── Dockerfile
├── .env.example
└── pyproject.toml
```

---

## 二、分层架构

```
请求 → Router → Service → Repository/ORM → Database
         ↓         ↓
     Schema     AI Pipeline
    (校验)     (LangChain)
```

| 层级 | 职责 | 规则 |
|------|------|------|
| **Router (API)** | 接收请求、参数校验、调用Service、返回响应 | 不含业务逻辑；使用Pydantic Schema校验 |
| **Service** | 业务逻辑编排、事务管理 | 不直接操作HTTP对象；可调用其他Service |
| **Model (ORM)** | 数据库表映射、关系定义 | 仅数据结构，不含业务逻辑 |
| **Schema** | 请求/响应数据定义、校验规则 | 与Model分离，只暴露必要字段 |
| **AI Pipeline** | RAG流程编排 | 由AIService调用，与HTTP层解耦 |

---

## 三、FastAPI应用初始化

```python
# app/main.py
from fastapi import FastAPI
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 启动：初始化数据库连接池、Redis、ChromaDB、Embedding模型
    await init_database()
    await init_redis()
    init_chroma()
    init_embedding_model()
    yield
    # 关闭：清理连接
    await close_database()
    await close_redis()

app = FastAPI(
    title="FlowDesk AI API",
    version="1.0.0",
    lifespan=lifespan,
)

# 中间件注册顺序（后注册先执行）
app.add_middleware(CORSMiddleware, ...)
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(ErrorHandlerMiddleware)

# 路由注册
app.include_router(v1_router, prefix="/api/v1")

# WebSocket注册
app.add_websocket_route("/ws/visitor/{agent_id}", visitor_ws)
app.add_websocket_route("/ws/operator", operator_ws)

# 健康检查
@app.get("/health")
async def health(): ...
```

---

## 四、依赖注入

```python
# app/api/deps.py
from fastapi import Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session() as session:
        yield session

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    payload = decode_jwt(token)
    user = await db.get(User, payload["sub"])
    if not user:
        raise HTTPException(status_code=401)
    return user

async def require_admin(
    user: User = Depends(get_current_user),
) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403)
    return user
```

---

## 五、中间件链路

```
请求进入
  ↓
[1] CORSMiddleware         ← 跨域处理
  ↓
[2] RequestLoggingMiddleware ← 记录请求ID/方法/路径/耗时
  ↓
[3] ErrorHandlerMiddleware  ← 捕获全局异常，统一错误格式
  ↓
[4] Router Handler          ← 路由匹配
  ↓
[5] Depends(get_current_user) ← JWT验证（路由级依赖）
  ↓
[6] Service Layer           ← 业务逻辑
  ↓
响应返回
```

---

## 六、异步任务处理

MVP使用FastAPI `BackgroundTasks`处理异步任务：

```python
# app/api/v1/knowledge.py
@router.post("/{kb_id}/documents", status_code=202)
async def upload_document(
    kb_id: str,
    file: UploadFile,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_admin),
):
    document = await kb_service.save_upload(db, kb_id, file)
    background_tasks.add_task(
        kb_service.process_document, document.id
    )
    return {"id": document.id, "status": "uploading"}
```

后续可替换为Celery + Redis队列。

---

## 七、错误处理

```python
# app/core/exceptions.py
class AppException(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400):
        self.code = code
        self.message = message
        self.status_code = status_code

class NotFoundError(AppException):
    def __init__(self, resource: str):
        super().__init__("NOT_FOUND", f"{resource}不存在", 404)

class AuthError(AppException):
    def __init__(self):
        super().__init__("UNAUTHORIZED", "认证失败", 401)

# app/middleware/error_handler.py
@app.exception_handler(AppException)
async def app_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message}},
    )
```

---

## 八、数据库会话管理

```python
# app/core/database.py
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

engine = create_async_engine(
    settings.DATABASE_URL,
    pool_size=10,
    max_overflow=20,
    pool_recycle=3600,
)

async_session = sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)
```

关键策略：
- 每个请求一个Session（通过`get_db`依赖注入）
- Service层管理事务（`async with session.begin()`）
- 连接池10+20，满足50 QPS需求
