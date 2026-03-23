# FlowDesk AI — 前后端接口契约

**Version:** v1.0-MVP  
**Base URL:** `/api/v1`  
**Format:** JSON，认证方式：Bearer JWT Token

---

## 一、通用约定

### Base URL
```
{HOST}/api/v1
```

### 认证
- 请求头：`Authorization: Bearer {token}`
- 以下接口**无需认证**：`/auth/login`、`/widget/*`

### 成功响应格式
- 单条数据：`{ "data": {...} }`
- 列表分页：`{ "data": [...], "total": N, "page": N, "page_size": N }`

### 错误响应格式
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "错误描述信息"
  }
}
```

### 常见错误码

| 错误码 | HTTP 状态 | 说明 |
|--------|-----------|------|
| VALIDATION_ERROR | 422 | 请求参数校验失败 |
| UNAUTHORIZED | 401 | 未认证或 Token 无效 |
| FORBIDDEN | 403 | 无权限访问 |
| NOT_FOUND | 404 | 资源不存在 |
| INTERNAL_ERROR | 500 | 服务器内部错误 |
| RATE_LIMIT | 429 | 请求频率超限 |

### 分页参数
- 查询参数：`?page=1&page_size=20`
- 默认：`page_size=20`
- 最大值：`page_size=100`

---

## 二、Auth API

### 1. 登录

**POST** `/auth/login`

**Request Body:**
```typescript
interface LoginRequest {
  email: string;      // 用户邮箱
  password: string;   // 密码
}
```

**Response Body:**
```typescript
interface LoginResponse {
  data: {
    access_token: string;   // JWT Token
    token_type: string;     // "Bearer"
    user: {
      id: string;
      email: string;
      role: string;         // admin | operator
      name: string;
    };
  };
}
```

**说明：** 无需认证，用于获取访问令牌。

---

### 2. 获取当前用户信息

**GET** `/auth/me`

**Request Body:** 无

**Response Body:**
```typescript
interface MeResponse {
  data: {
    id: string;
    email: string;
    role: string;       // admin | operator
    name: string;
    created_at: string; // ISO 8601
  };
}
```

**说明：** 需携带 Bearer Token，返回当前登录用户信息。

---

## 三、Agents API

### 1. 获取 Agent 列表

**GET** `/agents`

**Request Body:** 无

**Query Parameters:** `?page=1&page_size=20`

**Response Body:**
```typescript
interface AgentListItem {
  id: string;
  name: string;
  status: "active" | "inactive";
  welcome_message: string;
  model_provider: string;
  temperature: number;
  handoff_threshold: number;
  conversation_count: number;
  created_at: string;  // ISO 8601
}

interface AgentsListResponse {
  data: AgentListItem[];
  total: number;
  page: number;
  page_size: number;
}
```

**说明：** 分页返回所有 Agent 列表。

---

### 2. 创建 Agent

**POST** `/agents`

**Request Body:**
```typescript
interface CreateAgentRequest {
  name: string;                    // 必填
  welcome_message: string;         // 必填，欢迎语
  system_prompt?: string;          // 可选，系统提示词
  model_provider?: string;         // 可选，默认 "deepseek"
  temperature?: number;            // 可选，默认 0.7
  handoff_threshold?: number;     // 可选，默认 0.5，转人工阈值
}
```

**Response Body:**
```typescript
interface CreateAgentResponse {
  data: AgentListItem;  // 新建的 Agent 对象
}
```

**说明：** 创建成功后返回完整 Agent 对象。

---

### 3. 获取 Agent 详情

**GET** `/agents/{id}`

**Request Body:** 无

**Response Body:**
```typescript
interface AgentDetail {
  id: string;
  name: string;
  status: "active" | "inactive";
  welcome_message: string;
  system_prompt?: string;
  model_provider: string;
  temperature: number;
  handoff_threshold: number;
  conversation_count: number;
  knowledge_bases: KnowledgeBaseSummary[];  // 关联的知识库列表
  created_at: string;
  updated_at: string;
}

interface KnowledgeBaseSummary {
  id: string;
  name: string;
  document_count: number;
}

