import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useCallback, useMemo } from 'react'
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from './ai-elements/conversation'
import {
  Message,
  MessageContent,
  MessageResponse,
} from './ai-elements/message'
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from './ai-elements/reasoning'
import { Shimmer } from './ai-elements/shimmer'
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
  type ToolPart,
} from './ai-elements/tool'
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from './ai-elements/prompt-input'
import { Button } from './ui/button'
import { BotIcon, CodeIcon, RotateCcwIcon, Trash2Icon } from 'lucide-react'
import type { Runtime } from '../App'

const RUNTIME_META: Record<Runtime, { title: string; description: string; placeholder: string; footer: string }> = {
  claude: {
    title: 'Claude Agent 就绪',
    description: '通过 ACP 协议连接本地 Claude Code，输入消息开始对话。',
    placeholder: '向 Claude 发送消息... (Enter 发送，Shift+Enter 换行)',
    footer: 'Claude Code · ACP 协议 · 本地运行',
  },
  opencode: {
    title: 'OpenCode Agent 就绪',
    description: '通过 ACP 协议连接本地 OpenCode，输入消息开始对话。',
    placeholder: '向 OpenCode 发送消息... (Enter 发送，Shift+Enter 换行)',
    footer: 'OpenCode · ACP 协议 · 本地运行',
  },
}

interface ChatProps {
  runtime: Runtime
}

export const Chat = ({ runtime }: ChatProps) => {
  const transport = useMemo(
    () => new DefaultChatTransport({ api: '/api/chat', body: { runtime } }),
    [runtime]
  )

  const { messages, sendMessage, status, stop, setMessages, regenerate, error, clearError } =
    useChat({ transport })

  const isLoading = status === 'submitted' || status === 'streaming'
  const meta = RUNTIME_META[runtime]

  const handleSubmit = useCallback(
    async (message: PromptInputMessage) => {
      const text = message.text?.trim()
      if (!text) return
      await sendMessage({ text })
    },
    [sendMessage]
  )

  const handleClear = useCallback(() => {
    setMessages([])
    clearError()
  }, [setMessages, clearError])

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <Conversation className="flex-1">
        <ConversationContent>
          {messages.length === 0 && (
            <ConversationEmptyState
              icon={runtime === 'opencode'
                ? <CodeIcon className="size-10" />
                : <BotIcon className="size-10" />
              }
              title={meta.title}
              description={meta.description}
            />
          )}
          {messages.map((message) => (
            <Message from={message.role} key={message.id}>
              <MessageContent>
                {message.parts?.map((part, i) => {
                  if (part.type === 'reasoning') {
                    return (
                      <Reasoning key={i} isStreaming={isLoading && i === (message.parts?.length ?? 0) - 1}>
                        <ReasoningTrigger />
                        <ReasoningContent>{part.text}</ReasoningContent>
                      </Reasoning>
                    )
                  }

                  if (part.type === 'text') {
                    return part.text
                      ? <MessageResponse key={i}>{part.text}</MessageResponse>
                      : null
                  }

                  if (part.type === 'dynamic-tool' || (part.type as string).startsWith('tool-')) {
                    const acp = part as unknown as ToolPart & { toolCallId: string }
                    const raw = part as Record<string, unknown>

                    // Tool name: prefer explicit toolName field (OpenCode), then extract from
                    // toolCallId Claude-Code style ("Bash_0" → "Bash"), then fall back to
                    // stripping the "tool-" prefix from part.type ("tool-bash" → "bash")
                    const toolName: string =
                      (raw['toolName'] as string | undefined)
                      || acp.toolCallId.replace(/_\d+$/, '').replace(/^call_function_[a-z0-9]+$/i, '')
                      || (part.type as string).replace(/^tool-/, '')
                      || acp.toolCallId

                    // ACP marks non-zero exit codes as output-error; treat as completed when
                    // there is any output (string or object) and no explicit errorText
                    const hasOutput = raw['output'] != null && raw['output'] !== ''
                    const displayState: ToolPart['state'] =
                      (acp.state as string) === 'output-error' && hasOutput && !raw['errorText']
                        ? 'output-available'
                        : acp.state

                    // OpenCode wraps output as { output: string, metadata: {...} }
                    // Unwrap to get the plain text; fall back to raw value for other runtimes
                    const rawOutput = raw['output']
                    const normalizedOutput = (() => {
                      if (rawOutput && typeof rawOutput === 'object' && !Array.isArray(rawOutput)) {
                        const o = rawOutput as Record<string, unknown>
                        if (typeof o['output'] === 'string') return o['output']
                      }
                      return rawOutput as ToolPart['output']
                    })()

                    return (
                      <Tool key={acp.toolCallId}>
                        <ToolHeader
                          type="dynamic-tool"
                          state={displayState}
                          toolName={toolName}
                        />
                        <ToolContent>
                          {acp.input !== undefined && (
                            <ToolInput input={acp.input} />
                          )}
                          <ToolOutput
                            output={normalizedOutput}
                            errorText={acp.errorText}
                          />
                        </ToolContent>
                      </Tool>
                    )
                  }

                  return null
                }) ?? null}
              </MessageContent>
            </Message>
          ))}

          {status === 'submitted' && (
            <Message from="assistant">
              <MessageContent>
                <Shimmer>正在思考中...</Shimmer>
              </MessageContent>
            </Message>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-destructive text-sm">
              <span className="font-medium">错误：</span>
              <span className="flex-1 truncate">{error.message}</span>
              <button
                onClick={() => regenerate()}
                className="flex items-center gap-1 text-xs underline hover:no-underline"
              >
                <RotateCcwIcon className="size-3" />
                重试
              </button>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="shrink-0 border-t p-4">
        <PromptInput
          onSubmit={handleSubmit}
          className="rounded-xl"
        >
          <PromptInputTextarea
            placeholder={meta.placeholder}
            className="min-h-12 max-h-48"
            disabled={isLoading}
          />
          <PromptInputFooter className="p-2">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={handleClear}
              disabled={messages.length === 0}
              title="清空对话"
              className="size-8"
            >
              <Trash2Icon className="size-4" />
            </Button>
            <PromptInputSubmit
              status={status}
              onStop={stop}
              className="ml-auto"
            />
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-2 text-center text-muted-foreground text-xs">
          {meta.footer}
        </p>
      </div>
    </div>
  )
}
