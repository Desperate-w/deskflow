# FlowDesk AI — AI Pipeline 架构

> **编排框架**：LangChain 0.2+
> **LLM**：DeepSeek Chat（OpenAI兼容格式）
> **Embedding**：bge-large-zh-v1.5（本地推理）
> **向量库**：ChromaDB

---

## 一、Pipeline 总览

```mermaid
graph LR
    A[用户消息] --> B[查询改写]
    B --> C[向量检索]
    C --> D[Prompt组装]
    D --> E[LLM流式生成]
    E --> F[置信度评估]
    F --> G{置信度>=阈值?}
    G -->|是| H[返回回答+引用]
    G -->|否| I[返回回答+触发转人工]
```

---

## 二、模块设计

### 2.1 查询改写 (rewriter.py)

```python
class QueryRewriter:
    """多轮对话中将含指代的用户消息改写为独立查询"""

    async def rewrite(
        self,
        user_message: str,
        conversation_history: list[dict],
    ) -> str:
        # 第1轮直接返回原始消息
        if len(conversation_history) == 0:
            return user_message

        # 第2轮起使用LLM改写
        prompt = REWRITE_PROMPT.format(
            history=format_history(conversation_history),
            question=user_message,
        )
        rewritten = await self.llm.ainvoke(prompt)
        return rewritten.content

REWRITE_PROMPT = """基于以下对话历史，将用户最新的问题改写为一个独立的、
不依赖上下文也能理解的检索查询。只输出改写后的查询，不要解释。

对话历史：
{history}

用户问题：{question}
改写后的查询："""
```

触发条件：对话轮数 >= 2

### 2.2 向量检索 (retriever.py)

```python
class KnowledgeRetriever:
    """从ChromaDB中检索相关知识切片"""

    def __init__(self, chroma_client, embedding_model):
        self.client = chroma_client
        self.embedder = embedding_model

    async def retrieve(
        self,
        query: str,
        knowledge_base_ids: list[str],
        top_k: int = 5,
        min_relevance: float = 0.5,
    ) -> list[RetrievalResult]:
        query_embedding = self.embedder.encode(query)

        results = self.client.query(
            collection_name="chunks",
            query_embeddings=[query_embedding],
            n_results=top_k,
            where={"kb_id": {"$in": knowledge_base_ids}},
        )

        # 过滤低相关度结果
        filtered = [
            RetrievalResult(
                chunk_id=id,
                content=doc,
                score=1 - distance,  # ChromaDB返回距离，转相似度
                document_name=metadata["document_name"],
            )
            for id, doc, distance, metadata in zip(
                results["ids"][0],
                results["documents"][0],
                results["distances"][0],
                results["metadatas"][0],
            )
            if (1 - distance) >= min_relevance
        ]

        return filtered
```

参数配置：
| 参数 | 默认值 | 说明 |
|------|--------|------|
| top_k | 5 | 最大检索数量 |
| min_relevance | 0.5 | 最低相关度阈值 |
| 相似度算法 | 余弦相似度 | ChromaDB默认 |

### 2.3 Prompt组装 (pipeline.py)

```
┌─────────────── 8K Context Window ───────────────┐
│                                                   │
│  [System Prompt]           ≤ 2000 tokens          │
│  Agent自定义System Prompt + 回答规则               │
│                                                   │
│  [Knowledge Context]       ≤ 3000 chars           │
│  ---知识库参考信息---                               │
│  [1] 来源：价格说明.md (相关度: 92%)               │
│  内容：我们提供三种套餐方案...                      │
│  [2] 来源：产品手册.pdf (相关度: 87%)              │
│  内容：专业版包含多Agent支持...                     │
│                                                   │
│  [Conversation History]    ≤ 2000 tokens          │
│  最近10轮对话                                      │
│                                                   │
│  [User Message]            当前消息                │
│                                                   │
└───────────────────────────────────────────────────┘

Token预算分配：
  System Prompt:    2000 tokens (25%)
  Knowledge:        3000 tokens (37.5%)
  History:          2000 tokens (25%)
  User + Response:  1000 tokens (12.5%)
```

### 2.4 LLM流式生成 (generator.py)

```python
class StreamGenerator:
    """调用DeepSeek API流式生成回答"""

    def __init__(self):
        self.llm = ChatOpenAI(
            model=settings.DEEPSEEK_MODEL,
            openai_api_key=settings.DEEPSEEK_API_KEY,
            openai_api_base=settings.DEEPSEEK_BASE_URL,
            streaming=True,
            temperature=0.7,  # 可被Agent配置覆盖
        )

    async def generate_stream(
        self,
        messages: list[dict],
        temperature: float = 0.7,
    ) -> AsyncGenerator[str, None]:
        self.llm.temperature = temperature
        async for chunk in self.llm.astream(messages):
            if chunk.content:
                yield chunk.content

    async def generate(
        self,
        messages: list[dict],
        temperature: float = 0.7,
    ) -> str:
        """非流式调用（用于查询改写、建议生成等）"""
        self.llm.temperature = temperature
        response = await self.llm.ainvoke(messages)
        return response.content
```

