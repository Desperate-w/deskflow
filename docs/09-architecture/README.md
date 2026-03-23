# 阶段09 - 技术架构设计

## 本阶段目标

细化前后端技术架构，定义接口契约、数据流、部署拓扑，确保技术方案能支撑产品需求。

## 文档清单


| 文档                                                     | 说明                             | 状态    |
| ------------------------------------------------------ | ------------------------------ | ----- |
| `[architecture-overview.md](architecture-overview.md)` | 整体架构全景图、分层设计、核心数据流             | ✅ 已完成 |
| `[tech-stack.md](tech-stack.md)`                       | 技术选型说明、前后端依赖清单、环境变量            | ✅ 已完成 |
| `[frontend-architecture.md](frontend-architecture.md)` | 前端目录结构、路由设计、状态管理、API调用层        | ✅ 已完成 |
| `[backend-architecture.md](backend-architecture.md)`   | 后端分层架构、目录结构、中间件链路、异步任务         | ✅ 已完成 |
| `[ai-pipeline.md](ai-pipeline.md)`                     | AI Pipeline架构、RAG流程编排、各模块伪代码   | ✅ 已完成 |
| `[api-contract.md](api-contract.md)`                   | 前后端接口契约（24个端点，TypeScript类型定义）  | ✅ 已完成 |
| `[database-design.md](database-design.md)`             | 数据库详细设计（8表DDL、索引、迁移策略）         | ✅ 已完成 |
| `[realtime-design.md](realtime-design.md)`             | WebSocket协议设计（访客/客服双端点、消息格式）   | ✅ 已完成 |
| `[deployment-topology.md](deployment-topology.md)`     | 部署拓扑图、Docker Compose编排、Nginx配置 | ✅ 已完成 |


## 核心产出

- **架构全景图**：6层架构（客户端→网关→API→服务→AI引擎→数据），3条核心数据流（Mermaid序列图）
- **技术选型**：前端18个包 + 后端22个包 + 基础设施4组件，完整版本号和用途说明
- **前端架构**：App Router路由表（10条）、Zustand + React Query状态策略、WebSocket集成、Widget独立构建方案
- **后端架构**：4层分层（Router→Service→Model→Schema）、依赖注入链路、中间件执行顺序、异步任务处理
- **AI Pipeline**：5步RAG流程（改写→检索→组装→生成→评估）、各模块伪代码、置信度公式、降级策略
- **接口契约**：24个API端点完整Request/Response TypeScript接口定义
- **数据库设计**：8张表完整DDL、索引设计、ChromaDB集合、Alembic迁移策略
- **实时通信**：双WebSocket端点协议、ConnectionManager设计、心跳/重连/消息顺序
- **部署方案**：完整Docker Compose配置、Nginx配置、Dockerfile、部署流程、服务器规格建议

