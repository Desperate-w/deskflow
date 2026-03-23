---
name: 智能客服Agent全流程
overview: 从0到1构建一个企业级智能客服Agent产品（MVP版），涵盖竞品调研、产品设计、UI/UX、前后端开发、联调测试和部署的完整流程。技术栈：React/Next.js + Python/FastAPI + DeepSeek/通义千问 + LangChain + RAG知识库。
todos:
  - id: phase-1-2
    content: 市场调研与竞品功能拆解 - 产出竞品分析文档（已基本完成）
    status: completed
  - id: phase-3
    content: 业务建模与数据模型设计 - 产出ER图、数据库Schema、API规范
    status: completed
  - id: phase-4
    content: 信息架构与核心交互设计 - 产出用户旅程图、页面信息架构、交互流程
    status: completed
  - id: phase-5
    content: AI Agent能力设计 - 产出Prompt模板、RAG策略、人机协同方案
    status: completed
  - id: phase-6
    content: 产品原型设计 - 产出核心页面可交互原型
    status: completed
  - id: phase-7
    content: PRD需求文档生成 - 产出完整结构化PRD
    status: completed
  - id: phase-8
    content: UI视觉设计 - 产出Design System + 核心页面设计稿
    status: completed
  - id: phase-9
    content: 技术架构设计 - 产出详细架构文档、接口契约
    status: completed
  - id: phase-10
    content: 前后端代码开发 - 后端API+AI引擎+前端页面+组件
    status: pending
  - id: phase-11
    content: 前后端联调与集成测试 - API对接、WebSocket调试、端到端验证
    status: pending
  - id: phase-12
    content: 测试、部署与上线 - Docker打包、部署文档、上线验证
    status: pending
isProject: false
---

# 企业级智能客服Agent产品 - 从0到1全流程规划

## 项目名称（暂定）：FlowDesk AI - 智能客服Agent平台

---

## 一、规范化的完整流程（共12个阶段）

在你原有11个阶段基础上，调整和补充如下：

```
原流程                          调整后流程
-----------------------------------------------------------------
1. 竞品调研                  -> 1. 市场调研与竞品分析（含用户画像）
2. 竞品功能拆解              -> 2. 功能拆解与差异化定位
3. 业务建模                  -> 3. 业务建模与数据模型设计
4. 核心交互设计              -> 4. 信息架构与核心交互设计
（新增）                     -> 5. AI Agent能力设计（Prompt/RAG/工具链）
5. 产品原型设计              -> 6. 产品原型设计（Wireframe）
6. PRD需求文档生成           -> 7. PRD需求文档生成
7. Figma产品UI设计           -> 8. UI视觉设计（Design System + 页面）
8. 前后端技术架构设计        -> 9. 技术架构设计（含AI Pipeline）
9. 前后端代码生成            -> 10. 前后端代码开发
10. 前后端联调               -> 11. 前后端联调与集成测试
11. 测试上线及部署           -> 12. 测试、部署与上线
```

**新增第5阶段"AI Agent能力设计"的原因**：Agent产品的核心不是CRUD，而是AI能力编排（Prompt Engineering、RAG检索策略、工具调用链路），这部分必须单独设计。

---

## 二、竞品调研总结与差异化定位

### 主要竞品矩阵


| 维度   | 智齿科技    | 美洽   | 亿捷云     | 网易七鱼  | Intercom |
| ---- | ------- | ---- | ------- | ----- | -------- |
| 定位   | 中小企业    | 全渠道  | 业务Agent | 电商    | 国际SaaS   |
| AI能力 | 知识库问答   | 智能路由 | 多模态+工单  | NLP深度 | 自动化工作流   |
| 部署   | SaaS/私有 | SaaS | SaaS    | SaaS  | SaaS     |
| 价格   | 中等      | 中低   | 中高      | 中高    | 高        |


### FlowDesk AI 差异化定位

- **目标用户**：中小企业技术团队、SaaS产品客服部门
- **核心差异**：开箱即用的RAG知识库 + 可配置Agent工作流 + 全渠道接入
- **MVP核心卖点**：5分钟导入知识库，AI自动解答80%常见问题

---

## 三、MVP功能范围

### P0 - 必须有（MVP核心）