### 2.5 置信度评估 (evaluator.py)

```python
class ConfidenceEvaluator:
    """评估AI回答的置信度"""

    def evaluate(
        self,
        retrieval_results: list[RetrievalResult],
        response_text: str,
    ) -> float:
        if not retrieval_results:
            return 0.2  # 无检索结果，低置信度

        # 检索分数：Top结果的平均相关度
        retrieval_score = sum(r.score for r in retrieval_results) / len(retrieval_results)

        # 回答确定性：基于规则判断
        uncertainty_phrases = [
            "我不确定", "可能", "也许", "我无法确认",
            "建议您咨询", "目前没有相关信息",
        ]
        has_uncertainty = any(p in response_text for p in uncertainty_phrases)
        response_certainty = 0.3 if has_uncertainty else 0.8

        # 综合置信度
        confidence = 0.6 * retrieval_score + 0.4 * response_certainty

        return round(confidence, 2)
```

公式：`confidence = 0.6 × retrieval_score + 0.4 × response_certainty`

---

## 三、Pipeline主流程编排

```python
class RAGPipeline:
    """RAG Pipeline主编排"""

    async def process(
        self,
        user_message: str,
        agent: Agent,
        conversation: Conversation,
        history: list[Message],
    ) -> AsyncGenerator[PipelineEvent, None]:
        # 1. 查询改写
        query = await self.rewriter.rewrite(
            user_message,
            self._format_history(history),
        )

        # 2. 向量检索
        kb_ids = [kb.id for kb in agent.knowledge_bases]
        retrieval_results = await self.retriever.retrieve(
            query=query,
            knowledge_base_ids=kb_ids,
        )

        # 3. 构建Prompt
        messages = self._build_messages(
            system_prompt=agent.system_prompt,
            retrieval_results=retrieval_results,
            history=history,
            user_message=user_message,
        )

        # 4. 流式生成
        full_response = ""
        async for token in self.generator.generate_stream(
            messages, temperature=agent.temperature
        ):
            full_response += token
            yield PipelineEvent(type="token", data=token)

        # 5. 置信度评估
        confidence = self.evaluator.evaluate(
            retrieval_results, full_response
        )

        # 6. 构建引用
        citations = [
            {"document_name": r.document_name, "score": r.score}
            for r in retrieval_results
        ]

        yield PipelineEvent(
            type="complete",
            data={
                "content": full_response,
                "confidence": confidence,
                "citations": citations,
                "should_handoff": confidence < agent.handoff_threshold,
            },
        )
```

---

## 四、Embedding管理

```python
class EmbeddingManager:
    """管理Embedding模型的加载和推理"""

    def __init__(self):
        self.model = SentenceTransformer(
            settings.EMBEDDING_MODEL,
            device=settings.EMBEDDING_DEVICE,
        )

    def encode(self, text: str) -> list[float]:
        return self.model.encode(text, normalize_embeddings=True).tolist()

    def encode_batch(self, texts: list[str]) -> list[list[float]]:
        return self.model.encode(
            texts, normalize_embeddings=True, batch_size=32
        ).tolist()
```

模型规格：
| 属性 | 值 |
|------|---|
| 模型 | BAAI/bge-large-zh-v1.5 |
| 维度 | 1024 |
| 内存占用 | ~1.5GB |
| 推理速度 | ~50ms/条(CPU) |

---

## 五、AI建议生成

人工接管后，为客服生成建议回复：

```python
class SuggestionGenerator:
    async def generate_suggestion(
        self,
        agent: Agent,
        visitor_message: str,
        history: list[Message],
    ) -> SuggestionResult:
        # 复用RAG Pipeline，但不走流式
        query = await self.rewriter.rewrite(visitor_message, history)
        results = await self.retriever.retrieve(query, agent.kb_ids)
        messages = self._build_suggestion_prompt(
            agent.system_prompt, results, history, visitor_message
        )
        content = await self.generator.generate(messages, agent.temperature)
        citations = [{"document_name": r.document_name, "score": r.score}
                     for r in results]
        return SuggestionResult(content=content, citations=citations)
```

---

## 六、错误处理与降级

| 故障 | 处理方式 |
|------|---------|
| DeepSeek API超时 | 重试1次(5s超时)，失败后返回"AI暂时不可用" |
| DeepSeek API限速 | 队列等待，最多等30s |
| ChromaDB不可用 | 跳过检索，纯LLM回答（无知识增强） |
| Embedding模型加载失败 | 应用启动失败，健康检查返回503 |
| 流式中断 | 已输出内容保留，附加"[回答被中断]" |
