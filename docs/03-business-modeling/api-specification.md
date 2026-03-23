# API接口规范

> 最后更新：2026-03-19
>
> 规范：RESTful + WebSocket
> 基础路径：`/api/v1`
> 认证方式：JWT Bearer Token（管理后台）；Session ID（访客端）

---

## 一、API总览

### 接口分组

| 分组 | 前缀 | 认证方式 | 说明 |
|------|------|---------|------|
| Auth | `/api/v1/auth` | 无/JWT | 登录注册 |
| Agents | `/api/v1/agents` | JWT | Agent配置管理 |
| Knowledge | `/api/v1/knowledge-bases` | JWT | 知识库管理 |
| Conversations | `/api/v1/conversations` | JWT | 对话管理（客服端） |
| Widget | `/api/v1/widget` | Session ID | 访客端接口 |
| WebSocket | `ws://host/ws/chat` | Session ID | 实时对话通信 |
| WebSocket | `ws://host/ws/operator` | JWT | 客服工作台实时通知 |

### HTTP响应格式

**成功响应**：

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

**分页响应**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "items": [ ... ],
    "total": 100,
    "page": 1,
    "page_size": 20
  }
}
```

**错误响应**：

```json
{
  "code": 40001,
  "message": "Invalid email or password",
  "data": null
}
```

### 错误码定义

| 范围 | 类别 | 示例 |
|------|------|------|
| 40001-40099 | 认证错误 | 40001 登录失败，40002 Token过期 |
| 40101-40199 | 权限错误 | 40101 无权操作 |
| 40401-40499 | 资源不存在 | 40401 Agent不存在 |
| 42201-42299 | 参数校验 | 42201 必填字段缺失 |
| 50001-50099 | 服务端错误 | 50001 LLM调用失败，50002 向量化失败 |

---

## 二、Auth — 认证接口

### POST `/api/v1/auth/login`

管理员/客服登录。

**Request Body**：

```json
{
  "email": "admin@example.com",
  "password": "your_password"
}
```

**Response**：

```json
{
  "code": 0,
  "data": {
    "access_token": "eyJhbGciOi...",
    "token_type": "bearer",
    "user": {
      "id": "uuid",
      "email": "admin@example.com",
      "name": "Admin",
      "role": "admin"
    }
  }
}
```

### GET `/api/v1/auth/me`

获取当前登录用户信息。需要JWT认证。

---

## 三、Agents — Agent配置接口

### GET `/api/v1/agents`

获取Agent列表。

**Response.data**：Agent数组

### POST `/api/v1/agents`

创建Agent。

**Request Body**：

```json
{
  "name": "FlowDesk 客服助手",
  "system_prompt": "你是FlowDesk的AI客服助手...",
  "model_provider": "deepseek",
  "model_name": "deepseek-chat",
  "temperature": 0.7,
  "handoff_threshold": 0.5,
  "welcome_message": "你好，有什么可以帮助你的？"
}
```

### GET `/api/v1/agents/{agent_id}`

获取单个Agent详情。

### PUT `/api/v1/agents/{agent_id}`

更新Agent配置。Request Body与创建相同（所有字段可选）。

### DELETE `/api/v1/agents/{agent_id}`

删除Agent及其关联数据（知识库、对话等级联删除）。

### GET `/api/v1/agents/{agent_id}/widget-code`

获取Chat Widget嵌入代码。

**Response.data**：

```json
{
  "embed_code": "<script src=\"https://cdn.flowdesk.ai/widget.js\" data-agent-id=\"uuid\"></script>"
}
```

---

## 四、Knowledge — 知识库接口

### GET `/api/v1/knowledge-bases?agent_id={agent_id}`

获取指定Agent的知识库列表。

### POST `/api/v1/knowledge-bases`

创建知识库。

**Request Body**：

```json
{
  "agent_id": "uuid",
  "name": "产品文档",
  "description": "FlowDesk产品使用说明文档"
}
```

### DELETE `/api/v1/knowledge-bases/{kb_id}`

删除知识库及其所有文档和向量数据。

### POST `/api/v1/knowledge-bases/{kb_id}/documents`

上传文档到知识库。

**Request**：`multipart/form-data`

| 字段 | 类型 | 说明 |
|------|------|------|
| file | File | PDF/TXT/MD文件，≤20MB |

**Response.data**：

```json
{
  "id": "uuid",
  "filename": "使用手册.pdf",
  "file_type": "pdf",
  "file_size": 1048576,
  "status": "processing",
  "chunk_count": 0
}
```

### GET `/api/v1/knowledge-bases/{kb_id}/documents`

获取知识库下的文档列表。

**Response.data.items**：

```json
[
  {
    "id": "uuid",
    "filename": "使用手册.pdf",
    "file_type": "pdf",
    "file_size": 1048576,
    "status": "ready",
    "chunk_count": 42,
    "created_at": "2026-03-19T10:00:00Z"
  }
]
```

### DELETE `/api/v1/knowledge-bases/{kb_id}/documents/{doc_id}`

删除文档及其Chunk和向量数据。

---

## 五、Conversations — 对话管理接口（客服端）

### GET `/api/v1/conversations?status={status}&agent_id={agent_id}`

获取对话列表。支持按状态和Agent筛选。

**Query Parameters**：

| 参数 | 类型 | 说明 |
|------|------|------|
| status | string | 可选。ai_processing / pending_human / human_processing / closed |
| agent_id | string | 可选。按Agent筛选 |
| page | int | 页码，默认1 |
| page_size | int | 每页数量，默认20 |

### GET `/api/v1/conversations/{conv_id}`

获取对话详情（含访客信息）。

### GET `/api/v1/conversations/{conv_id}/messages`

获取对话的消息列表。

**Query Parameters**：

| 参数 | 类型 | 说明 |
|------|------|------|
| include_suggestions | bool | 是否包含AI建议消息，默认false |

### POST `/api/v1/conversations/{conv_id}/take-over`

客服接管对话。将状态从 `pending_human` 变更为 `human_processing`。

### POST `/api/v1/conversations/{conv_id}/return-to-ai`

客服将对话归还给AI。将状态变更为 `ai_processing`。

### POST `/api/v1/conversations/{conv_id}/close`

关闭对话。将状态变更为 `closed`。

### POST `/api/v1/conversations/{conv_id}/messages`

客服发送消息。

**Request Body**：

```json
{
  "content": "您好，关于您的问题..."
}
```

### GET `/api/v1/conversations/{conv_id}/ai-suggestion`

获取AI对当前对话的回答建议。

**Response.data**：

```json
{
  "suggestion": "根据知识库，用户可以通过以下步骤...",
  "citations": [
    {
      "chunk_id": "uuid",
      "document_name": "使用手册.pdf",
      "content_preview": "重置密码步骤：1. 进入设置...",
      "relevance_score": 0.95
    }
  ]
}
```

---

## 六、Widget — 访客端接口

### POST `/api/v1/widget/visitors`

创建或获取访客身份。

**Request Body**：

```json
{
  "session_id": "client-generated-uuid",
  "name": "访客",
  "source_url": "https://example.com/pricing",
  "user_agent": "Mozilla/5.0..."
}
```

**Response.data**：

```json
{
  "visitor_id": "uuid",
  "session_id": "client-generated-uuid"
}
```

### POST `/api/v1/widget/conversations`

访客发起新对话。

**Request Body**：

```json
{
  "agent_id": "uuid",
  "visitor_id": "uuid"
}
```

### GET `/api/v1/widget/conversations/{conv_id}/messages`

访客获取对话消息历史。

---

## 七、WebSocket — 实时通信协议

### 访客端 WebSocket

**连接**：`ws://host/ws/chat/{conversation_id}?session_id={session_id}`

