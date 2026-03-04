import cors from 'cors';
import express from 'express';
import { streamText, convertToModelMessages, type UIMessage } from 'ai';
import { createACPProvider } from '@mcpc-tech/acp-ai-provider';

const app = express();
const PORT = 3001;

type Runtime = 'claude' | 'opencode';

const RUNTIME_CONFIGS: Record<Runtime, { command: string; args: string[]; label: string }> = {
  claude:   { command: 'claude-agent-acp', args: [],       label: 'Claude Code' },
  opencode: { command: 'opencode',         args: ['acp'],  label: 'OpenCode'    },
};

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', runtimes: Object.keys(RUNTIME_CONFIGS) });
});

function getACPModel(runtime: Runtime) {
  const { command, args } = RUNTIME_CONFIGS[runtime];
  const provider = createACPProvider({
    command,
    args,
    session: {
      cwd: process.cwd(),
      mcpServers: [],
    },
  });
  return provider.languageModel();
}

app.post('/api/chat', async (req, res) => {
  const { messages, runtime }: { messages: UIMessage[]; runtime?: string } = req.body;

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: 'Invalid messages format' });
    return;
  }

  const activeRuntime: Runtime = (runtime && runtime in RUNTIME_CONFIGS)
    ? (runtime as Runtime)
    : 'claude';
  const { label } = RUNTIME_CONFIGS[activeRuntime];

  try {
    const model = getACPModel(activeRuntime);

    console.log(`[ACP:${label}] Processing ${messages.length} messages...`);

    const modelMessages = await convertToModelMessages(messages);
    const result = streamText({
      model,
      messages: modelMessages,
      onFinish: ({ text, usage }) => {
        console.log(`[ACP:${label}] Done. chars: ${text.length}, tokens: ${JSON.stringify(usage)}`);
      },
    });

    result.pipeUIMessageStreamToResponse(res);
  } catch (error) {
    console.error(`[ACP:${label}] Error:`, error);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Failed to process request',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Agent Chat Backend on http://localhost:${PORT}`);
  console.log(`📡 Runtimes: Claude Code (claude-agent-acp) | OpenCode (opencode acp)`);
});
