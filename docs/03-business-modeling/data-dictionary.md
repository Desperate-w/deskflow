# 数据字典

> 最后更新：2026-03-19

---

## 一、枚举类型定义

### user_role — 用户角色

| 值 | 说明 | 权限范围 |
|----|------|---------|
| `admin` | 管理员 | 全部操作：Agent管理、知识库管理、用户管理、对话查看 |
| `operator` | 客服人员 | 对话接管和回复、查看AI建议、查看历史记录 |

### document_status — 文档处理状态

| 值 | 说明 | 触发条件 |
|----|------|---------|
| `uploading` | 上传中 | 文件开始上传时设置 |
| `processing` | 处理中 | 文件上传完成，开始解析/分段/向量化 |
| `ready` | 就绪 | 所有Chunk创建且向量化完成 |
| `failed` | 失败 | 解析或向量化过程中出错 |

### conversation_status — 对话状态

| 值 | 说明 | 进入条件 | 可转换到 |
|----|------|---------|---------|
| `ai_processing` | AI处理中 | 访客发起新对话；客服归还给AI | pending_human, closed |
| `pending_human` | 待接入 | AI触发转人工；访客请求人工 | human_processing |
| `human_processing` | 人工处理中 | 客服点击接管 | ai_processing, closed |
| `closed` | 已结束 | 客服关闭；访客离开超时 | （终态） |

### message_sender_type — 消息发送方

| 值 | 说明 | sender_id含义 |
|----|------|--------------|
| `visitor` | 访客消息 | visitor.id |
| `ai` | AI回复 | null |
| `operator` | 客服回复 | user.id |

### model_provider — 模型提供商

| 值 | 说明 | API Base URL |
|----|------|-------------|
| `deepseek` | DeepSeek | https://api.deepseek.com/v1 |
| `qwen` | 通义千问 | https://dashscope.aliyuncs.com/compatible-mode/v1 |
| `openai` | OpenAI | https://api.openai.com/v1 |

---

## 二、各表字段详细说明

### users 表

| 字段 | 类型 | 必填 | 默认值 | 业务规则 |
|------|------|------|--------|---------|
| id | UUID | 是 | auto | 系统生成，全局唯一 |
| email | VARCHAR(255) | 是 | - | 格式校验，不区分大小写，系统内唯一 |
| password_hash | VARCHAR(255) | 是 | - | bcrypt加密，cost=12，原始密码≥8位 |
| name | VARCHAR(100) | 是 | - | 1-100字符，用于在客服工作台和对话中显示 |
| role | VARCHAR(20) | 是 | 'operator' | 枚举：admin / operator |
| is_active | BOOLEAN | 是 | TRUE | FALSE时无法登录 |
| last_login_at | TIMESTAMPTZ | 否 | null | 每次成功登录时更新 |
| created_at | TIMESTAMPTZ | 是 | NOW() | 记录创建时间 |
| updated_at | TIMESTAMPTZ | 是 | NOW() | 任何字段变更时自动更新 |

### agents 表

| 字段 | 类型 | 必填 | 默认值 | 业务规则 |
|------|------|------|--------|---------|
| id | UUID | 是 | auto | 系统生成 |
| created_by | UUID | 是 | - | 创建者必须是admin角色 |
| name | VARCHAR(100) | 是 | - | 1-100字符，同一用户下唯一 |
| system_prompt | TEXT | 是 | - | 最大10000字符，定义AI的角色和行为约束 |
| model_provider | VARCHAR(50) | 是 | 'deepseek' | 枚举：见model_provider定义 |
| model_name | VARCHAR(100) | 是 | 'deepseek-chat' | 必须是对应provider支持的模型 |
| temperature | DECIMAL(3,2) | 是 | 0.70 | 范围[0, 2.0]，控制回答随机性 |
| handoff_threshold | DECIMAL(3,2) | 是 | 0.50 | 范围[0, 1.0]，低于此值自动转人工 |
| welcome_message | TEXT | 否 | null | 访客打开Widget时的首条消息 |
| is_active | BOOLEAN | 是 | TRUE | FALSE时Widget不可用 |
| created_at | TIMESTAMPTZ | 是 | NOW() | - |
| updated_at | TIMESTAMPTZ | 是 | NOW() | - |

### knowledge_bases 表

| 字段 | 类型 | 必填 | 默认值 | 业务规则 |
|------|------|------|--------|---------|
| id | UUID | 是 | auto | 系统生成 |
| agent_id | UUID | 是 | - | 关联Agent，删除Agent时级联删除 |
| name | VARCHAR(200) | 是 | - | 1-200字符 |
| description | TEXT | 否 | null | 可选描述 |
| created_at | TIMESTAMPTZ | 是 | NOW() | - |

### documents 表

