# FlowDesk AI — 产品需求文档（PRD）

> **版本**：v1.0-MVP
> **最后更新**：2026-03-19
> **作者**：FlowDesk AI 产品团队
> **状态**：初稿

---

## 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|---------|------|
| v1.0 | 2026-03-19 | 初始MVP版本 | 产品团队 |

---

## 一、产品概述

### 1.1 产品定位

FlowDesk AI 是一款面向中小企业技术团队的轻量级智能客服Agent平台。基于大语言模型和RAG知识库技术，帮助企业在5分钟内搭建AI驱动的智能客服系统，自动解答80%的客户常见问题。

### 1.2 目标用户

| 角色 | 描述 | 核心需求 |
|------|------|---------|
| 管理员 | 企业技术负责人/CEO | 快速配置Agent、管理知识库、监控运行效果 |
| 客服人员 | 一线客服专员 | 高效接管对话、获得AI辅助建议、多对话并行处理 |
| 访客 | 企业产品的最终用户 | 即时响应、准确回答、无缝转人工 |

### 1.3 核心价值主张

- **5分钟上线**：上传文档即用，无需复杂配置
- **80%自动解答**：RAG知识库驱动，回答准确且可溯源
- **人机协同**：AI与人工无缝配合，各司其职
- **开发者友好**：完整API，可嵌入任意网站

### 1.4 技术栈

| 层级 | 选型 |
|------|------|
| 前端 | Next.js 14 + TypeScript + TailwindCSS + shadcn/ui |
| 后端 | Python 3.11 + FastAPI + SQLAlchemy |
| AI | LangChain + DeepSeek API + bge-large-zh Embedding |
| 数据库 | PostgreSQL + Redis + ChromaDB |
| 通信 | WebSocket（FastAPI原生） |
| 部署 | Docker Compose |

---

## 二、功能需求总览

### 2.1 功能模块与优先级

| 模块 | P0（MVP必须） | P1（增强体验） | P2（后续迭代） |
|------|--------------|---------------|---------------|
| 智能对话引擎 | LLM对话、RAG检索、流式输出、对话记忆 | 意图识别 | 情感分析、多语言 |
| 知识库管理 | 文档上传、自动分段向量化、列表、删除 | FAQ管理、知识分类 | 知识自学习 |
| 人机协同 | 自动转人工、人工接管、AI建议、上下文传递 | 内部协作 | - |
| 客服工作台 | 会话列表、对话窗口、状态管理、历史记录 | 客户信息面板、快捷回复 | - |
| 访客端 | Chat Widget、对话界面、引用展示 | Widget自定义 | - |
| 渠道接入 | 网页Widget、API | - | 微信、邮件、APP SDK |
| 数据分析 | - | 基础数据看板、满意度 | 客服绩效、质检、报表导出 |
| 系统管理 | 用户认证、Agent配置 | 多客服管理 | 多租户、审计日志 |

### 2.2 P0功能清单（20项）

详见 `docs/02-feature-analysis/mvp-scope.md`，此处汇总：

| 编号 | 模块 | 功能 |
|------|------|------|
| A1 | 对话引擎 | 基于DeepSeek的多轮LLM对话 |
| A2 | 对话引擎 | RAG知识库向量检索+上下文注入 |
| A3 | 对话引擎 | 流式输出（打字机效果） |
| A4 | 对话引擎 | 对话记忆（最近10轮窗口） |
| B1 | 知识库 | 文档上传（PDF/TXT/Markdown） |
| B2 | 知识库 | 自动文本分段 |
| B3 | 知识库 | 自动Embedding向量化 |
| B4 | 知识库 | 知识库/文档列表查看 |
| B5 | 知识库 | 文档删除（含向量清理） |
| C1 | 人机协同 | AI置信度低时自动转人工 |
| C2 | 人机协同 | 客服手动接管对话 |
| C3 | 人机协同 | 人工模式下AI回答建议 |
| C4 | 人机协同 | 转接时完整上下文传递 |
| D1 | 工作台 | 对话列表（按状态分组、实时更新） |
| D2 | 工作台 | 对话窗口（消息收发） |
| D3 | 工作台 | 对话状态管理（接管/归还/关闭） |
| D4 | 工作台 | 历史对话查看 |
| E1 | 访客端 | 可嵌入的Chat Widget |
| E2 | 访客端 | 访客对话界面 |
| E3 | 访客端 | AI回答引用来源展示 |
| F1 | 系统 | 用户认证（JWT） |
| F2 | 系统 | Agent配置（Prompt/模型/参数） |

---

## 三、系统角色与权限

| 权限 | admin | operator |
|------|-------|----------|
| 登录系统 | ✅ | ✅ |
| 创建/编辑/删除Agent | ✅ | ❌ |
| 管理知识库 | ✅ | ❌ |
| 查看对话记录 | ✅ | ✅ |
| 使用客服工作台 | ✅ | ✅ |
| 接管/归还/关闭对话 | ✅ | ✅ |
| 查看数据看板(P1) | ✅ | ❌ |
| 管理用户(P1) | ✅ | ❌ |