interface AgentDetailResponse {
  data: AgentDetail;
}
```

**说明：** 包含关联的 `knowledge_bases` 数组。

---

### 4. 更新 Agent

**PUT** `/agents/{id}`

**Request Body:**
```typescript
interface UpdateAgentRequest {
  name?: string;
  status?: "active" | "inactive";
  welcome_message?: string;
  system_prompt?: string;
  model_provider?: string;
  temperature?: number;
  handoff_threshold?: number;
}
```

**Response Body:**
```typescript
interface UpdateAgentResponse {
  data: AgentDetail;  // 更新后的完整 Agent 对象
}
```

**说明：** 仅需传递需要更新的字段。

---

### 5. 删除 Agent

**DELETE** `/agents/{id}`

**Request Body:** 无

**Response:** 204 No Content

**说明：** 删除成功无响应体。

---

### 6. 获取 Widget 嵌入代码

**GET** `/agents/{id}/widget-code`

**Request Body:** 无

**Response Body:**
```typescript
interface WidgetCodeResponse {
  data: {
    script_tag: string;   // 可直接嵌入的 <script> 标签 HTML
    agent_id: string;
  };
}
```

**说明：** 返回用于嵌入客服 Widget 的脚本标签。

---

## 四、Knowledge API

### 1. 获取知识库列表

**GET** `/knowledge`

**Request Body:** 无

**Query Parameters:** `?page=1&page_size=20&agent_id={id}`（可选按 Agent 筛选）

**Response Body:**
```typescript
interface KnowledgeBaseListItem {
  id: string;
  name: string;
  description?: string;
  agent_id: string;
  document_count: number;
  created_at: string;
}

interface KnowledgeListResponse {
  data: KnowledgeBaseListItem[];
  total: number;
  page: number;
  page_size: number;
}
```

**说明：** 分页返回知识库列表。

---

### 2. 创建知识库

**POST** `/knowledge`

**Request Body:**
```typescript
interface CreateKnowledgeRequest {
  name: string;        // 必填
  description?: string;
  agent_id: string;    // 必填，关联的 Agent ID
}
```

**Response Body:**
```typescript
interface CreateKnowledgeResponse {
  data: KnowledgeBaseListItem;
}
```

**说明：** 创建成功后返回完整知识库对象。

---

### 3. 获取知识库详情

**GET** `/knowledge/{id}`

**Request Body:** 无

**Response Body:**
```typescript
interface DocumentSummary {
  id: string;
  filename: string;
  status: "uploading" | "processing" | "ready" | "failed";
  chunk_count?: number;
  created_at: string;
}

interface KnowledgeDetail {
  id: string;
  name: string;
  description?: string;
  agent_id: string;
  documents: DocumentSummary[];
  created_at: string;
  updated_at: string;
}

interface KnowledgeDetailResponse {
  data: KnowledgeDetail;
}
```

**说明：** 包含 `documents` 数组，列出该知识库下的所有文档。

---

### 4. 删除知识库

**DELETE** `/knowledge/{id}`

**Request Body:** 无

**Response:** 204 No Content

**说明：** 级联删除知识库及其下所有文档、分块和向量。

---

### 5. 上传文档

**POST** `/knowledge/{id}/documents`

**Content-Type:** `multipart/form-data`

**Request Body:**
- `file`: 文件（必填）

**Response Body:** 202 Accepted
```typescript
interface UploadDocumentResponse {
  data: {
    id: string;
    filename: string;
    status: "uploading";
  };
}
```

**说明：** 异步上传，立即返回 202，文档进入后台处理队列。

---

### 6. 删除文档

**DELETE** `/knowledge/{kb_id}/documents/{doc_id}`

**Request Body:** 无

**Response:** 204 No Content

**说明：** 删除文档及其分块和向量数据。

---

## 五、Conversations API

### 1. 获取会话列表

**GET** `/conversations`

**Query Parameters:**
- `status`: 会话状态筛选（可选）
- `agent_id`: 按 Agent 筛选（可选）
- `page`: 页码
- `page_size`: 每页数量

**Request Body:** 无

**Response Body:**
```typescript
interface ConversationListItem {
  id: string;
  agent_id: string;
  agent_name?: string;
  visitor_id?: string;
  status: "ai_processing" | "human_processing" | "closed";
  message_count: number;
  created_at: string;
  updated_at: string;
}

