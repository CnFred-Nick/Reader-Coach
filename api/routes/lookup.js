// Follow Me · /api/lookup
// 代理 dictionaryapi.dev 的免费英语词典 API，提供：
//   - IPA 音标（美/英）
//   - 发音 MP3 URL
//   - 多义项（按词性分组）
//   - 例句
//   - 同义词
// 服务端 LRU 缓存（10000 条）+ HTTP 缓存头，减少对上游的请求

const router    = require('express').Router();
const rateLimit = require('express-rate-limit');

// 词典查询限流：每 IP 每分钟 120 次
router.use(rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { error: '查询太频繁，请稍后再试' },
}));

// ── 极简 LRU 缓存 ──────────────────────────────────────
class LRU {
  constructor(max = 10000) { this.max = max; this.map = new Map(); }
  get(key) {
    if (!this.map.has(key)) return undefined;
    const v = this.map.get(key);
    this.map.delete(key); this.map.set(key, v);
    return v;
  }
  set(key, val) {
    if (this.map.has(key)) this.map.delete(key);
    else if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value);
    this.map.set(key, val);
  }
  has(key) { return this.map.has(key); }
}
const cache = new LRU(10000);

// 上游：dictionaryapi.dev
const UPSTREAM = 'https://api.dictionaryapi.dev/api/v2/entries/en/';

// ── 整理响应：抽取我们需要的字段，压缩体积 ───────────
function trimEntry(arr) {
  if (!Array.isArray(arr) || !arr.length) return null;
  const first = arr[0];

  // 音标 + 音频（优先美音）
  let phonetic = first.phonetic || '';
  let audioUS = '', audioUK = '', audioAny = '';
  (first.phonetics || []).forEach(p => {
    if (p.text && !phonetic) phonetic = p.text;
    if (!p.audio) return;
    if (/-us\.mp3$/i.test(p.audio))      { if (!audioUS) audioUS = p.audio; }
    else if (/-uk\.mp3$/i.test(p.audio)) { if (!audioUK) audioUK = p.audio; }
    else if (!audioAny) audioAny = p.audio;
  });

  // 多义项 - 限制条目数避免数据过大
  const meanings = (first.meanings || []).slice(0, 5).map(m => ({
    pos: m.partOfSpeech || '',
    defs: (m.definitions || []).slice(0, 3).map(d => ({
      def: d.definition || '',
      ex:  d.example   || '',
      syn: (d.synonyms || []).slice(0, 6),
    })),
    syn: (m.synonyms || []).slice(0, 6),
    ant: (m.antonyms || []).slice(0, 6),
  }));

  return {
    word: first.word,
    phonetic,
    audioUS, audioUK,
    audio: audioUS || audioUK || audioAny,
    meanings,
    sourceUrls: first.sourceUrls || [],
  };
}

// ── 路由 ──────────────────────────────────────────────
router.get('/', async (req, res) => {
  const raw = String(req.query.word || '').trim().toLowerCase();
  if (!raw) return res.status(400).json({ error: '缺少 word 参数' });
  if (!/^[a-z'\-]{1,40}$/.test(raw)) {
    return res.status(400).json({ error: 'word 格式不合法' });
  }

  // 缓存命中
  if (cache.has(raw)) {
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('X-Cache', 'HIT');
    return res.json(cache.get(raw));
  }

  try {
    const upstream = await fetch(UPSTREAM + encodeURIComponent(raw), {
      headers: { 'User-Agent': 'Follow-Me/1.0' },
      signal: AbortSignal.timeout(6000),
    });

    if (upstream.status === 404) {
      const notFound = { word: raw, notFound: true };
      cache.set(raw, notFound);
      res.set('Cache-Control', 'public, max-age=3600');
      return res.status(404).json(notFound);
    }
    if (!upstream.ok) {
      return res.status(502).json({ error: `upstream ${upstream.status}` });
    }

    const data = await upstream.json();
    const trimmed = trimEntry(data);
    if (!trimmed) {
      return res.status(404).json({ word: raw, notFound: true });
    }

    cache.set(raw, trimmed);
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('X-Cache', 'MISS');
    res.json(trimmed);

  } catch (err) {
    console.error('[Lookup] error for', raw, ':', err.message);
    res.status(502).json({ error: '上游词典暂时不可用' });
  }
});

module.exports = router;
