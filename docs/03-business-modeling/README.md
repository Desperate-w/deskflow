# 阶段03 - 业务建模与数据模型设计

## 本阶段目标

梳理核心业务流程，设计实体关系模型，定义数据库Schema和API接口规范，为后续开发奠定数据基础。

## 文档清单

| 文档 | 说明 | 状态 |
|------|------|------|
| [`business-flow.md`](business-flow.md) | 核心业务流程图（4条流程 + 状态机） | 已完成 |
| [`er-diagram.md`](er-diagram.md) | 实体关系图（8个实体 + 设计决策） | 已完成 |
| [`database-schema.md`](database-schema.md) | 数据库表结构（8张表 + 向量库） | 已完成 |
| [`api-specification.md`](api-specification.md) | API接口规范（REST + WebSocket） | 已完成 |
| [`data-dictionary.md`](data-dictionary.md) | 数据字典（枚举/字段/JSONB结构） | 已完成 |

## 核心产出

- [x] 4条核心业务流程图（对话、人机协同、知识库管理、系统配置），含Mermaid流程图
- [x] 8个实体的ER图 + 关系说明 + 设计决策理由
- [x] 8张数据库表结构定义（字段/类型/约束/索引）+ ChromaDB向量库设计
- [x] 完整API接口规范（6组REST接口 + 2条WebSocket协议，含请求/响应示例）
- [x] 数据字典（5类枚举定义 + 8张表字段级说明 + JSONB结构定义）

