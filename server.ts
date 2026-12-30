import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { performWebsiteAudit } from './server/auditService.ts';
import { generateKeywordContentIdeas } from './server/geminiAudit.ts';
import { UnsafeUrlError } from './server/urlSecurity.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

const auditRequestSchema = z.object({
  url: z.string().min(1, 'Please enter a website URL.').max(2048),
});

const keywordIdeasSchema = z.object({
  keywords: z.array(z.string().min(1).max(120)).min(1).max(15),
  websiteContext: z.string().min(1).max(1000),
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    aiConfigured: Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
  });
});

// Standard JSON endpoint for website audit
app.post('/api/audit', async (req, res) => {
  const parsed = auditRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid URL payload.' });
    return;
  }

  try {
    const result = await performWebsiteAudit(parsed.data.url);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to audit the requested URL.';
    const status = err instanceof UnsafeUrlError ? 400 : 502;
    res.status(status).json({ error: message });
  }
});

// SSE streaming endpoint for real-time stage progress
app.post('/api/audit/stream', async (req, res) => {
  const parsed = auditRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid URL payload.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const sendEvent = (payload: Record<string, unknown>) => {
    if (clientClosed) return;
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const result = await performWebsiteAudit(parsed.data.url, (event) => {
      sendEvent(event as unknown as Record<string, unknown>);
    });
    sendEvent({
      step: 6,
      totalSteps: 6,
      stage: 'Audit Complete',
      detail: 'All checks and insights are ready.',
      status: result.aiStatus === 'completed' ? 'done' : 'warning',
      result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Audit failed unexpectedly.';
    sendEvent({
      step: 1,
      totalSteps: 6,
      stage: 'Audit Stopped',
      detail: message,
      status: 'error',
      error: message,
    });
  } finally {
    if (!clientClosed) {
      res.end();
    }
  }
});

// Generate content piece ideas for selected keywords via Gemini
app.post('/api/keywords/ideas', async (req, res) => {
  const parsed = keywordIdeasSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide between 1 and 15 valid keywords.' });
    return;
  }

  try {
    const ideas = await generateKeywordContentIdeas(
      parsed.data.keywords,
      parsed.data.websiteContext
    );
    res.json({ ideas });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to generate keyword content ideas right now.';
    res.status(502).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Website Audit Pro server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
