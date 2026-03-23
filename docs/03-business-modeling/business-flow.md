# 核心业务流程图

> 最后更新：2026-03-19

---

## 一、业务流程总览

FlowDesk AI MVP涉及4条核心业务流程：

| 流程 | 触发角色 | 核心路径 |
|------|---------|---------|
| 对话流程 | 访客 | 访客提问 → AI检索知识库 → 生成回答 → 流式返回 |
| 人机协同流程 | AI/客服 | AI置信度低 → 转人工 → 客服接管 → 对话继续 |
| 知识库管理流程 | 管理员 | 上传文档 → 自动解析 → 分段 → 向量化 → 可检索 |
| 系统配置流程 | 管理员 | 创建Agent → 配置Prompt → 绑定知识库 → 获取嵌入代码 |

---

## 二、核心对话流程

这是产品最核心的业务流程，描述一次完整的访客对话从发起到结束的全过程。

```mermaid
flowchart TD
    Start([访客打开Chat Widget]) --> SendMsg[访客发送消息]
    SendMsg --> CreateConv{是否已有会话?}
    CreateConv -->|否| NewConv[创建新会话]
    CreateConv -->|是| ExistConv[复用现有会话]
    NewConv --> SaveMsg[保存消息到数据库]
    ExistConv --> SaveMsg

    SaveMsg --> CheckMode{当前会话模式?}
    CheckMode -->|AI处理中| RAG[向量检索知识库]
    CheckMode -->|人工处理中| ToHuman[推送消息给客服]

    RAG --> HasResult{检索到相关知识?}
    HasResult -->|是| BuildPrompt[构建Prompt: 系统提示 + 知识上下文 + 对话历史 + 用户问题]
    HasResult -->|否| BuildPromptNoKB[构建Prompt: 系统提示 + 对话历史 + 用户问题]

    BuildPrompt --> CallLLM[调用DeepSeek API]
    BuildPromptNoKB --> CallLLM

    CallLLM --> StreamResp[流式返回回答]
    StreamResp --> SaveResp[保存AI回复到数据库]
    SaveResp --> CheckConfidence{AI置信度是否足够?}

    CheckConfidence -->|是| ShowResp[推送回答给访客 + 引用来源]
    CheckConfidence -->|否| AutoTransfer[自动转人工]

    ShowResp --> WaitNext[等待访客下一条消息]
    WaitNext -->|访客继续提问| SendMsg
    WaitNext -->|访客离开/超时| EndConv([会话结束])

    AutoTransfer --> NotifyOp[通知客服有新对话待接入]
    ToHuman --> OpReply[客服回复]
    NotifyOp --> OpTakeOver[客服点击接管]
    OpTakeOver --> OpReply
    OpReply --> SaveOpMsg[保存客服消息]
    SaveOpMsg --> PushToVisitor[推送给访客]
    PushToVisitor --> WaitNext
```

---

## 三、人机协同流程

描述AI与人工客服之间的协同转换过程。

```mermaid
flowchart TD
    AIMode([AI处理模式]) --> Trigger{转人工触发条件}

    Trigger -->|AI置信度低于阈值| Auto[自动转人工]
    Trigger -->|访客主动要求| UserReq[访客点击转人工]
    Trigger -->|敏感话题检测| Sensitive[系统自动识别]

    Auto --> ChangeStatus[会话状态变更为: 待接入]
    UserReq --> ChangeStatus
    Sensitive --> ChangeStatus

    ChangeStatus --> Notify[WebSocket通知所有在线客服]
    Notify --> OpList[会话出现在客服工作台-待接入列表]
    OpList --> OpClick[客服点击接管]

    OpClick --> AssignOp[会话绑定到该客服]
    AssignOp --> StatusChange[会话状态变更为: 人工处理中]
    StatusChange --> LoadContext[加载完整对话上下文]

    LoadContext --> OpView[客服查看: AI对话历史 + 知识检索结果]
    OpView --> AISuggest[AI实时生成回答建议]

    AISuggest --> OpDecide{客服决策}
    OpDecide -->|采用AI建议| UseSuggest[一键发送AI建议]
    OpDecide -->|手动回复| ManualReply[客服手动输入回复]
    OpDecide -->|归还给AI| ReturnAI[会话状态变更为: AI处理中]

    UseSuggest --> ContinueHuman[继续人工对话]
    ManualReply --> ContinueHuman
    ReturnAI --> AIMode

    ContinueHuman --> Resolve{问题是否解决?}
    Resolve -->|是| CloseConv[客服关闭会话]
    Resolve -->|否| OpView

    CloseConv --> StatusEnd[会话状态变更为: 已结束]
    StatusEnd --> Archive([归档到历史记录])
```

