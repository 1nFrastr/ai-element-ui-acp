import { useState } from 'react'
import { Chat } from './components/Chat'
import { TooltipProvider } from './components/ui/tooltip'
import { BotIcon } from 'lucide-react'
import { Button } from './components/ui/button'

export type Runtime = 'claude' | 'opencode'

const RUNTIME_OPTIONS: { value: Runtime; label: string; desc: string }[] = [
  { value: 'claude',   label: 'Claude Code', desc: 'claude-agent-acp' },
  { value: 'opencode', label: 'OpenCode',    desc: 'opencode acp'     },
]

function App() {
  const [runtime, setRuntime] = useState<Runtime>('claude')

  return (
    <TooltipProvider>
      <div className="flex h-screen flex-col bg-background">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary">
              <BotIcon className="size-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-semibold text-sm">Agent Chat</h1>
              <p className="text-muted-foreground text-xs">via ACP</p>
            </div>
          </div>

          <div className="ml-4 flex items-center gap-1 rounded-lg border p-1">
            {RUNTIME_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                size="sm"
                variant={runtime === opt.value ? 'default' : 'ghost'}
                className="h-7 px-3 text-xs"
                onClick={() => setRuntime(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-muted-foreground text-xs sm:block">
              {RUNTIME_OPTIONS.find((o) => o.value === runtime)?.desc}
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-0.5 text-green-700 text-xs dark:bg-green-950 dark:text-green-400">
              <span className="size-1.5 rounded-full bg-green-500" />
              Connected
            </span>
          </div>
        </header>

        <Chat key={runtime} runtime={runtime} />
      </div>
    </TooltipProvider>
  )
}

export default App
