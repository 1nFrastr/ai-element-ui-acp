# Agent Chat Client

基于 ACP 协议接入本地 AI Agent 的对话客户端，支持 **Claude Code** 和 **OpenCode** 两种 runtime 自由切换。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vite + React + TypeScript |
| UI 组件 | [AI Elements](https://elements.ai-sdk.dev/) + shadcn/ui + Tailwind CSS |
| 流式通信 | AI SDK v6 `useChat` + `pipeUIMessageStreamToResponse` |
| 后端 | Express.js + Node.js |
| ACP 协议 | `@mcpc-tech/acp-ai-provider` |

## 架构

```
Frontend (Vite :5173)          Backend (Express :3001)
     │                               │
     │  POST /api/chat               │
     │──────────────────────────────>│
     │  { messages, runtime }        │──> claude-agent-acp  (Claude Code)
     │                               │──> opencode acp      (OpenCode)
     │  AI SDK UI Message Stream     │
     │<──────────────────────────────│
     │                               │
```

## 快速开始

### 前提条件

- Node.js 18+
- [Claude Code CLI](https://claude.ai/code)（`claude-agent-acp` 需已安装）
- [OpenCode](https://opencode.ai)（可选，用于切换 OpenCode runtime）

### 安装

```bash
npm run install:all
```

### 启动

```bash
# 同时启动前后端
npm run dev

# 或分别启动
npm run dev:backend   # 后端 :3001
npm run dev:frontend  # 前端 :5173
```

访问 http://localhost:5173

## Runtime 切换

页面顶部提供 **Claude Code / OpenCode** 切换按钮：

- **Claude Code**：通过 `claude-agent-acp` 启动，使用本地 Claude Code CLI
- **OpenCode**：通过 `opencode acp` 启动，使用本地 OpenCode

切换时会自动清空当前对话，避免不同 runtime 消息混用。

## 使用的 AI Elements 组件

- `Conversation` — 可滚动消息容器，自动跟随最新消息
- `Message` — 消息气泡（区分用户/助手样式）
- `MessageResponse` — 支持流式 Markdown 渲染（含代码高亮、数学公式）
- `Reasoning` — 推理过程展开/折叠
- `Tool` / `ToolHeader` / `ToolInput` / `ToolOutput` — 工具调用展示
- `PromptInput` — 输入框（Enter 发送，Shift+Enter 换行）
- `PromptInputSubmit` — 发送/停止按钮
- `Shimmer` — 加载骨架屏动画