---

## 四、核心业务流程

### 4.1 主流程：访客 → AI → (转人工) → 解决

详见 `docs/03-business-modeling/business-flow.md`

```
访客提问 → AI检索知识库 → 生成回答(流式) → 评估置信度
  → 高置信度：返回回答 + 引用来源
  → 低置信度：返回尝试性回答 + 自动转人工 → 客服接管 → 解决
```

### 4.2 会话状态机

| 状态 | 标识 | 进入条件 | 可转换到 |
|------|------|---------|---------|
| AI处理中 | ai_processing | 新对话/归还AI | pending_human, closed |
| 待接入 | pending_human | AI转人工/访客要求 | human_processing |
| 人工处理中 | human_processing | 客服接管 | ai_processing, closed |
| 已结束 | closed | 客服关闭/超时 | （终态） |

### 4.3 知识库处理流程

```
上传文档 → 文件校验 → 文本提取 → 分段(500字符) → Embedding向量化 → 存入ChromaDB
```

文档状态：uploading → processing → ready / failed

---

## 五、数据模型

详见 `docs/03-business-modeling/database-schema.md`，核心实体：

| 实体 | 说明 | 关键字段 |
|------|------|---------|
| users | 系统用户 | email, role(admin/operator), password_hash |
| agents | AI Agent配置 | system_prompt, model_provider, handoff_threshold |
| knowledge_bases | 知识库 | agent_id, name |
| documents | 文档 | file_type, status, chunk_count |
| chunks | 文档切片 | content, vector_id |
| visitors | 访客 | session_id, source_url |
| conversations | 对话会话 | status, assigned_operator_id |
| messages | 消息 | sender_type, content, citations, is_suggestion |

---

## 六、接口概览

详见 `docs/03-business-modeling/api-specification.md`

| 分组 | 端点数 | 说明 |
|------|--------|------|
| Auth | 2 | 登录、获取当前用户 |
| Agents | 5 | Agent的CRUD + Widget代码获取 |
| Knowledge | 5 | 知识库CRUD + 文档上传/列表/删除 |
| Conversations | 7 | 对话列表/详情/消息/接管/归还/关闭/AI建议 |
| Widget | 3 | 访客身份/发起对话/获取消息 |
| WebSocket | 2 | 访客实时对话 + 客服实时通知 |

---

## 七、AI Agent能力规格

详见 `docs/05-agent-design/` 系列文档

| 能力 | 规格 |
|------|------|
| LLM模型 | DeepSeek Chat（兼容OpenAI格式） |
| Embedding模型 | bge-large-zh-v1.5（1024维） |
| 向量数据库 | ChromaDB |
| RAG检索 | Top-5，余弦相似度，阈值0.5 |
| 对话记忆 | 最近10轮，2000 tokens上限 |
| 文档分段 | RecursiveCharacterTextSplitter，500字符+50重叠 |
| 查询改写 | 第2轮起LLM改写指代消解 |
| 置信度评估 | 检索分数×0.6 + 回答确定性×0.4 |
| 转人工阈值 | 默认0.5（可配置） |
| 流式输出 | WebSocket推送，首字延迟<2秒 |

---

## 八、页面清单

详见 `docs/06-prototype/` 系列文档

| 编号 | 页面 | 所属端 | 布局 |
|------|------|--------|------|
| P01 | 登录页 | 共用 | 居中卡片 |
| P02 | 管理后台概览 | Dashboard | 侧边栏+内容 |
| P03 | Agent列表 | Dashboard | 侧边栏+内容 |
| P04 | Agent创建/编辑 | Dashboard | 侧边栏+内容 |
| P05 | 知识库列表 | Dashboard | 侧边栏+内容 |
| P06 | 知识库详情 | Dashboard | 侧边栏+内容 |
| P07 | 对话记录列表 | Dashboard | 侧边栏+内容 |
| P08 | 对话详情 | Dashboard | 侧边栏+内容 |
| P09 | 客服工作台 | Operator | 三栏全屏 |
| P10 | Chat Widget | Widget | 悬浮窗口400×600 |

---

## 九、文档交叉引用

| 主题 | 参考文档 |
|------|---------|
| 竞品分析与差异化 | `docs/01-market-research/`, `docs/02-feature-analysis/` |
| 业务流程与数据模型 | `docs/03-business-modeling/` |
| 交互设计与用户旅程 | `docs/04-interaction-design/` |
| AI Agent能力设计 | `docs/05-agent-design/` |
| 页面原型 | `docs/06-prototype/` |
| 用户故事 | `docs/07-prd/user-stories.md` |
| 验收标准 | `docs/07-prd/acceptance-criteria.md` |
| 非功能需求 | `docs/07-prd/non-functional-requirements.md` |