interface ConversationsListResponse {
  data: ConversationListItem[];
  total: number;
  page: number;
  page_size: number;
}
```

**说明：** 支持按状态、Agent 筛选，分页返回。

---

### 2. 获取会话详情

**GET** `/conversations/{id}`

**Request Body:** 无

**Response Body:**
```typescript
interface ConversationDetail {
  id: string;
  agent_id: string;
  agent_name?: string;
  visitor_id?: string;
  status: "ai_processing" | "human_processing" | "closed";
  message_count: number;
  created_at: string;
  updated_at: string;
}

interface ConversationDetailResponse {
  data: ConversationDetail;
}
```

**说明：** 返回单条会话的完整信息。

---

### 3. 获取会话消息列表

**GET** `/conversations/{id}/messages`

**Query Parameters:** `?page=1&page_size=20`

**Request Body:** 无

**Response Body:**
```typescript
interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
}

interface MessagesListResponse {
  data: Message[];
  total: number;
  page: number;
  page_size: number;
}
```

**说明：** 分页返回，按时间倒序（最新在前）。

---

### 4. 人工接管

**POST** `/conversations/{id}/takeover`

**Request Body:** 无（或可选 `{ "operator_id": string }`）

**Response Body:** 200 OK
```typescript
interface TakeoverResponse {
  data: {
    conversation_id: string;
    status: "human_processing";
  };
}
```

**说明：** 客服接管会话，会话状态更新为 `human_processing`。

---

### 5. 归还 AI

**POST** `/conversations/{id}/return-to-ai`

**Request Body:** 无

**Response Body:** 200 OK
```typescript
interface ReturnToAIResponse {
  data: {
    conversation_id: string;
    status: "ai_processing";
  };
}
```

**说明：** 将会话交回 AI 处理。

---

### 6. 关闭会话

**POST** `/conversations/{id}/close`

**Request Body:** 无

**Response Body:** 200 OK
```typescript
interface CloseResponse {
  data: {
    conversation_id: string;
    status: "closed";
  };
}
```

**说明：** 将会话标记为已关闭。

---

### 7. 获取 AI 建议

**GET** `/conversations/{id}/suggestion`

**Request Body:** 无

**Response Body:**
```typescript
interface SuggestionResponse {
  data: {
    content: string;      // AI 生成的回复建议
    citations: Array<{     // 引用来源
      document_id: string;
      chunk_id?: string;
      snippet?: string;
    }>;
  };
}
```

**说明：** 供客服参考的 AI 回复建议及知识库引用。

---

## 六、Widget API（无需认证）

### 1. 创建访客会话

**POST** `/widget/visitors`

**Request Body:**
```typescript
interface CreateVisitorRequest {
  agent_id: string;       // 必填
  session_id?: string;    // 可选，用于会话恢复
  metadata?: Record<string, string>;  // 可选，自定义元数据
}
```

**Response Body:**
```typescript
interface CreateVisitorResponse {
  data: {
    visitor_id: string;
    session_id: string;
    agent: {
      name: string;
      welcome_message: string;
    };
  };
}
```

**说明：** 无需认证，用于 Widget 端创建访客会话。

---

### 2. 发起对话

**POST** `/widget/conversations`

**Request Body:**
```typescript
interface StartConversationRequest {
  visitor_id: string;
  agent_id: string;
}
```

**Response Body:**
```typescript
interface StartConversationResponse {
  data: {
    conversation_id: string;
  };
}
```

**说明：** 访客发起新对话，返回会话 ID。

---

### 3. 获取会话消息（Widget 端）

**GET** `/widget/conversations/{id}/messages`

**Request Body:** 无

**Query Parameters:** `?page=1&page_size=20`

**Response Body:**
```typescript
interface WidgetMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

interface WidgetMessagesResponse {
  data: WidgetMessage[];
  total: number;
  page: number;
  page_size: number;
}
```

**说明：** 无需认证，供 Widget 拉取当前会话消息。需通过 `visitor_id` 或会话 token 校验权限。

---

## 附录：类型汇总

```typescript
// 通用分页响应
interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
}

// 通用单条响应
interface SingleResponse<T> {
  data: T;
}

// 通用错误
interface ErrorResponse {
  error: {
    code: "VALIDATION_ERROR" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "INTERNAL_ERROR" | "RATE_LIMIT";
    message: string;
  };
}
```
