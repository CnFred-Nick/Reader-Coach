require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const rateLimit = require('express-rate-limit');
const path      = require('path');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── 中间件 ──────────────────────────────────────────────
app.use(express.json({ limit: '50kb' }));
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }));

// 全局限流：每 IP 每分钟 200 次（查词会高频触发）
app.use('/api', rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '请求太频繁，请稍后再试' },
}));

// ── API 路由 ────────────────────────────────────────────
app.use('/api/tts',     require('./routes/tts'));
app.use('/api/extract', require('./routes/extract'));
app.use('/api/lookup',  require('./routes/lookup'));
app.use('/api/health',  require('./routes/health'));

// ── 静态文件（前端）─────────────────────────────────────
// 后端同时托管前端，只需启动一个进程
app.use(express.static(path.join(__dirname, '..')));

// ── 启动 ────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\nFollow Me API running at http://localhost:${PORT}`);
  console.log(`Open the app: http://localhost:${PORT}/App.html\n`);
});
