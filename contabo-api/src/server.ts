import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

dotenv.config();

import healthRouter    from './routes/health';
import variantsRouter  from './routes/variants';
import analyzeRouter   from './routes/analyze';
import analysesRouter  from './routes/analyses';
import rnaRouter       from './routes/rna';
import pharmcatRouter  from './routes/pharmcat';
import { requireApiKey } from './middleware/auth';

const app  = express();
const PORT = parseInt(process.env.PORT || '3002');

// ── Security & parsing middleware ──────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? (process.env.ALLOWED_ORIGINS || 'https://your-vercel-domain.vercel.app').split(',').map(s => s.trim())
    : '*',
  methods: ['GET', 'POST'],
}));
app.use(compression());
app.use(express.json({ limit: '100mb' }));
app.use(express.text({ limit: '100mb' })); // for compact variant format
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Rate limiting ──────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
  max:      parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Too many requests, please slow down' },
});
app.use('/api', limiter);

// ── Public route (no auth) ─────────────────────────────────────
app.use('/api/health', healthRouter);

// ── Protected routes (require API key) ────────────────────────
app.use('/api/variants',     requireApiKey, variantsRouter);
app.use('/api/analyze',      requireApiKey, analyzeRouter);
app.use('/api/analyses',     requireApiKey, analysesRouter);
app.use('/api/rna-analyses', requireApiKey, rnaRouter);
app.use('/api/pharmcat',     requireApiKey, pharmcatRouter);

// ── 404 handler ───────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error handler ─────────────────────────────────────────────
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start server ──────────────────────────────────────────────
const server = app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   4DNA Variant API — Running           ║
║   http://localhost:${PORT}               ║
║   Environment: ${process.env.NODE_ENV || 'development'}            ║
╚════════════════════════════════════════╝
  `);
  console.log('Endpoints:');
  console.log(`  GET  http://localhost:${PORT}/api/health`);
  console.log(`  GET  http://localhost:${PORT}/api/variants/:rsid`);
  console.log(`  POST http://localhost:${PORT}/api/variants/batch`);
  console.log(`  POST http://localhost:${PORT}/api/analyze`);
  console.log(`  POST http://localhost:${PORT}/api/rna-analyses`);
  console.log(`  GET  http://localhost:${PORT}/api/rna-analyses/:userId`);
});

// Increase timeouts for large requests (1M variants)
server.timeout = 600_000; // 10 minutes
server.keepAliveTimeout = 65_000; // 65 seconds
server.headersTimeout = 66_000; // 66 seconds

export default app;