### 会话状态机

```mermaid
stateDiagram-v2
    [*] --> AI_Processing: 访客发起对话
    AI_Processing --> Pending_Human: AI转人工(自动/手动)
    Pending_Human --> Human_Processing: 客服接管
    Human_Processing --> AI_Processing: 客服归还给AI
    Human_Processing --> Closed: 客服关闭会话
    AI_Processing --> Closed: 访客离开/超时
    Closed --> [*]
```

| 状态 | 英文标识 | 说明 |
|------|---------|------|
| AI处理中 | `ai_processing` | AI自动回复模式 |
| 待接入 | `pending_human` | 已转人工，等待客服接管 |
| 人工处理中 | `human_processing` | 客服已接管，人工回复 |
| 已结束 | `closed` | 会话已关闭 |

---

## 四、知识库管理流程

描述从文档上传到可被RAG检索的完整处理链路。

```mermaid
flowchart TD
    Upload([管理员上传文档]) --> Validate{文件校验}

    Validate -->|格式不支持| Reject[返回错误提示]
    Validate -->|超过大小限制| Reject
    Validate -->|通过| SaveFile[保存原始文件]

    SaveFile --> CreateDoc[创建Document记录: processing状态]
    CreateDoc --> Parse[解析文件内容]

    Parse -->|PDF| PDFParse[PDF文本提取]
    Parse -->|TXT| TXTParse[直接读取文本]
    Parse -->|Markdown| MDParse[Markdown解析为纯文本]

    PDFParse --> Split[文本分段]
    TXTParse --> Split
    MDParse --> Split

    Split --> CreateChunks[创建Chunk记录: 每段独立存储]
    CreateChunks --> Embedding[调用Embedding模型向量化]
    Embedding --> StoreVector[存入向量数据库ChromaDB]
    StoreVector --> UpdateStatus[更新Document状态为: ready]
    UpdateStatus --> Done([文档可被检索])

    Embedding -->|失败| RetryEmbed{重试次数?}
    RetryEmbed -->|未超限| Embedding
    RetryEmbed -->|已超限| FailStatus[更新Document状态为: failed]
```

### 文档状态机

```mermaid
stateDiagram-v2
    [*] --> Uploading: 开始上传
    Uploading --> Processing: 上传完成
    Processing --> Ready: 解析+向量化完成
    Processing --> Failed: 处理失败
    Failed --> Processing: 重新处理
    Ready --> [*]
```

| 状态 | 英文标识 | 说明 |
|------|---------|------|
| 上传中 | `uploading` | 文件正在上传 |
| 处理中 | `processing` | 正在解析、分段、向量化 |
| 就绪 | `ready` | 可被RAG检索使用 |
| 失败 | `failed` | 处理出错，可重试 |

---

## 五、系统配置流程

描述管理员首次配置系统到可用的全过程。

```mermaid
flowchart TD
    Login([管理员登录]) --> CreateAgent[创建/编辑AI Agent]
    CreateAgent --> ConfigPrompt[配置System Prompt]
    ConfigPrompt --> ConfigModel[选择LLM模型: DeepSeek/通义千问]
    ConfigModel --> ConfigParams[设置参数: 温度/转人工阈值]

    ConfigParams --> UploadKB[上传知识库文档]
    UploadKB --> WaitProcess[等待文档处理完成]
    WaitProcess --> TestChat[在后台测试对话效果]

    TestChat --> Satisfied{效果满意?}
    Satisfied -->|否| AdjustPrompt[调整Prompt/补充文档]
    AdjustPrompt --> TestChat
    Satisfied -->|是| GetCode[获取Widget嵌入代码]
    GetCode --> EmbedCode[将JS代码粘贴到网站]
    EmbedCode --> Live([系统上线运行])
```