**客户端 → 服务端消息**：

```json
{
  "type": "message",
  "content": "请问如何重置密码？"
}
```

```json
{
  "type": "typing",
  "is_typing": true
}
```

**服务端 → 客户端消息**：

```json
{
  "type": "ai_chunk",
  "content": "您",
  "message_id": "uuid"
}
```

```json
{
  "type": "ai_done",
  "message_id": "uuid",
  "citations": [ ... ]
}
```

```json
{
  "type": "status_change",
  "status": "pending_human",
  "message": "正在为您转接人工客服..."
}
```

```json
{
  "type": "operator_message",
  "content": "您好，我是客服小周...",
  "sender_name": "小周"
}
```

### 客服端 WebSocket

**连接**：`ws://host/ws/operator?token={jwt_token}`

**服务端 → 客服消息**：

```json
{
  "type": "new_conversation",
  "conversation_id": "uuid",
  "visitor_name": "访客",
  "last_message": "请问如何重置密码？"
}
```

```json
{
  "type": "new_message",
  "conversation_id": "uuid",
  "message": {
    "sender_type": "visitor",
    "content": "还有一个问题...",
    "created_at": "2026-03-19T10:30:00Z"
  }
}
```

```json
{
  "type": "conversation_status_change",
  "conversation_id": "uuid",
  "status": "closed"
}
```

**客服 → 服务端消息**：

```json
{
  "type": "message",
  "conversation_id": "uuid",
  "content": "您好，关于您的问题..."
}
```

```json
{
  "type": "typing",
  "conversation_id": "uuid",
  "is_typing": true
}
```
