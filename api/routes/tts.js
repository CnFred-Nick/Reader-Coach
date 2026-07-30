const router    = require('express').Router();
const rateLimit = require('express-rate-limit');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

// TTS 专项限流：每 IP 每分钟 60 次（足以支撑长文 + 预加载）
router.use(rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { error: 'TTS 请求太频繁，请稍后再试' },
}));

// ── 合法音色白名单（Edge Neural 英文音色）────────────────
const ALLOWED_VOICES = new Set([
  'en-US-JennyNeural',
  'en-US-AriaNeural',
  'en-US-GuyNeural',
  'en-US-DavisNeural',
  'en-GB-SoniaNeural',
  'en-GB-RyanNeural',
  'en-AU-NatashaNeural',
]);
const DEFAULT_VOICE = 'en-US-JennyNeural';

// ── 输入校验 ────────────────────────────────────────────
function validate(req, res, next) {
  const { text, voice, speed } = req.body;
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: '缺少 text 字段' });
  }
  if (text.length > 4096) {
    return res.status(400).json({ error: '文本过长，单次最多 4096 字符' });
  }
  if (speed !== undefined) {
    const s = parseFloat(speed);
    if (isNaN(s) || s < 0.5 || s > 2.0) {
      return res.status(400).json({ error: 'speed 范围 0.5–2.0' });
    }
  }
  if (voice && !ALLOWED_VOICES.has(voice)) {
    return res.status(400).json({ error: '不支持的音色' });
  }
  next();
}

// ── speed (0.5–2.0) 转 Edge prosody rate 百分比字符串 ───
function toRateStr(speed) {
  const pct = Math.round((parseFloat(speed) - 1.0) * 100);
  return (pct >= 0 ? '+' : '') + pct + '%';
}

// ── 单次合成：缓冲整段音频后返回 buffer ──────────────────
// 解决长文章下 Edge TTS 截断/降级问题：
//   1) 完整缓冲，可校验最小尺寸
//   2) 超时保护
//   3) 内部失败立刻抛错，便于上层重试
function synthOnce(text, voice, speed, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    let tts;
    let timer;
    const chunks = [];
    let settled = false;

    const finish = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { tts && tts.close && tts.close(); } catch {}
      fn(val);
    };

    timer = setTimeout(() => finish(reject, new Error('TTS timeout')), timeoutMs);

    (async () => {
      try {
        tts = new MsEdgeTTS();
        await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
        const { audioStream } = tts.toStream(text, { rate: toRateStr(speed) });
        audioStream.on('data',  (c) => chunks.push(c));
        audioStream.on('end',   ()  => finish(resolve, Buffer.concat(chunks)));
        audioStream.on('error', (e) => finish(reject, e));
      } catch (e) { finish(reject, e); }
    })();
  });
}

// 估算最小合理音频字节（按字符长度大致估）
//   英文 24kHz 96kbps MP3 大约 12KB/秒
//   英文阅读约 16 字符/秒（包含空格）
//   保守取下限 60% → 12000 * (text.length / 16) * 0.6 / 1000
function minReasonableBytes(text) {
  const seconds = Math.max(0.4, text.length / 16);
  return Math.floor(seconds * 12000 * 0.4);   // 给 40% 下限
}

function looksLikeMp3(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return false;
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true; // ID3
  return buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;                    // MPEG frame sync
}

// ── 路由处理：含重试 ────────────────────────────────────
router.post('/', validate, async (req, res) => {
  const { text, voice = DEFAULT_VOICE, speed = 1.0 } = req.body;
  const minBytes = minReasonableBytes(text);

  const MAX_ATTEMPTS = 3;
  let lastErr;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const buf = await synthOnce(text, voice, speed);
      if (buf.length < minBytes) {
        throw new Error(`audio too small (${buf.length} < ${minBytes})`);
      }
      if (!looksLikeMp3(buf)) {
        throw new Error('invalid mp3 payload');
      }
      // 客户端可能中途取消（abort），写入前再检查一次
      if (req.aborted) return;
      res.set('Content-Type', 'audio/mpeg');
      res.set('Content-Length', buf.length);
      res.set('Cache-Control', 'no-store');
      return res.send(buf);
    } catch (err) {
      lastErr = err;
      console.warn(`[TTS] attempt ${attempt}/${MAX_ATTEMPTS} failed: ${err.message}`);
      // 指数退避：200ms / 500ms
      if (attempt < MAX_ATTEMPTS) {
        await new Promise(r => setTimeout(r, 200 * attempt + Math.random() * 200));
      }
    }
  }

  console.error('[TTS] all attempts failed:', lastErr && lastErr.message);
  if (!res.headersSent) {
    res.status(502).json({ error: 'TTS 暂时不稳定，请稍后再试或换一段播放' });
  }
});

module.exports = router;
