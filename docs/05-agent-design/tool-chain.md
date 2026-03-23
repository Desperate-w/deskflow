# 工具调用链路设计

> 最后更新：2026-03-19

---

## 一、设计理念

FlowDesk AI Agent在MVP阶段采用**编排式工具调用**（Orchestrated Tool Use），而非让LLM自主选择工具。即：由后端代码明确控制工具调用的顺序和条件，LLM负责理解和生成自然语言。

这种方式的优势：
- 行为可预测，避免LLM错误调用工具
- 执行链路清晰，便于调试和监控
- 减少LLM调用次数，降低延迟和成本

---

## 二、MVP工具清单

| 工具编号 | 工具名称 | 触发条件 | 输入 | 输出 |
|---------|---------|---------|------|------|
| T1 | 查询改写 | 对话轮次 ≥ 2 | 对话历史 + 当前问题 | 独立完整的查询语句 |
| T2 | 知识库检索 | 每次用户提问 | 查询文本 + knowledge_base_id | Top-K相关片段 + 分数 |
| T3 | 回答生成 | 检索完成后 | System Prompt + 知识上下文 + 对话历史 + 问题 | 流式文本回答 |
| T4 | 置信度评估 | 回答生成完成后 | 回答内容 + 检索分数 | 置信度分数(0-1) |
| T5 | 转人工触发 | 置信度 < 阈值 | conversation_id | 状态变更 + 通知 |
| T6 | AI建议生成 | 人工模式下收到新消息 | 同T2+T3（但不发送给访客） | 建议文本 + 引用 |

---

## 三、工具调用链路

### 链路A：AI自动回答（主链路）

```mermaid
flowchart TD
    Msg[接收用户消息] --> CheckRound{对话轮次}
    CheckRound -->|第1轮| T2[T2: 知识库检索]
    CheckRound -->|≥第2轮| T1[T1: 查询改写]
    T1 --> T2

    T2 --> Filter{检索结果过滤}
    Filter -->|有相关结果| T3[T3: 回答生成-流式]
    Filter -->|无相关结果| T3Low[T3: 回答生成-带无知识提示]

    T3 --> T4[T4: 置信度评估]
    T3Low --> T4

    T4 --> Judge{置信度 ≥ 阈值?}
    Judge -->|是| Done[正常结束, 等待下一轮]
    Judge -->|否| T5[T5: 转人工触发]
```

### 链路B：AI辅助建议（人工模式下）

```mermaid
flowchart TD
    Msg[收到访客消息-人工模式] --> T2[T2: 知识库检索]
    T2 --> T6[T6: AI建议生成]
    T6 --> Push[推送建议给客服-不发送给访客]
```

---

## 四、各工具详细设计

### T1：查询改写

```
输入：
  - conversation_history: 最近5轮对话
  - current_message: 当前用户消息

处理：
  - 调用LLM（低温度=0.1，快速生成）
  - 使用改写专用Prompt（见rag-strategy.md）
  - max_tokens=100（改写结果不应太长）

输出：
  - rewritten_query: string

失败处理：
  - 改写失败时，退回使用原始消息进行检索
```

### T2：知识库检索

```
输入：
  - query: 查询文本（原始或改写后的）
  - knowledge_base_id: 知识库ID

处理：
  - 将query通过Embedding模型转为向量
  - 在ChromaDB对应Collection中检索
  - 返回Top-5结果
  - 过滤score < 0.5的结果

输出：
  - chunks: [{chunk_id, content, document_name, score}]
  - has_relevant_results: boolean

失败处理：
  - ChromaDB不可用时，跳过检索，用空知识上下文生成回答
  - 记录错误日志
```

### T3：回答生成

```
输入：
  - system_prompt: Agent配置的System Prompt
  - knowledge_context: 检索结果组装的知识上下文
  - conversation_history: 最近10轮对话
  - current_message: 用户当前问题

处理：
  - 按Prompt模板组装完整消息
  - 调用DeepSeek API，stream=True
  - 通过WebSocket逐chunk推送给前端

输出：
  - full_response: 完整回答文本
  - chunks_used: 实际被引用的知识片段ID列表

失败处理：
  - API调用失败：重试1次，仍失败则返回"抱歉，我暂时无法回答，请稍后再试或转接人工客服"
  - 超时（30秒无响应）：同上
```

### T4：置信度评估

```
输入：
  - response_text: AI生成的回答
  - retrieval_scores: 检索结果的相关度分数列表
  - has_relevant_results: 是否有相关检索结果

处理：
  综合评分 = 加权计算
  - 检索最高分 × 0.6（知识库命中程度）
  - 回答中是否包含不确定表述检测 × 0.4

  不确定表述关键词：
  ["不确定", "不太清楚", "无法确定", "建议咨询", "没有找到相关",
   "我不知道", "抱歉", "超出我的能力"]

输出：
  - confidence_score: float (0-1)
  - should_handoff: boolean

阈值：
  - 默认 handoff_threshold = 0.5（可在Agent配置中调整）
```

### T5：转人工触发

```
输入：
  - conversation_id: 对话ID

处理：
  1. 更新conversation.status → 'pending_human'
  2. 向访客WebSocket发送系统消息："正在为您转接人工客服..."
  3. 向客服WebSocket广播新待接入对话通知
  4. 保存一条sender_type='ai'的系统提示消息

输出：
  - success: boolean

失败处理：
  - 数据库更新失败：重试1次
  - WebSocket推送失败：不阻塞主流程，记录日志
```

### T6：AI建议生成

```
输入：
  - 同T2+T3（知识检索+回答生成）
  
处理：
  - 复用T2检索知识
  - 复用T3生成回答（非流式，一次性返回）
  - 生成的消息标记 is_suggestion=True

输出：
  - suggestion: 建议回答文本
  - citations: 引用来源列表

与T3的区别：
  - 不通过访客WebSocket推送
  - 非流式生成（客服端不需要打字机效果）
  - 保存时 is_suggestion=True
```

---

## 五、后续迭代的工具扩展方向

| 阶段 | 工具 | 说明 |
|------|------|------|
| v1.1 | 情感分析工具 | 检测用户情绪，负面情绪时优先转人工 |
| v1.2 | 工单创建工具 | AI可自动创建工单并流转 |
| v2.0 | 外部API调用工具 | 查询订单状态、账号信息等（类似Intercom Data Connectors） |
| v2.0 | 多Agent路由工具 | 根据问题类型路由到不同专项Agent |