| 字段 | 类型 | 必填 | 默认值 | 业务规则 |
|------|------|------|--------|---------|
| id | UUID | 是 | auto | 系统生成 |
| knowledge_base_id | UUID | 是 | - | 关联知识库 |
| filename | VARCHAR(500) | 是 | - | 保留原始文件名 |
| file_type | VARCHAR(20) | 是 | - | 枚举：pdf / txt / md，上传时由后端校验 |
| file_size | INTEGER | 是 | - | 字节数，上限20MB(20971520) |
| file_path | VARCHAR(1000) | 是 | - | 服务端存储路径，格式：uploads/{kb_id}/{doc_id}.{ext} |
| status | VARCHAR(20) | 是 | 'uploading' | 枚举：见document_status定义 |
| chunk_count | INTEGER | 是 | 0 | 解析完成后更新为实际Chunk数量 |
| error_message | TEXT | 否 | null | 仅status=failed时有值 |
| created_at | TIMESTAMPTZ | 是 | NOW() | - |
| updated_at | TIMESTAMPTZ | 是 | NOW() | 状态变更时更新 |

### chunks 表

| 字段 | 类型 | 必填 | 默认值 | 业务规则 |
|------|------|------|--------|---------|
| id | UUID | 是 | auto | 系统生成 |
| document_id | UUID | 是 | - | 关联文档，删除文档时级联删除 |
| chunk_index | INTEGER | 是 | - | 从0开始的序号，同一文档内唯一 |
| content | TEXT | 是 | - | 切片文本，目标≤500字符（可按语义稍有浮动） |
| vector_id | VARCHAR(200) | 是 | - | ChromaDB中的记录ID，全局唯一 |
| char_count | INTEGER | 是 | - | content的实际字符数 |
| created_at | TIMESTAMPTZ | 是 | NOW() | - |

### visitors 表

| 字段 | 类型 | 必填 | 默认值 | 业务规则 |
|------|------|------|--------|---------|
| id | UUID | 是 | auto | 系统生成 |
| session_id | VARCHAR(200) | 是 | - | 客户端JS生成的UUID，存储在localStorage中 |
| name | VARCHAR(100) | 否 | null | 访客可选填的昵称 |
| source_url | VARCHAR(2000) | 否 | null | 访客当前所在页面URL |
| user_agent | VARCHAR(500) | 否 | null | 浏览器User-Agent字符串 |
| metadata | JSONB | 否 | null | 扩展字段，可存储自定义访客属性 |
| first_seen_at | TIMESTAMPTZ | 是 | NOW() | 首次创建时设置，不再修改 |
| last_seen_at | TIMESTAMPTZ | 是 | NOW() | 每次发起对话或发送消息时更新 |

### conversations 表

| 字段 | 类型 | 必填 | 默认值 | 业务规则 |
|------|------|------|--------|---------|
| id | UUID | 是 | auto | 系统生成 |
| agent_id | UUID | 是 | - | 处理该对话的Agent |
| visitor_id | UUID | 是 | - | 发起对话的访客 |
| assigned_operator_id | UUID | 否 | null | 接管对话的客服，status变为human_processing时设置 |
| status | VARCHAR(20) | 是 | 'ai_processing' | 枚举：见conversation_status定义 |
| started_at | TIMESTAMPTZ | 是 | NOW() | 对话创建时间 |
| closed_at | TIMESTAMPTZ | 否 | null | status变为closed时设置 |
| updated_at | TIMESTAMPTZ | 是 | NOW() | 任何状态变更或新消息时更新 |

### messages 表

| 字段 | 类型 | 必填 | 默认值 | 业务规则 |
|------|------|------|--------|---------|
| id | UUID | 是 | auto | 系统生成 |
| conversation_id | UUID | 是 | - | 所属对话 |
| sender_type | VARCHAR(20) | 是 | - | 枚举：visitor / ai / operator |
| sender_id | UUID | 否 | null | visitor→visitor.id，operator→user.id，ai→null |
| content | TEXT | 是 | - | 消息文本内容 |
| citations | JSONB | 否 | null | 仅AI回复时有值，结构见下方 |
| is_suggestion | BOOLEAN | 是 | FALSE | TRUE时仅客服在工作台可见，不推送给访客 |
| created_at | TIMESTAMPTZ | 是 | NOW() | 消息发送时间 |

---

## 三、JSONB字段结构

### messages.citations

```json
[
  {
    "chunk_id": "string (UUID)",
    "document_name": "string",
    "content_preview": "string (≤200字符的摘要)",
    "relevance_score": "number (0-1)"
  }
]
```

| 字段 | 类型 | 说明 |
|------|------|------|
| chunk_id | string | 引用的Chunk ID，可用于跳转到完整内容 |
| document_name | string | 来源文档名称，用于前端显示 |
| content_preview | string | 引用片段的预览文本 |
| relevance_score | number | 向量检索的相似度分数 |

### visitors.metadata

```json
{
  "company": "string (可选)",
  "plan": "string (可选)",
  "custom_fields": {
    "key": "value"
  }
}
```

扩展性字段，未来可通过Widget SDK传入自定义访客属性。
