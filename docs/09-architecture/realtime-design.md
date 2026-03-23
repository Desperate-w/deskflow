# FlowDesk AI — 实时通信设计

> **版本**：v1.0
> **关联文档**：[架构概览](./architecture-overview.md) | [后端架构](./backend-architecture.md)

---

## 一、WebSocket 概览

FlowDesk AI 使用 WebSocket 实现访客与客服的实时双向通信，提供两类端点：

| 端点 | 路径 | 认证 | 用途 |
|------|------|------|------|
| 访客 WebSocket | `/ws/visitor/{agent_id}` | 无（或 Widget Token） | 访客与 AI/客服实时对话 |
| 客服 WebSocket | `/ws/operator` | JWT | 客服工作台实时消息与状态 |

### 1.1 连接拓扑

```
                    ┌─────────────────┐
                    │   FlowDesk API   │
                    │   (FastAPI)     │
                    └────────┬────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
         ▼                   ▼                   ▼
  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
  │  Visitor WS  │   │  Visitor WS  │   │ Operator WS  │
  │  (Agent A)   │   │  (Agent B)   │   │  (客服1..N)   │
  └──────────────┘   └──────────────┘   └──────────────┘
```

---

## 二、连接生命周期（Mermaid 序列图）

### 2.1 访客连接生命周期

```mermaid
sequenceDiagram
    participant C as 访客客户端
    participant WS as WebSocket 服务
    participant DB as 数据库
    participant AI as AI Pipeline

    C->>WS: 连接 /ws/visitor/{agent_id}
    WS->>DB: 创建/获取 visitor
    WS->>C: 连接成功 {visitor_id, session_id}
    
    loop 对话
        C->>WS: visitor_message {content}
        WS->>DB: 保存消息
        WS->>AI: 触发 RAG 推理
        AI-->>WS: 流式 token
        WS->>C: ai_token {token, message_id}
        AI-->>WS: 完成
        WS->>C: ai_complete {message_id, content, citations, confidence}
    end
    
    alt 置信度低，转人工
        WS->>C: status_change {status: pending_human}
        WS->>C: operator_message {content, operator_name}
    end
    
    C->>WS: 关闭连接
    WS->>DB: 更新会话状态
```

### 2.2 客服连接生命周期

```mermaid
sequenceDiagram
    participant C as 客服客户端
    participant WS as WebSocket 服务
    participant DB as 数据库
    participant V as 访客连接

    C->>WS: 连接 /ws/operator (JWT)
    WS->>DB: 验证用户，加载待处理对话
    WS->>C: 连接成功 {user_id, conversations[]}
    
    loop 监听
        DB/Event->>WS: 新对话/新消息
        WS->>C: new_conversation / visitor_message / ai_suggestion
    end
    
    C->>WS: takeover {conversation_id}
    WS->>DB: 更新 assigned_operator_id, status
    WS->>V: status_change {status: human_processing}
    WS->>C: conversation_update {status, operator_id}
    
    C->>WS: operator_message {conversation_id, content}
    WS->>DB: 保存消息
    WS->>V: operator_message {content, operator_name}
    
    C->>WS: close {conversation_id}
    WS->>DB: 更新 closed_at, status
    WS->>V: status_change {status: closed}
```

---

## 三、访客 WebSocket 协议

### 3.1 连接

- **URL**：`wss://api.example.com/ws/visitor/{agent_id}`
- **Query**（可选）：`?session_id=xxx` 用于会话恢复

### 3.2 客户端 → 服务端事件

| 事件类型 | 字段 | 说明 |
|----------|------|------|
| `visitor_message` | `content: string` | 访客发送文本消息 |

**示例**：

```json
{
  "type": "visitor_message",
  "content": "请问退货流程是怎样的？"
}
```

### 3.3 服务端 → 客户端事件

| 事件类型 | 字段 | 说明 |
|----------|------|------|
| `ai_token` | `token: string`, `message_id: string` | AI 流式输出单个 token |
| `ai_complete` | `message_id`, `content`, `citations?`, `confidence?` | AI 回复完成 |
| `operator_message` | `message_id`, `content`, `operator_name` | 客服发送的消息 |
| `status_change` | `status`, `message?` | 对话状态变更（如转人工） |
| `error` | `code`, `message` | 错误信息 |

**示例**：

