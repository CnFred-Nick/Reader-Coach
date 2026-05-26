const router    = require('express').Router();
const rateLimit = require('express-rate-limit');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

// TTS 专项限流：每 IP 每分钟 30 次
router.use(rateLimit({
  windowMs: 60 * 1000,
  max: 30,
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

// ── 路由处理 ────────────────────────────────────────────
router.post('/', validate, async (req, res) => {
  const { text, voice = DEFAULT_VOICE, speed = 1.0 } = req.body;

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate: toRateStr(speed) });

    res.set('Content-Type', 'audio/mpeg');
    res.set('Cache-Control', 'no-store');
    audioStream.pipe(res);
    audioStream.on('error', (err) => {
      console.error('[TTS] stream error:', err.message);
      if (!res.headersSent) res.status(502).json({ error: 'TTS 流式传输失败' });
    });
  } catch (err) {
    console.error('[TTS] Edge error:', err.message);
    if (!res.headersSent) res.status(502).json({ error: 'TTS 服务暂时不可用' });
  }
});

module.exports = router;
