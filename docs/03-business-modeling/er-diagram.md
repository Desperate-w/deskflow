# 实体关系图（ER Diagram）

> 最后更新：2026-03-19

---

## 一、ER图

```mermaid
erDiagram
    User ||--o{ Agent : creates
    User {
        uuid id PK
        string email UK
        string password_hash
        string name
        enum role "admin | operator"
        timestamp created_at
        timestamp updated_at
    }

    Agent ||--o{ Conversation : handles
    Agent ||--o{ KnowledgeBase : uses
    Agent {
        uuid id PK
        uuid created_by FK
        string name
        text system_prompt
        string model_provider
        string model_name
        float temperature
        float handoff_threshold
        string welcome_message
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    KnowledgeBase ||--o{ Document : contains
    KnowledgeBase {
        uuid id PK
        uuid agent_id FK
        string name
        text description
        timestamp created_at
    }

    Document ||--o{ Chunk : "split into"
    Document {
        uuid id PK
        uuid knowledge_base_id FK
        string filename
        string file_type
        integer file_size
        string file_path
        enum status "uploading | processing | ready | failed"
        integer chunk_count
        timestamp created_at
        timestamp updated_at
    }

    Chunk {
        uuid id PK
        uuid document_id FK
        integer chunk_index
        text content
        string vector_id
        integer char_count
        timestamp created_at
    }

    Visitor ||--o{ Conversation : initiates
    Visitor {
        uuid id PK
        string session_id UK
        string name
        string source_url
        string user_agent
        jsonb metadata
        timestamp first_seen_at
        timestamp last_seen_at
    }

    Conversation ||--o{ Message : contains
    Conversation {
        uuid id PK
        uuid agent_id FK
        uuid visitor_id FK
        uuid assigned_operator_id FK "nullable"
        enum status "ai_processing | pending_human | human_processing | closed"
        timestamp started_at
        timestamp closed_at
        timestamp updated_at
    }

    Message {
        uuid id PK
        uuid conversation_id FK
        enum sender_type "visitor | ai | operator"
        uuid sender_id "nullable - operator id when sender_type is operator"
        text content
        jsonb citations "nullable - RAG引用来源"
        boolean is_suggestion "是否为AI建议(未发送给访客)"
        timestamp created_at
    }

    User ||--o{ Conversation : "assigned to (as operator)"
```

---

## 二、实体说明

### 核心实体（6个）

| 实体 | 说明 | 与其他实体的关系 |
|------|------|-----------------|
| **User** | 系统用户（管理员或客服） | 创建Agent；作为客服被分配到Conversation |
| **Agent** | AI客服实例 | 被User创建；关联KnowledgeBase；处理Conversation |
| **KnowledgeBase** | 知识库 | 属于Agent；包含多个Document |
| **Document** | 知识库中的文档 | 属于KnowledgeBase；被切分为多个Chunk |
| **Chunk** | 文档切片 | 属于Document；被向量化后存入向量数据库 |
| **Visitor** | 访客 | 发起Conversation |
| **Conversation** | 对话会话 | 由Visitor发起；被Agent处理；被User（客服）接管；包含多条Message |
| **Message** | 消息 | 属于Conversation；发送者可以是Visitor/AI/Operator |

### 关系汇总

| 关系 | 类型 | 说明 |
|------|------|------|
| User → Agent | 1:N | 一个管理员可创建多个Agent |
| Agent → KnowledgeBase | 1:N | 一个Agent可关联多个知识库 |
| KnowledgeBase → Document | 1:N | 一个知识库包含多个文档 |
| Document → Chunk | 1:N | 一个文档被切分为多个片段 |
| Agent → Conversation | 1:N | 一个Agent处理多个对话 |
| Visitor → Conversation | 1:N | 一个访客可发起多次对话 |
| User → Conversation | 1:N | 一个客服可被分配多个对话 |
| Conversation → Message | 1:N | 一个对话包含多条消息 |

---

## 三、设计决策说明

### 为什么Agent和KnowledgeBase分离？

Agent是AI行为配置（Prompt、模型、阈值），KnowledgeBase是知识数据。分离后：
- 同一个知识库可被多个Agent复用（未来场景）
- Agent配置变更不影响知识库数据
- 知识库可以独立管理生命周期

### 为什么Chunk与Document分离而不直接存在向量库？

- Chunk表保存原始文本内容和元数据，用于引用展示
- 向量库（ChromaDB）只存向量和vector_id，用于检索
- 通过vector_id关联，删除文档时可同步清理向量

### 为什么Visitor独立建模？

- 访客无需注册，通过session_id识别
- 保留访客元数据（来源页面、设备信息）供后续分析
- 同一访客多次访问可关联历史对话

### 为什么Message用sender_type而不是分表？

- 三类消息（访客/AI/客服）结构相同，统一存储查询效率最高
- sender_type枚举 + sender_id组合可明确追溯每条消息来源
- is_suggestion字段区分"AI建议"和"AI实际回复"