```json
// ai_token（流式）
{"type": "ai_token", "token": "您", "message_id": "msg-xxx"}
{"type": "ai_token", "token": "好", "message_id": "msg-xxx"}
{"type": "ai_token", "token": "，", "message_id": "msg-xxx"}

// ai_complete
{
  "type": "ai_complete",
  "message_id": "msg-xxx",
  "content": "您好，退货流程如下：1. 登录...",
  "citations": [{"doc_id": "doc-1", "chunk_index": 2, "snippet": "..."}],
  "confidence": 0.92
}

// operator_message
{
  "type": "operator_message",
  "message_id": "msg-yyy",
  "content": "您好，我是客服小王，请问有什么可以帮您？",
  "operator_name": "小王"
}

// status_change
{"type": "status_change", "status": "pending_human", "message": "正在为您转接人工客服"}
{"type": "status_change", "status": "human_processing"}
{"type": "status_change", "status": "closed"}

// error
{"type": "error", "code": "RATE_LIMIT", "message": "发送过于频繁，请稍后再试"}
```

---

## 四、客服 WebSocket 协议

### 4.1 连接

- **URL**：`wss://api.example.com/ws/operator`
- **Header**：`Authorization: Bearer <JWT>`

### 4.2 客户端 → 服务端事件

| 事件类型 | 字段 | 说明 |
|----------|------|------|
| `operator_message` | `conversation_id`, `content` | 客服发送消息 |
| `takeover` | `conversation_id` | 接管对话 |
| `return_to_ai` | `conversation_id` | 归还给 AI |
| `close` | `conversation_id` | 关闭对话 |

**示例**：

```json
{"type": "operator_message", "conversation_id": "conv-xxx", "content": "您好，请问有什么可以帮您？"}
{"type": "takeover", "conversation_id": "conv-xxx"}
{"type": "return_to_ai", "conversation_id": "conv-xxx"}
{"type": "close", "conversation_id": "conv-xxx"}
```

### 4.3 服务端 → 客户端事件

| 事件类型 | 字段 | 说明 |
|----------|------|------|
| `new_conversation` | `conversation` | 新对话（如转人工后） |
| `visitor_message` | `conversation_id`, `message` | 访客新消息 |
| `ai_suggestion` | `conversation_id`, `suggestion: {content, citations}` | AI 建议回复 |
| `conversation_update` | `conversation_id`, `status`, `operator_id?` | 对话状态更新 |

**示例**：

```json
// new_conversation
{
  "type": "new_conversation",
  "conversation": {
    "id": "conv-xxx",
    "visitor_id": "vis-xxx",
    "agent_id": "agent-xxx",
    "status": "pending_human",
    "created_at": "2025-03-19T10:00:00Z",
    "last_message": {...}
  }
}

// visitor_message
{
  "type": "visitor_message",
  "conversation_id": "conv-xxx",
  "message": {
    "id": "msg-xxx",
    "content": "我想退货",
    "sender_type": "visitor",
    "created_at": "2025-03-19T10:01:00Z"
  }
}

// ai_suggestion
{
  "type": "ai_suggestion",
  "conversation_id": "conv-xxx",
  "suggestion": {
    "content": "根据您的描述，建议您先登录账户，在订单详情页点击「申请退货」...",
    "citations": [{"doc_id": "doc-1", "snippet": "..."}]
  }
}

// conversation_update
{
  "type": "conversation_update",
  "conversation_id": "conv-xxx",
  "status": "human_processing",
  "operator_id": "user-yyy"
}
```

---

## 五、连接管理器设计（伪代码）

### 5.1 数据结构

```python
class ConnectionManager:
    # 访客连接: agent_id -> { visitor_id: WebSocket }
    visitor_connections: dict[str, dict[str, WebSocket]]
    
    # 客服连接: user_id -> WebSocket
    operator_connections: dict[str, WebSocket]
    
    # 访客 -> 对话 映射（用于转发消息）
    visitor_to_conversation: dict[str, str]  # visitor_id -> conversation_id
```

### 5.2 核心方法

```python
# 注册访客连接
def register_visitor(self, agent_id: str, visitor_id: str, ws: WebSocket) -> None:
    if agent_id not in self.visitor_connections:
        self.visitor_connections[agent_id] = {}
    self.visitor_connections[agent_id][visitor_id] = ws

# 注册客服连接
def register_operator(self, user_id: str, ws: WebSocket) -> None:
    self.operator_connections[user_id] = ws

# 向指定访客发送消息
def send_to_visitor(self, visitor_id: str, event: dict) -> bool:
    for agent_visitors in self.visitor_connections.values():
        if visitor_id in agent_visitors:
            ws = agent_visitors[visitor_id]
            await ws.send_json(event)
            return True
    return False

# 向指定客服发送消息
def send_to_operator(self, user_id: str, event: dict) -> bool:
    if user_id in self.operator_connections:
        await self.operator_connections[user_id].send_json(event)
        return True
    return False

# 向所有客服广播（如新对话通知）
def broadcast_to_operators(self, event: dict, exclude_user_id: str | None = None) -> None:
    for uid, ws in self.operator_connections.items():
        if uid != exclude_user_id:
            await ws.send_json(event)

# 移除连接
def unregister_visitor(self, agent_id: str, visitor_id: str) -> None: ...
def unregister_operator(self, user_id: str) -> None: ...
```

