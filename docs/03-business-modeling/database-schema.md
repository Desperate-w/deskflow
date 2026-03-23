# 数据库表结构设计

> 最后更新：2026-03-19
>
> 数据库：PostgreSQL 15+
> ORM：SQLAlchemy 2.0
> 迁移工具：Alembic

---

## 一、通用约定

- 所有表使用 `uuid` 作为主键（PostgreSQL uuid类型）
- 所有表包含 `created_at` 时间戳，有状态变更的表包含 `updated_at`
- 时间戳统一使用 UTC 带时区（`TIMESTAMP WITH TIME ZONE`）
- 字符串字段使用 `VARCHAR(n)` 或 `TEXT`，按实际需求选择
- 布尔字段默认值明确标注
- 外键一律设置 `ON DELETE` 行为
- 索引命名规范：`idx_{表名}_{字段名}`

---

## 二、表结构定义

### 2.1 users — 系统用户表

存储管理员和客服人员。

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 主键 |
| email | VARCHAR(255) | UNIQUE, NOT NULL | 登录邮箱 |
| password_hash | VARCHAR(255) | NOT NULL | bcrypt加密后的密码 |
| name | VARCHAR(100) | NOT NULL | 显示名称 |
| role | VARCHAR(20) | NOT NULL, DEFAULT 'operator' | 角色：admin / operator |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE | 是否启用 |
| last_login_at | TIMESTAMPTZ | NULLABLE | 最后登录时间 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引**：
- `idx_users_email` — UNIQUE on email
- `idx_users_role` — on role

---

### 2.2 agents — AI Agent配置表

存储AI客服实例的配置信息。

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | UUID | PK | 主键 |
| created_by | UUID | FK → users.id ON DELETE CASCADE | 创建者 |
| name | VARCHAR(100) | NOT NULL | Agent名称 |
| system_prompt | TEXT | NOT NULL | System Prompt模板 |
| model_provider | VARCHAR(50) | NOT NULL, DEFAULT 'deepseek' | 模型提供商 |
| model_name | VARCHAR(100) | NOT NULL, DEFAULT 'deepseek-chat' | 模型标识 |
| temperature | DECIMAL(3,2) | NOT NULL, DEFAULT 0.7 | 温度参数(0-2) |
| handoff_threshold | DECIMAL(3,2) | NOT NULL, DEFAULT 0.5 | 转人工置信度阈值(0-1) |
| welcome_message | TEXT | NULLABLE | 欢迎语 |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE | 是否启用 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引**：
- `idx_agents_created_by` — on created_by
- `idx_agents_is_active` — on is_active

---

### 2.3 knowledge_bases — 知识库表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | UUID | PK | 主键 |
| agent_id | UUID | FK → agents.id ON DELETE CASCADE | 所属Agent |
| name | VARCHAR(200) | NOT NULL | 知识库名称 |
| description | TEXT | NULLABLE | 描述 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引**：
- `idx_knowledge_bases_agent_id` — on agent_id

---

### 2.4 documents — 文档表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | UUID | PK | 主键 |
| knowledge_base_id | UUID | FK → knowledge_bases.id ON DELETE CASCADE | 所属知识库 |
| filename | VARCHAR(500) | NOT NULL | 原始文件名 |
| file_type | VARCHAR(20) | NOT NULL | 文件类型：pdf / txt / md |
| file_size | INTEGER | NOT NULL | 文件大小（字节） |
| file_path | VARCHAR(1000) | NOT NULL | 存储路径 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'uploading' | 状态：uploading / processing / ready / failed |
| chunk_count | INTEGER | NOT NULL, DEFAULT 0 | 切片数量 |
| error_message | TEXT | NULLABLE | 处理失败时的错误信息 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 创建时间 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引**：
- `idx_documents_knowledge_base_id` — on knowledge_base_id
- `idx_documents_status` — on status

---

