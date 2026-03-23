# 阶段05 - AI Agent能力设计

## 本阶段目标

设计AI Agent的核心能力体系，包括Prompt工程、RAG检索策略、工具调用链路和人机协同转接机制。这是Agent产品区别于传统CRUD应用的关键阶段。

## 文档清单

| 文档 | 说明 | 状态 |
|------|------|------|
| [`agent-capability-overview.md`](agent-capability-overview.md) | Agent能力总览与设计理念（能力架构+处理链路） | 已完成 |
| [`prompt-engineering.md`](prompt-engineering.md) | Prompt模板设计（3套场景模板+Token预算） | 已完成 |
| [`rag-strategy.md`](rag-strategy.md) | RAG检索策略（分段/Embedding/检索/过滤/组装） | 已完成 |
| [`tool-chain.md`](tool-chain.md) | 工具调用链路（6个工具+2条调用链路） | 已完成 |
| [`human-handoff.md`](human-handoff.md) | 人机协同转接策略（3种触发+上下文传递+超时规则） | 已完成 |
| [`memory-strategy.md`](memory-strategy.md) | 对话记忆与上下文管理（窗口策略+过滤规则） | 已完成 |
| [`evaluation-metrics.md`](evaluation-metrics.md) | AI效果评估指标（4维度16项指标+优化闭环） | 已完成 |

## 核心产出

- [x] Agent能力架构图 + 7项核心能力定义 + 完整请求处理链路
- [x] System Prompt设计（默认模板+3套场景模板+Token预算分配+动态调整策略）
- [x] RAG Pipeline全链路（分段策略/bge-large-zh Embedding/检索参数/查询改写/过滤排序/上下文组装）
- [x] 6个工具的详细设计 + 2条调用链路（AI自动回答+AI辅助建议）
- [x] 人机协同方案（3种转接触发/置信度评估算法/上下文传递/归还与关闭/超时规则/无客服场景）
- [x] 对话记忆管理（2层记忆/10轮窗口/Token溢出策略/消息过滤规则）
- [x] 效果评估体系（4维度16项指标+数据采集方案+监控看板设计+优化闭环）