### 5.3 消息路由流程

```
访客消息 → 保存 DB → AI 推理 → send_to_visitor(ai_token/ai_complete)
客服消息 → 保存 DB → send_to_visitor(operator_message)
转人工   → 更新 DB → broadcast_to_operators(new_conversation) + send_to_visitor(status_change)
```

---

## 六、心跳机制

### 6.1 规则

| 角色 | 发送 | 间隔 | 超时 |
|------|------|------|------|
| 客户端 | `ping` | 每 30 秒 | — |
| 服务端 | `pong` | 收到 ping 后立即回复 | — |
| 服务端 | — | 90 秒未收到任何消息 | 断开连接 |

### 6.2 实现要点

```python
# 服务端：记录最后活动时间
last_activity = time.time()
# 收到任意消息时更新 last_activity
# 后台任务：若 now - last_activity > 90，则 disconnect

# 客户端：定时发送 ping
setInterval(() => ws.send(JSON.stringify({ type: "ping" })), 30000)
# 收到 pong 可重置本地超时计时器
```

### 6.3 心跳消息格式

```json
// 客户端 -> 服务端
{"type": "ping"}

// 服务端 -> 客户端
{"type": "pong"}
```

---

## 七、重连策略

### 7.1 指数退避

| 尝试次数 | 延迟 |
|----------|------|
| 1 | 1s |
| 2 | 2s |
| 3 | 4s |
| 4 | 8s |
| 5 | 16s |
| 6+ | 30s（上限） |

- 最大尝试次数：5 次
- 重连成功后重置计数

### 7.2 客户端伪代码

```javascript
let attempt = 0;
const maxAttempts = 5;
const baseDelay = 1000;
const maxDelay = 30000;

function connect() {
  const ws = new WebSocket(url);
  ws.onclose = () => {
    if (attempt < maxAttempts) {
      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      attempt++;
      setTimeout(connect, delay);
    }
  };
  ws.onopen = () => { attempt = 0; };
}
```

### 7.3 会话恢复

- 重连时携带 `session_id`（或 `visitor_id`）以恢复会话
- 服务端根据 `session_id` 关联到已有 visitor/conversation

---

## 八、消息顺序保证

### 8.1 序列号机制

- 服务端为每个事件附加 `sequence_id`（单调递增）
- 客户端可据此检测乱序并缓冲重排

### 8.2 事件格式扩展

```json
{
  "type": "ai_token",
  "sequence_id": 42,
  "token": "您",
  "message_id": "msg-xxx"
}
```

### 8.3 客户端处理逻辑

```javascript
const buffer = new Map();  // sequence_id -> event
let nextExpected = 1;

function onMessage(event) {
  const seq = event.sequence_id;
  if (seq === nextExpected) {
    deliver(event);
    nextExpected++;
    // 检查 buffer 中是否有连续的
    while (buffer.has(nextExpected)) {
      deliver(buffer.get(nextExpected));
      buffer.delete(nextExpected);
      nextExpected++;
    }
  } else if (seq > nextExpected) {
    buffer.set(seq, event);
  }
  // seq < nextExpected 视为重复或旧消息，可忽略
}
```

---

## 九、错误码约定

| code | 说明 |
|------|------|
| `UNAUTHORIZED` | 未认证（客服端） |
| `AGENT_NOT_FOUND` | Agent 不存在 |
| `AGENT_INACTIVE` | Agent 已停用 |
| `RATE_LIMIT` | 发送频率超限 |
| `CONVERSATION_CLOSED` | 对话已关闭 |
| `INTERNAL_ERROR` | 服务端内部错误 |

---

## 十、安全与限流

- **访客**：按 `session_id` 或 IP 限流，如每分钟最多 20 条消息
- **客服**：按 JWT 校验，仅 `operator`/`admin` 可连接
- **消息大小**：单条消息 content 建议限制在 4096 字符以内
- **连接数**：单 Agent 可配置最大并发访客连接数