### 2.5 chunks — 文档切片表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | UUID | PK | 主键 |
| document_id | UUID | FK → documents.id ON DELETE CASCADE | 所属文档 |
| chunk_index | INTEGER | NOT NULL | 切片序号（从0开始） |
| content | TEXT | NOT NULL | 切片文本内容 |
| vector_id | VARCHAR(200) | NOT NULL | 向量数据库中的ID |
| char_count | INTEGER | NOT NULL | 字符数 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引**：
- `idx_chunks_document_id` — on document_id
- `idx_chunks_vector_id` — UNIQUE on vector_id

---

### 2.6 visitors — 访客表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | UUID | PK | 主键 |
| session_id | VARCHAR(200) | UNIQUE, NOT NULL | 客户端生成的会话标识 |
| name | VARCHAR(100) | NULLABLE | 访客昵称（可选） |
| source_url | VARCHAR(2000) | NULLABLE | 来源页面URL |
| user_agent | VARCHAR(500) | NULLABLE | 浏览器User-Agent |
| metadata | JSONB | NULLABLE | 扩展元数据 |
| first_seen_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 首次访问时间 |
| last_seen_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 最后活跃时间 |

**索引**：
- `idx_visitors_session_id` — UNIQUE on session_id

---

### 2.7 conversations — 对话会话表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | UUID | PK | 主键 |
| agent_id | UUID | FK → agents.id ON DELETE CASCADE | 处理该对话的Agent |
| visitor_id | UUID | FK → visitors.id ON DELETE CASCADE | 发起对话的访客 |
| assigned_operator_id | UUID | FK → users.id ON DELETE SET NULL, NULLABLE | 被分配的客服 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'ai_processing' | 状态：ai_processing / pending_human / human_processing / closed |
| started_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 开始时间 |
| closed_at | TIMESTAMPTZ | NULLABLE | 关闭时间 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 更新时间 |

**索引**：
- `idx_conversations_agent_id` — on agent_id
- `idx_conversations_visitor_id` — on visitor_id
- `idx_conversations_assigned_operator_id` — on assigned_operator_id
- `idx_conversations_status` — on status
- `idx_conversations_started_at` — on started_at DESC

---

### 2.8 messages — 消息表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | UUID | PK | 主键 |
| conversation_id | UUID | FK → conversations.id ON DELETE CASCADE | 所属对话 |
| sender_type | VARCHAR(20) | NOT NULL | 发送方：visitor / ai / operator |
| sender_id | UUID | NULLABLE | 发送者ID（visitor.id或user.id，AI为null） |
| content | TEXT | NOT NULL | 消息内容 |
| citations | JSONB | NULLABLE | RAG引用来源 |
| is_suggestion | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否为AI建议（仅客服可见） |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 创建时间 |

**索引**：
- `idx_messages_conversation_id` — on conversation_id
- `idx_messages_created_at` — on (conversation_id, created_at)
- `idx_messages_sender_type` — on sender_type

**citations字段JSONB结构示例**：

```json
[
  {
    "chunk_id": "uuid-of-chunk",
    "document_name": "产品使用手册.pdf",
    "content_preview": "如需重置密码，请前往设置页面...",
    "relevance_score": 0.92
  }
]
```

---

## 三、表关系汇总

```
users
 ├── 1:N → agents (created_by)
 └── 1:N → conversations (assigned_operator_id)

agents
 ├── 1:N → knowledge_bases (agent_id)
 └── 1:N → conversations (agent_id)

knowledge_bases
 └── 1:N → documents (knowledge_base_id)

documents
 └── 1:N → chunks (document_id)

visitors
 └── 1:N → conversations (visitor_id)

conversations
 └── 1:N → messages (conversation_id)
```

---

## 四、向量数据库（ChromaDB）

向量数据不存在PostgreSQL中，存储在ChromaDB中：

| Collection | 说明 |
|-----------|------|
| `kb_{knowledge_base_id}` | 每个知识库一个Collection |

**每条向量记录**：

| 字段 | 说明 |
|------|------|
| id | 对应chunks表的vector_id |
| embedding | 向量值（bge-large-zh生成，1024维） |
| metadata.chunk_id | 对应chunks表的id |
| metadata.document_id | 对应documents表的id |
| document | 原始文本内容（冗余存储，方便检索时直接返回） |