- **智能对话引擎**：基于DeepSeek/通义千问的多轮对话，支持流式输出
- **RAG知识库**：文档上传（PDF/TXT/Markdown）、自动分段、向量检索、答案生成
- **人机协同**：AI无法回答时自动转人工，人工可查看AI建议
- **对话管理后台**：会话列表、历史记录、客服工作台
- **访客端聊天组件**：可嵌入任意网站的聊天Widget

### P1 - 应该有（增强体验）

- **多渠道接入**：Web Widget + API接口
- **基础数据看板**：对话量、解决率、满意度统计
- **知识库管理**：知识条目CRUD、分类管理

### P2 - 可以后续迭代

- 微信/钉钉渠道接入
- 工单系统
- 多Agent编排
- 用户满意度评价

---

## 四、核心业务模型

```mermaid
erDiagram
    Organization ||--o{ Agent : has
    Organization ||--o{ HumanOperator : employs
    Agent ||--o{ KnowledgeBase : uses
    KnowledgeBase ||--o{ Document : contains
    Document ||--o{ Chunk : "split into"
    Chunk ||--o{ Embedding : "vectorized as"
    Agent ||--o{ Conversation : handles
    Conversation ||--o{ Message : contains
    HumanOperator ||--o{ Conversation : "takes over"
    Conversation }|--|| Visitor : "initiated by"
```



### 核心实体

- **Organization**：租户/企业
- **Agent**：AI客服实例（含Prompt配置、模型选择、知识库绑定）
- **KnowledgeBase -> Document -> Chunk -> Embedding**：知识库链路
- **Conversation -> Message**：对话链路
- **Visitor**：访客
- **HumanOperator**：人工客服

---

## 五、核心交互流程

```mermaid
sequenceDiagram
    participant V as Visitor
    participant W as ChatWidget
    participant API as FastAPI
    participant AI as AIEngine
    participant KB as KnowledgeBase
    participant H as HumanOperator

    V->>W: 输入问题
    W->>API: WebSocket消息
    API->>KB: 向量检索相关知识
    KB-->>API: 返回Top-K相关文档片段
    API->>AI: 构建Prompt(问题+上下文+历史)
    AI-->>API: 流式返回回答
    API-->>W: SSE/WebSocket流式推送
    W-->>V: 逐字显示回答

    alt AI置信度低
        API->>H: 转人工通知
        H->>W: 人工接管对话
    end
```



---

## 六、技术架构设计

### 整体架构

```mermaid
graph TB
    subgraph frontend [Frontend - Next.js]
        ChatWidget[Chat Widget - 访客端]
        Dashboard[Dashboard - 管理后台]
        OperatorConsole[Operator Console - 客服工作台]
    end

    subgraph backend [Backend - FastAPI]
        APIGateway[API Gateway]
        AuthService[Auth Service]
        ChatService[Chat Service]
        AgentService[Agent Service]
        KBService[Knowledge Base Service]
    end

    subgraph ai_pipeline [AI Pipeline]
        LangChain[LangChain Orchestration]
        DeepSeek[DeepSeek / 通义千问 API]
        EmbeddingModel[Embedding Model]
    end

    subgraph storage [Storage Layer]
        PostgreSQL[(PostgreSQL)]
        Redis[(Redis)]
        Milvus[(Milvus/ChromaDB)]
        MinIO[(MinIO/S3)]
    end

    ChatWidget -->|WebSocket| APIGateway
    Dashboard -->|REST| APIGateway
    OperatorConsole -->|WebSocket + REST| APIGateway

    APIGateway --> AuthService
    APIGateway --> ChatService
    APIGateway --> AgentService
    APIGateway --> KBService

    ChatService --> LangChain
    LangChain --> DeepSeek
    KBService --> EmbeddingModel
    EmbeddingModel --> Milvus

    ChatService --> PostgreSQL
    ChatService --> Redis
    KBService --> PostgreSQL
    KBService --> MinIO
    AgentService --> PostgreSQL
```



### 技术选型

- **前端**：Next.js 14 + TypeScript + TailwindCSS + shadcn/ui
- **后端**：Python 3.11 + FastAPI + SQLAlchemy + Alembic
- **AI**：LangChain + DeepSeek API（兼容OpenAI格式）+ HuggingFace Embeddings
- **数据库**：PostgreSQL（业务数据）+ Redis（缓存/会话）+ ChromaDB（向量库，MVP阶段足够）
- **文件存储**：本地文件系统（MVP）/ MinIO（后续）
- **实时通信**：WebSocket（FastAPI原生支持）
- **部署**：Docker Compose（MVP）-> Kubernetes（后续）

