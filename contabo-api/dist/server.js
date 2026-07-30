"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const compression_1 = __importDefault(require("compression"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const health_1 = __importDefault(require("./routes/health"));
const variants_1 = __importDefault(require("./routes/variants"));
const analyze_1 = __importDefault(require("./routes/analyze"));
const analyses_1 = __importDefault(require("./routes/analyses"));
const auth_1 = require("./middleware/auth");
const app = (0, express_1.default)();
const PORT = parseInt(process.env.PORT || '3002');
// ── Security & parsing middleware ──────────────────────────────
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.NODE_ENV === 'production'
        ? (process.env.ALLOWED_ORIGINS || 'https://your-vercel-domain.vercel.app').split(',').map(s => s.trim())
        : '*',
    methods: ['GET', 'POST'],
}));
app.use((0, compression_1.default)());
app.use(express_1.default.json({ limit: '100mb' }));
app.use(express_1.default.text({ limit: '100mb' })); // for compact variant format
app.use((0, morgan_1.default)(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
// ── Rate limiting ──────────────────────────────────────────────
const limiter = (0, express_rate_limit_1.default)({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please slow down' },
});
app.use('/api', limiter);
// ── Public route (no auth) ─────────────────────────────────────
app.use('/api/health', health_1.default);
// ── Protected routes (require API key) ────────────────────────
app.use('/api/variants', auth_1.requireApiKey, variants_1.default);
app.use('/api/analyze', auth_1.requireApiKey, analyze_1.default);
app.use('/api/analyses', auth_1.requireApiKey, analyses_1.default);
// ── 404 handler ───────────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
});
// ── Error handler ─────────────────────────────────────────────
app.use((err, _req, res, _next) => {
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
});
// Increase timeouts for large requests (1M variants)
server.timeout = 600000; // 10 minutes
server.keepAliveTimeout = 65000; // 65 seconds
server.headersTimeout = 66000; // 66 seconds
exports.default = app;
//# sourceMappingURL=server.js.map