# FlowDesk AI — 数据库详细设计

> **版本**：v1.0
> **关联文档**：[架构概览](./architecture-overview.md) | [后端架构](./backend-architecture.md)

---

## 一、数据库选型说明

FlowDesk AI 采用多存储引擎架构，根据数据特性选择最合适的存储方案：

| 存储引擎 | 版本 | 用途 | 选型理由 |
|----------|------|------|----------|
| **PostgreSQL** | 16 | 业务数据（用户、Agent、知识库、文档、对话、消息等） | 成熟稳定、支持 JSONB、事务 ACID、丰富索引类型 |
| **ChromaDB** | 最新 | 向量存储（文档分块 Embedding） | 轻量、易集成、支持元数据过滤、适合 RAG 场景 |
| **Redis** | 7.x | 缓存与会话 | 高性能、支持 TTL、适合会话状态、限流等 |

### 数据流向

```
文档上传 → PostgreSQL(documents/chunks 元数据) → ChromaDB(向量)
对话消息 → PostgreSQL(messages) → Redis(实时会话缓存)
```

---

## 二、PostgreSQL 表结构（CREATE TABLE）

### 2.1 扩展与公共类型

```sql
-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 可选：自定义枚举（此处使用 varchar 以保持灵活性）
```

### 2.2 users 表

```sql
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    name            VARCHAR(100) NOT NULL,
    role            VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'operator')),
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE users IS '系统用户（管理员、客服）';
COMMENT ON COLUMN users.role IS 'admin: 管理员, operator: 客服';
```

### 2.3 agents 表

```sql
CREATE TABLE agents (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name                VARCHAR(100) NOT NULL,
    welcome_message     TEXT,
    system_prompt       TEXT,
    model_provider      VARCHAR(50) NOT NULL DEFAULT 'deepseek',
    temperature         FLOAT NOT NULL DEFAULT 0.7 CHECK (temperature >= 0 AND temperature <= 2),
    handoff_threshold   FLOAT NOT NULL DEFAULT 0.5 CHECK (handoff_threshold >= 0 AND handoff_threshold <= 1),
    status              VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE agents IS 'AI 客服 Agent 配置';
COMMENT ON COLUMN agents.handoff_threshold IS '置信度低于此值时转人工';
```

### 2.4 knowledge_bases 表

```sql
CREATE TABLE knowledge_bases (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    agent_id    UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE knowledge_bases IS '知识库，归属于某个 Agent';
```

### 2.5 documents 表

```sql
CREATE TABLE documents (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    knowledge_base_id UUID NOT NULL REFERENCES knowledge_bases(id) ON DELETE CASCADE,
    filename        VARCHAR(255) NOT NULL,
    file_type       VARCHAR(50) NOT NULL,
    file_size       INTEGER NOT NULL DEFAULT 0,
    file_path       VARCHAR(512) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'uploading' CHECK (status IN ('uploading', 'processing', 'ready', 'failed')),
    chunk_count     INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE documents IS '知识库文档';
COMMENT ON COLUMN documents.status IS 'uploading→processing→ready/failed';
```

### 2.6 chunks 表

```sql
CREATE TABLE chunks (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    content     TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    vector_id   VARCHAR(100),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE chunks IS '文档分块，vector_id 对应 ChromaDB 中的 id';
```

### 2.7 visitors 表

```sql
CREATE TABLE visitors (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id  VARCHAR(100) NOT NULL UNIQUE,
    agent_id    UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    source_url  VARCHAR(512),
    metadata    JSONB NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE visitors IS '访客会话';
COMMENT ON COLUMN visitors.metadata IS '扩展信息：UA、IP、自定义字段等';
```

### 2.8 conversations 表

```sql
CREATE TABLE conversations (
    id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    visitor_id           UUID NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
    agent_id             UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    assigned_operator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status               VARCHAR(30) NOT NULL DEFAULT 'ai_processing' CHECK (status IN ('ai_processing', 'pending_human', 'human_processing', 'closed')),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at            TIMESTAMPTZ
);

COMMENT ON TABLE conversations IS '对话会话';
COMMENT ON COLUMN conversations.status IS 'ai_processing: AI处理中, pending_human: 等待人工, human_processing: 人工处理中, closed: 已关闭';
```

### 2.9 messages 表

```sql
CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_type     VARCHAR(20) NOT NULL CHECK (sender_type IN ('visitor', 'ai', 'operator', 'system')),
    content         TEXT NOT NULL,
    citations       JSONB,
    confidence      FLOAT,
    is_suggestion   BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE messages IS '对话消息';
COMMENT ON COLUMN messages.sender_type IS 'visitor: 访客, ai: AI, operator: 客服, system: 系统';
COMMENT ON COLUMN messages.is_suggestion IS 'true 表示 AI 建议（客服端展示）';
```

---

## 三、索引设计

### 3.1 索引汇总表