---

## 七、项目目录结构

```
flowdesk-ai/
├── frontend/                    # Next.js 前端
│   ├── src/
│   │   ├── app/                 # App Router 页面
│   │   │   ├── (dashboard)/     # 管理后台页面组
│   │   │   ├── (operator)/      # 客服工作台页面组
│   │   │   └── widget/          # 访客聊天组件
│   │   ├── components/          # 通用组件
│   │   ├── hooks/               # 自定义Hooks
│   │   ├── lib/                 # 工具库
│   │   └── stores/              # 状态管理（Zustand）
│   └── package.json
├── backend/                     # FastAPI 后端
│   ├── app/
│   │   ├── api/                 # API路由
│   │   │   ├── v1/
│   │   │   │   ├── chat.py      # 对话接口
│   │   │   │   ├── knowledge.py # 知识库接口
│   │   │   │   ├── agent.py     # Agent配置接口
│   │   │   │   └── auth.py      # 认证接口
│   │   ├── core/                # 核心配置
│   │   ├── models/              # 数据模型
│   │   ├── schemas/             # Pydantic Schema
│   │   ├── services/            # 业务逻辑层
│   │   │   ├── ai_engine.py     # AI引擎（LangChain编排）
│   │   │   ├── rag_service.py   # RAG检索服务
│   │   │   └── chat_service.py  # 对话管理服务
│   │   └── db/                  # 数据库相关
│   ├── alembic/                 # 数据库迁移
│   └── requirements.txt
├── docs/                        # 文档
│   ├── prd.md                   # PRD需求文档
│   ├── api-spec.md              # API规范
│   └── architecture.md          # 架构文档
├── docker-compose.yml           # Docker编排
└── README.md
```

---

## 八、各阶段执行计划

### 阶段1-2：市场调研与功能拆解（0.5天）

已通过本次调研基本完成。产出：竞品分析文档、功能对比矩阵、差异化定位。

### 阶段3：业务建模与数据模型（0.5天）

- 设计ER图和核心实体关系
- 定义API接口规范（OpenAPI 3.0）
- 产出：数据库Schema + API文档

### 阶段4：信息架构与核心交互设计（0.5天）

- 绘制用户旅程地图（访客侧 + 客服侧 + 管理员侧）
- 设计核心页面信息架构
- 产出：交互流程图

### 阶段5：AI Agent能力设计（0.5天）

- 设计System Prompt模板
- 设计RAG检索策略（分段、检索、重排序）
- 设计人机协同转接策略
- 产出：AI能力设计文档

### 阶段6：产品原型设计（1天）

- 使用代码生成低保真原型（HTML/React）
- 核心页面：对话界面、知识库管理、客服工作台、数据看板
- 产出：可交互原型

### 阶段7：PRD需求文档（0.5天）

- 自动生成结构化PRD
- 包含：功能清单、用户故事、验收标准、非功能需求
- 产出：完整PRD Markdown文档

### 阶段8：UI视觉设计（1天）

- 基于shadcn/ui设计Design Token
- 设计核心页面UI
- 产出：设计稿 / Figma设计指南

### 阶段9：技术架构设计（0.5天）

- 细化技术架构图
- 定义接口契约和数据流
- 产出：架构文档

### 阶段10：前后端代码开发（4-5天）

- **后端（2-3天）**：数据库模型 -> API接口 -> AI引擎 -> WebSocket
- **前端（2-3天）**：页面框架 -> 组件开发 -> 状态管理 -> 实时通信
- 前后端可并行开发

### 阶段11：前后端联调（1天）

- API对接与调试
- WebSocket实时通信调试
- 端到端功能验证

### 阶段12：测试、部署与上线（1天）

- 编写关键路径测试用例
- Docker Compose打包
- 部署文档编写
- 产出：可运行的Docker镜像 + 部署指南

---

## 九、执行方式

每个阶段我会先生成文档/设计，确认后再进入下一阶段。整个MVP预计 **10-12天** 工作量，但通过Vibe Coding可以大幅压缩实际开发时间。

建议从 **阶段3：业务建模** 开始执行（阶段1-2已在本次调研中完成）。