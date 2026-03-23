# 产品信息架构图

> 最后更新：2026-03-19

---

## 一、产品端概览

FlowDesk AI 包含3个独立的前端应用入口：

| 应用 | 用户 | 访问方式 | 核心功能 |
|------|------|---------|---------|
| 管理后台（Dashboard） | 管理员 | 独立页面，登录后访问 | Agent配置、知识库管理、数据统计、用户管理 |
| 客服工作台（Operator Console） | 客服人员 | 独立页面，登录后访问 | 对话接管、消息回复、AI建议查看 |
| 访客聊天组件（Chat Widget） | 终端访客 | 嵌入第三方网站的浮窗 | 提问、查看回答、转人工 |

---

## 二、整体信息架构

```
FlowDesk AI
│
├── 管理后台 (Dashboard)
│   ├── 登录页
│   ├── 概览首页
│   │   ├── 今日数据摘要（对话数/解决率/待处理数）
│   │   └── 快速入口（知识库/Agent配置）
│   ├── Agent管理
│   │   ├── Agent列表
│   │   ├── 创建Agent
│   │   └── Agent详情/编辑
│   │       ├── 基本信息（名称/欢迎语）
│   │       ├── AI配置（Prompt/模型/参数）
│   │       ├── 知识库绑定
│   │       └── 嵌入代码获取
│   ├── 知识库管理
│   │   ├── 知识库列表
│   │   ├── 知识库详情
│   │   │   ├── 文档列表
│   │   │   ├── 文档上传
│   │   │   └── 文档详情（分段预览）
│   │   └── 创建知识库
│   ├── 对话记录
│   │   ├── 对话列表（筛选/搜索）
│   │   └── 对话详情（完整消息历史）
│   ├── 数据看板 (P1)
│   │   ├── 对话统计
│   │   └── AI解决率
│   └── 系统设置
│       └── 个人信息
│
├── 客服工作台 (Operator Console)
│   ├── 登录页（与管理后台共用）
│   ├── 工作台主界面（三栏布局）
│   │   ├── 左栏：对话列表
│   │   │   ├── 待接入（pending_human）
│   │   │   ├── 处理中（human_processing）
│   │   │   └── AI处理中（ai_processing，仅查看）
│   │   ├── 中栏：对话窗口
│   │   │   ├── 消息流（含AI/访客/客服消息）
│   │   │   ├── 消息输入框
│   │   │   └── 操作栏（接管/归还AI/关闭）
│   │   └── 右栏：辅助面板
│   │       ├── 访客信息
│   │       ├── AI建议
│   │       └── 对话上下文摘要
│   └── 历史对话查看
│
└── 访客聊天组件 (Chat Widget)
    ├── 悬浮气泡（收起状态）
    └── 聊天窗口（展开状态）
        ├── 头部（Agent名称/状态指示）
        ├── 消息区域
        │   ├── 欢迎消息
        │   ├── AI回复（含流式输出动画）
        │   ├── 引用来源（可折叠）
        │   ├── 客服回复
        │   └── 系统消息（"正在转接人工..."）
        ├── 输入区域（文本框+发送按钮）
        └── 底栏（Powered by FlowDesk AI）
```

---

## 三、页面层级关系

```mermaid
graph TD
    subgraph dashboard [管理后台]
        DashLogin[登录页] --> DashHome[概览首页]
        DashHome --> AgentList[Agent列表]
        DashHome --> KBList[知识库列表]
        DashHome --> ConvHistory[对话记录]
        DashHome --> Settings[系统设置]

        AgentList --> AgentCreate[创建Agent]
        AgentList --> AgentDetail[Agent详情/编辑]
        AgentDetail --> WidgetCode[嵌入代码]

        KBList --> KBCreate[创建知识库]
        KBList --> KBDetail[知识库详情]
        KBDetail --> DocUpload[文档上传]
        KBDetail --> DocDetail[文档详情]

        ConvHistory --> ConvDetail[对话详情]
    end

    subgraph operator [客服工作台]
        OpLogin[登录页] --> OpMain[工作台主界面]
        OpMain --> OpConvList[对话列表-左栏]
        OpMain --> OpChat[对话窗口-中栏]
        OpMain --> OpPanel[辅助面板-右栏]
    end

    subgraph widget [访客聊天组件]
        Bubble[悬浮气泡] --> ChatWindow[聊天窗口]
    end
```

---

## 四、页面清单与优先级

| 编号 | 页面 | 所属端 | 优先级 | 说明 |
|------|------|--------|--------|------|
| P01 | 登录页 | 共用 | P0 | 管理员和客服共用入口 |
| P02 | 管理后台概览 | Dashboard | P0 | 快速了解系统状态 |
| P03 | Agent列表 | Dashboard | P0 | 查看/管理所有Agent |
| P04 | Agent创建/编辑 | Dashboard | P0 | 配置Prompt/模型/参数 |
| P05 | 知识库列表 | Dashboard | P0 | 查看所有知识库 |
| P06 | 知识库详情 | Dashboard | P0 | 文档管理/上传 |
| P07 | 对话记录列表 | Dashboard | P0 | 查看历史对话 |
| P08 | 对话详情 | Dashboard | P0 | 查看完整消息 |
| P09 | 客服工作台 | Operator | P0 | 三栏式对话处理 |
| P10 | Chat Widget | Widget | P0 | 嵌入式聊天组件 |
| P11 | 数据看板 | Dashboard | P1 | 统计图表 |
| P12 | 系统设置 | Dashboard | P1 | 个人信息修改 |

**MVP共需开发10个P0页面 + 2个P1页面。**