| 索引名称 | 表名 | 列 | 类型 | 用途 |
|----------|------|-----|------|------|
| `idx_users_email` | users | email | UNIQUE | 登录、唯一约束 |
| `idx_users_role` | users | role | btree | 按角色筛选 |
| `idx_users_is_active` | users | is_active | btree | 过滤已禁用用户 |
| `idx_agents_status` | agents | status | btree | 按状态筛选活跃 Agent |
| `idx_knowledge_bases_agent_id` | knowledge_bases | agent_id | btree | 按 Agent 查知识库 |
| `idx_documents_kb_id` | documents | knowledge_base_id | btree | 按知识库查文档 |
| `idx_documents_status` | documents | status | btree | 按状态筛选（ready/processing） |
| `idx_documents_kb_status` | documents | knowledge_base_id, status | btree | 组合查询 |
| `idx_chunks_document_id` | chunks | document_id | btree | 按文档查分块 |
| `idx_chunks_vector_id` | chunks | vector_id | btree | 向量 ID 反查 |
| `idx_visitors_session_id` | visitors | session_id | UNIQUE | 会话唯一、快速查找 |
| `idx_visitors_agent_id` | visitors | agent_id | btree | 按 Agent 查访客 |
| `idx_conversations_visitor_id` | conversations | visitor_id | btree | 按访客查对话 |
| `idx_conversations_agent_id` | conversations | agent_id | btree | 按 Agent 查对话 |
| `idx_conversations_status` | conversations | status | btree | 按状态筛选 |
| `idx_conversations_status_agent_created` | conversations | status, agent_id, created_at | btree | 工作台列表主查询 |
| `idx_conversations_operator_id` | conversations | assigned_operator_id | btree | 按客服查对话 |
| `idx_messages_conversation_id` | messages | conversation_id | btree | 按对话查消息 |
| `idx_messages_conversation_created` | messages | conversation_id, created_at | btree | 消息列表排序 |

### 3.2 创建索引 SQL

```sql
-- users
CREATE UNIQUE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);

-- agents
CREATE INDEX idx_agents_status ON agents(status);

-- knowledge_bases
CREATE INDEX idx_knowledge_bases_agent_id ON knowledge_bases(agent_id);

-- documents
CREATE INDEX idx_documents_kb_id ON documents(knowledge_base_id);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_kb_status ON documents(knowledge_base_id, status);

-- chunks
CREATE INDEX idx_chunks_document_id ON chunks(document_id);
CREATE INDEX idx_chunks_vector_id ON chunks(vector_id) WHERE vector_id IS NOT NULL;

-- visitors
CREATE UNIQUE INDEX idx_visitors_session_id ON visitors(session_id);
CREATE INDEX idx_visitors_agent_id ON visitors(agent_id);

-- conversations
CREATE INDEX idx_conversations_visitor_id ON conversations(visitor_id);
CREATE INDEX idx_conversations_agent_id ON conversations(agent_id);
CREATE INDEX idx_conversations_status ON conversations(status);
CREATE INDEX idx_conversations_status_agent_created ON conversations(status, agent_id, created_at DESC);
CREATE INDEX idx_conversations_operator_id ON conversations(assigned_operator_id) WHERE assigned_operator_id IS NOT NULL;

-- messages
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_conversation_created ON messages(conversation_id, created_at ASC);
```

---

## 四、ChromaDB 集合设计

### 4.1 集合配置

| 配置项 | 值 | 说明 |
|--------|-----|------|
| 集合名称 | `chunks` | 与业务表 chunks 对应 |
| Embedding 维度 | 1536（或模型实际维度） | 与 Embedding 模型一致 |
| 距离函数 | cosine | 余弦相似度 |

### 4.2 元数据字段（Metadata）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `kb_id` | string | 知识库 ID（UUID） |
| `document_id` | string | 文档 ID（UUID） |
| `document_name` | string | 文档文件名，便于展示 |
| `chunk_index` | int | 分块序号 |

### 4.3 使用示例（Python）

```python
# 添加向量
collection.add(
    ids=[chunk.vector_id],
    embeddings=[embedding],
    metadatas=[{
        "kb_id": str(kb_id),
        "document_id": str(doc_id),
        "document_name": filename,
        "chunk_index": chunk_index
    }],
    documents=[content]
)

# 检索（带元数据过滤）
results = collection.query(
    query_embeddings=[query_embedding],
    n_results=5,
    where={"kb_id": str(kb_id)}  # 限定知识库
)
```

---

## 五、Alembic 迁移策略

### 5.1 命名规范

```
YYYYMMDD_HHMMSS_description.py
```

示例：
- `20250319_100000_initial_schema.py` — 初始建表
- `20250320_143000_add_visitor_source_url.py` — 新增字段

### 5.2 迁移流程

1. **初始迁移**：创建所有 8 张表及索引
2. **后续迁移**：仅包含 schema 变更（新增表/列/索引、修改约束等）
3. **回滚**：每个 `upgrade()` 需有对应的 `downgrade()`

### 5.3 初始迁移示例结构

```python
# alembic/versions/20250319_100000_initial_schema.py
def upgrade():
    op.create_table('users', ...)
    op.create_table('agents', ...)
    # ... 其余表
    op.create_index(...)

def downgrade():
    op.drop_index(...)
    op.drop_table('messages')
    op.drop_table('conversations')
    # ... 逆序删除
```

### 5.4 最佳实践

- 单次迁移只做一类变更，便于回滚
- 大表加索引使用 `CREATE INDEX CONCURRENTLY`（需在 `op.execute()` 中执行）
- 生产环境执行前先在测试环境验证

---

## 六、ER 关系概览

```
users ──┬──< conversations (assigned_operator_id)
        │
agents ─┼──< knowledge_bases
        ├──< visitors
        └──< conversations
              │
knowledge_bases ──< documents ──< chunks
                              (ChromaDB 向量)
visitors ──< conversations ──< messages
```

---

## 七、Redis 使用场景（补充）

| Key 模式 | 用途 | TTL |
|----------|------|-----|
| `session:{session_id}` | 访客会话状态 | 24h |
| `ws:visitor:{visitor_id}` | 访客 WebSocket 连接映射 | 会话期 |
| `ws:operator:{user_id}` | 客服 WebSocket 连接映射 | 会话期 |
| `ratelimit:{ip}` | API 限流 | 1min |
| `cache:agent:{id}` | Agent 配置缓存 | 5min |
