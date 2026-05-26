# Follow Me · Follow Me — 技术规格文档

> 本文档是给 AI 编程助手（Codex / Claude）的实现指南。
> 所有设计决策已定，按此文档实现，不要自行引入额外依赖或改变接口约定。

---

## 0. 项目背景与约束

- **定位**：纯公益英文跟读练习工具，永久免费，无用户账号体系
- **核心功能**：粘贴英文文章 → 自动断句 → 五档难词染色 → 分段 TTS 朗读
- **技术约束**：
  - 前端保持原生 HTML/CSS/JS，不引入 React / Vue 等框架，不引入打包工具
  - 后端极简，只做 TTS 代理，不引入数据库
  - 所有 API Key 只存在后端 `.env`，前端零 Key 暴露

---

## 1. 目录结构

```
reader-coach/
│
├── index.html               # Landing 页（原 Landing.html 重命名）
├── app.html                 # 主应用（现有，已为 V2 Reading Room 风格）
├── app.css                  # 主应用样式（现有）
├── landing.css              # Landing 样式（现有）
│
├── js/
│   ├── dictionary.js        # 现有：TIER_ORDER / TIER_LABEL / TIER_COLOR / lookupTier()
│   ├── reader.js            # 现有：segment / renderArticle / createPlayer 等
│   ├── dict-loader.js       # 新增：按需加载词典 JSON + IndexedDB 缓存
│   └── tts-client.js        # 新增：TTS 请求封装，含降级到 Web Speech
│
├── dict/                    # 静态词典 JSON 文件（由 scripts/build-dict.py 生成）
│   ├── cet4.json
│   ├── cet6.json
│   ├── kaoyan.json
│   ├── ielts.json
│   └── gre.json
│
├── api/                     # 后端（Node.js + Express）
│   ├── package.json
│   ├── server.js            # 入口，Express 初始化
│   ├── .env.example         # 环境变量模板
│   └── routes/
│       ├── tts.js           # POST /api/tts
│       └── health.js        # GET  /api/health
│
└── scripts/
    └── build-dict.py        # 一次性脚本：ECDICT CSV → dict/*.json
```

---

## 2. 词典系统

### 2.1 JSON 格式（dict/*.json）

每个文件是一个扁平对象，key 为小写原形词，value 为词条：

```json
{
  "absorb":    { "pos": "v.",    "gloss": "吸收" },
  "peculiar":  { "pos": "adj.", "gloss": "奇特的；独特的" },
  "clandestine": { "pos": "adj.", "gloss": "秘密的；私下的" }
}
```

字段规范：
- `pos`：词性缩写，取第一个，如 `"v."` `"adj."` `"n."` `"adv."`，不超过 8 字符
- `gloss`：中文释义，取最常用的前 1–2 条，不超过 20 个汉字，多义用 `；` 分隔

### 2.2 build-dict.py（数据处理脚本）

输入：从 https://github.com/skywind3000/ECDICT 下载的 `ecdict.csv`
输出：`dict/cet4.json` 等五个文件

```python
# scripts/build-dict.py
# 用法: python build-dict.py ecdict.csv ./dict/
# 依赖: Python 3.8+，无第三方库

import csv, json, sys, os, re

TIERS = ['cet4', 'cet6', 'kaoyan', 'ielts', 'gre']

# ECDICT tag 字段到我们 tier 的映射
TAG_MAP = {
    'zk':     'cet4',    # 中考（作为 cet4 兜底）
    'gk':     'cet4',    # 高考
    'cet4':   'cet4',
    'cet6':   'cet6',
    'ky':     'kaoyan',  # 考研
    'ielts':  'ielts',
    'toefl':  'ielts',   # 托福并入雅思档
    'gre':    'gre',
}

TIER_PRIORITY = {t: i for i, t in enumerate(TIERS)}  # cet4=0 优先级最高

def clean_gloss(raw):
    """取 translation 字段第一条有效中文释义，去掉英文解释行"""
    lines = re.split(r'[\n\\n]+', raw)
    for line in lines:
        line = line.strip().lstrip('0123456789. ')
        # 跳过纯英文行
        if line and re.search(r'[一-鿿]', line):
            # 截断到 20 汉字
            return line[:30]
    return ''

def clean_pos(raw):
    if not raw:
        return 'n.'
    first = raw.split('/')[0].split(',')[0].strip()
    return first[:8] if first else 'n.'

def main(csv_path, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    result = {t: {} for t in TIERS}

    with open(csv_path, encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            word = row.get('word', '').lower().strip()
            if not word or not word.isascii():
                continue

            tags = row.get('tag', '').lower().split()
            gloss = clean_gloss(row.get('translation', ''))
            pos   = clean_pos(row.get('pos', ''))

            if not gloss:
                continue

            # 找到该词最低档（优先级最高）的 tier
            best_tier = None
            best_pri  = 999
            for tag in tags:
                tier = TAG_MAP.get(tag)
                if tier and TIER_PRIORITY[tier] < best_pri:
                    best_tier = tier
                    best_pri  = TIER_PRIORITY[tier]

            if best_tier and word not in result[best_tier]:
                result[best_tier][word] = {'pos': pos, 'gloss': gloss}

    for tier, data in result.items():
        path = os.path.join(out_dir, f'{tier}.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        print(f'{tier}: {len(data)} 词 → {path}')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else './dict')
```

> **注意**：ECDICT 没有单独的考研（kaoyan）标签，`ky` 对应考研，已在 TAG_MAP 中映射。

---

## 3. 前端模块

### 3.1 dict-loader.js

职责：按需从 `dict/*.json` 加载词典，用 IndexedDB 持久缓存，替换现有的 `dictionary.js` 内嵌词典。

**对外接口（挂在 `window.DictLoader`）：**

```js
window.DictLoader = {
  // 初始化：打开 IndexedDB，版本号用于缓存失效
  async init(version = '1.0'),

  // 预加载指定档位（数组），返回 Promise<void>
  async load(tiers = ['cet4', 'cet6', 'kaoyan', 'ielts', 'gre']),

  // 查词，与现有 window.lookupTier() 签名完全一致
  // 返回 { tier, base, entry } 或 null
  lookup(word),
}
```

**实现骨架：**

```js
// js/dict-loader.js
(() => {
  const DB_NAME    = 'rc-dict';
  const DB_VERSION = 1;           // 升版本号即清空旧缓存
  const DICT_VERSION = '1.0';     // 与词典文件版本绑定，改词典时递增
  const TIERS = ['cet4', 'cet6', 'kaoyan', 'ielts', 'gre'];

  let db = null;
  const loaded = {};   // tier → Map<word, entry>

  // ── IndexedDB helpers ──────────────────────────────────
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = e => {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('tiers')) {
          d.createObjectStore('tiers');   // key = tier name, value = { version, data }
        }
      };
      req.onsuccess = e => resolve(e.target.result);
      req.onerror   = e => reject(e.target.error);
    });
  }

  async function getCached(tier) {
    return new Promise((resolve) => {
      const tx  = db.transaction('tiers', 'readonly');
      const req = tx.objectStore('tiers').get(tier);
      req.onsuccess = e => {
        const rec = e.target.result;
        if (rec && rec.version === DICT_VERSION) resolve(rec.data);
        else resolve(null);
      };
      req.onerror = () => resolve(null);
    });
  }

  async function putCache(tier, data) {
    return new Promise((resolve) => {
      const tx  = db.transaction('tiers', 'readwrite');
      tx.objectStore('tiers').put({ version: DICT_VERSION, data }, tier);
      tx.oncomplete = resolve;
    });
  }

  // ── 核心加载逻辑 ───────────────────────────────────────
  async function loadTier(tier) {
    if (loaded[tier]) return;

    // 1. 尝试 IndexedDB 缓存
    let data = await getCached(tier);

    // 2. 缓存未命中 → fetch JSON
    if (!data) {
      const res = await fetch(`/dict/${tier}.json`);
      if (!res.ok) throw new Error(`Dict fetch failed: ${tier}`);
      data = await res.json();
      putCache(tier, data);   // 异步写缓存，不阻塞
    }

    loaded[tier] = data;   // plain object: { word: { pos, gloss } }
  }

  // ── 词形还原（与现有 dictionary.js 逻辑保持一致）──────
  function lemmatize(word) {
    const w = word.toLowerCase();
    const suffixes = [
      [/ies$/, 'y'], [/ves$/, 'f'], [/oes$/, 'o'],
      [/s$/, ''],    [/ied$/, 'y'], [/ed$/, 'e'],
      [/ed$/, ''],   [/ing$/, 'e'], [/ing$/, ''],
      [/er$/, 'e'],  [/er$/, ''],   [/est$/, 'e'],
      [/est$/, ''],  [/ly$/, ''],   [/ness$/, ''],
      [/ment$/, ''], [/tion$/, ''], [/ation$/, ''],
    ];
    for (const [re, rep] of suffixes) {
      if (re.test(w)) {
        const base = w.replace(re, rep);
        if (base.length >= 3) {
          for (const tier of TIERS) {
            if (loaded[tier]?.[base]) return { base, tier, entry: loaded[tier][base] };
          }
        }
      }
    }
    return null;
  }

  // ── 公开 API ───────────────────────────────────────────
  const DictLoader = {
    async init() {
      db = await openDB();
    },

    async load(tiers = TIERS) {
      await Promise.all(tiers.map(loadTier));
    },

    lookup(word) {
      const w = word.toLowerCase();
      for (const tier of TIERS) {
        if (loaded[tier]?.[w]) {
          return { tier, base: w, entry: loaded[tier][w] };
        }
      }
      return lemmatize(w);
    },
  };

  window.DictLoader = DictLoader;

  // 替换旧的 window.lookupTier，保持 reader.js 兼容
  window.lookupTier = (word) => {
    const hit = DictLoader.lookup(word);
    if (!hit) return null;
    return { tier: hit.tier, base: hit.base, entry: hit.entry };
  };
})();
```

**在 app.html 中的使用方式：**

```html
<script src="js/dict-loader.js"></script>
<script src="js/reader.js"></script>
<script src="js/tts-client.js"></script>
<script>
  // 启动时先初始化词典，再允许用户解析文章
  DictLoader.init().then(() => {
    // 预加载 cet4 + cet6（最常用），其余懒加载
    return DictLoader.load(['cet4', 'cet6']);
  }).then(() => {
    // 解锁 UI
    document.getElementById('btnParse').disabled = !paste.value.trim();
  });

  // 用户点击解析时，先确保所有档都加载完
  async function parseAndShow(text, title) {
    await DictLoader.load();   // 确保五档都在
    // ... 现有逻辑不变
  }
</script>
```

---

### 3.2 tts-client.js

职责：封装 TTS 请求，优先调用后端 `/api/tts`，失败时降级到浏览器 Web Speech API。

**对外接口（挂在 `window.TTSClient`）：**

```js
window.TTSClient = {
  // 朗读一段文本，返回 Promise<void>（音频播完时 resolve）
  // options: { rate, voice, onStart, onEnd, onError }
  async speak(text, options = {}),

  // 停止当前播放
  stop(),

  // 当前是否正在播放
  isPlaying(),
}
```

**实现骨架：**

```js
// js/tts-client.js
(() => {
  const API_URL = '/api/tts';

  let currentAudio = null;     // HTMLAudioElement（云端 TTS）
  let currentUtter = null;     // SpeechSynthesisUtterance（降级）
  let _playing = false;

  // ── 云端 TTS（后端代理）────────────────────────────────
  async function speakViaAPI(text, { rate = 1.0, voice = 'alloy', onStart, onEnd, onError } = {}) {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice, speed: rate }),
      });

      if (!res.ok) throw new Error(`TTS API ${res.status}`);

      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);

      return new Promise((resolve, reject) => {
        const audio = new Audio(url);
        currentAudio = audio;
        audio.playbackRate = rate;
        audio.onplay  = () => { _playing = true;  onStart?.(); };
        audio.onended = () => {
          _playing = false;
          URL.revokeObjectURL(url);
          currentAudio = null;
          onEnd?.();
          resolve();
        };
        audio.onerror = (e) => {
          _playing = false;
          URL.revokeObjectURL(url);
          currentAudio = null;
          onError?.(e);
          reject(e);
        };
        audio.play();
      });
    } catch (err) {
      throw err;
    }
  }

  // ── 降级：浏览器 Web Speech ────────────────────────────
  function speakViaWebSpeech(text, { rate = 1.0, voice = null, onStart, onEnd, onError } = {}) {
    return new Promise((resolve, reject) => {
      if (!window.speechSynthesis) { reject(new Error('no speech synthesis')); return; }

      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);

      if (voice) {
        const v = speechSynthesis.getVoices().find(v => v.voiceURI === voice);
        if (v) u.voice = v;
      } else {
        const v = speechSynthesis.getVoices().find(v => /en[-_]/i.test(v.lang));
        if (v) u.voice = v;
      }

      u.rate  = rate;
      u.pitch = 1;
      u.lang  = 'en-US';

      u.onstart = () => { _playing = true;  onStart?.(); };
      u.onend   = () => { _playing = false; currentUtter = null; onEnd?.(); resolve(); };
      u.onerror = (e) => { _playing = false; currentUtter = null; onError?.(e); reject(e); };

      currentUtter = u;
      speechSynthesis.speak(u);
    });
  }

  // ── 健康检测（首次使用时探测后端是否可用）─────────────
  let _apiAvailable = null;   // null = 未知, true/false = 已知

  async function checkAPI() {
    if (_apiAvailable !== null) return _apiAvailable;
    try {
      const res = await fetch('/api/health', { signal: AbortSignal.timeout(3000) });
      _apiAvailable = res.ok;
    } catch {
      _apiAvailable = false;
    }
    return _apiAvailable;
  }

  // ── 公开 API ───────────────────────────────────────────
  const TTSClient = {
    async speak(text, options = {}) {
      const apiOk = await checkAPI();
      if (apiOk) {
        try {
          return await speakViaAPI(text, options);
        } catch {
          _apiAvailable = false;   // 本次失败，后续直接降级
        }
      }
      return speakViaWebSpeech(text, options);
    },

    stop() {
      _playing = false;
      if (currentAudio) { currentAudio.pause(); currentAudio = null; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      currentUtter = null;
    },

    isPlaying() { return _playing; },
  };

  window.TTSClient = TTSClient;
})();
```

**reader.js 的改动**：将 `createPlayer` 内部的 `new SpeechSynthesisUtterance` 替换为 `TTSClient.speak()`，保持对外接口（`play/pause/stop/next` 等）完全不变。具体：

```js
// reader.js 内 speak(idx) 函数中，将原来的 SpeechSynthesis 调用替换为：
function speak(idx) {
  cursor = idx;
  setActive(cursor);
  if (cursor >= segments.length) { stop(); return; }

  const seg = segments[cursor];
  TTSClient.speak(seg.text, {
    rate: config.rate,
    voice: config.voiceURI || null,
    onStart: () => {
      utterStart  = performance.now();
      utterEstMs  = (seg.wordCount / (2.6 * config.rate)) * 1000;
      tickProgress();
    },
    onEnd: () => {
      setActive(cursor, true);
      onProgress?.(cursor, 1);
      setTimeout(() => {
        if (!playing || TTSClient.isPlaying()) return;
        if (cursor + 1 < segments.length) speak(cursor + 1);
        else stop();
      }, config.gap);
    },
  });
}
```

---

## 4. 后端（api/）

### 4.1 package.json

```json
{
  "name": "reader-coach-api",
  "version": "1.0.0",
  "type": "commonjs",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev":   "node --watch server.js"
  },
  "dependencies": {
    "express":           "^4.18.2",
    "express-rate-limit": "^7.1.5",
    "cors":              "^2.8.5",
    "dotenv":            "^16.3.1",
    "microsoft-cognitiveservices-speech-sdk": "^1.34.0"
  }
}
```

### 4.2 .env.example

```
# TTS 服务商（azure | openai）
TTS_PROVIDER=azure

# Azure Speech（推荐：50万字/月免费额度）
AZURE_SPEECH_KEY=your_key_here
AZURE_SPEECH_REGION=eastasia

# OpenAI TTS（备选，$15/百万字符）
OPENAI_API_KEY=your_key_here

# 服务端口
PORT=3001

# 允许的前端域名（CORS）
# 本地开发用 * ，上线后改为实际域名
ALLOWED_ORIGIN=*
```

### 4.3 server.js

```js
// api/server.js
require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const rateLimit  = require('express-rate-limit');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── 中间件 ─────────────────────────────────────────────
app.use(express.json({ limit: '50kb' }));
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }));

// 全局限流：每 IP 每分钟最多 60 次
app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '请求太频繁，请稍候再试' },
}));

// ── 路由 ───────────────────────────────────────────────
app.use('/api/tts',    require('./routes/tts'));
app.use('/api/health', require('./routes/health'));

// ── 启动 ───────────────────────────────────────────────
app.listen(PORT, () => console.log(`Follow Me API running on :${PORT}`));
```

### 4.4 routes/health.js

```js
// api/routes/health.js
const router = require('express').Router();

router.get('/', (req, res) => {
  res.json({ ok: true, time: Date.now() });
});

module.exports = router;
```

### 4.5 routes/tts.js

这是后端唯一的核心路由，支持 Azure Speech 和 OpenAI TTS 两套实现，通过 `TTS_PROVIDER` 环境变量切换。

```js
// api/routes/tts.js
const router = require('express').Router();
const rateLimit = require('express-rate-limit');

// TTS 专项限流：每 IP 每分钟最多 30 次
router.use(rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'TTS 请求太频繁，请稍候' },
}));

// ── 输入校验 ───────────────────────────────────────────
function validate(req, res, next) {
  const { text, voice, speed } = req.body;

  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: '缺少 text 字段' });
  }

  // 限制单次请求字符数（防滥用，~300 词上限）
  if (text.length > 1500) {
    return res.status(400).json({ error: '文本过长，单次最多 1500 字符' });
  }

  // 速率范围
  if (speed !== undefined && (speed < 0.5 || speed > 2.0)) {
    return res.status(400).json({ error: 'speed 范围 0.5–2.0' });
  }

  next();
}

// ── Azure Speech 实现 ─────────────────────────────────
async function ttsAzure(text, { voice = 'en-US-JennyNeural', speed = 1.0 } = {}) {
  const sdk = require('microsoft-cognitiveservices-speech-sdk');

  const speechConfig = sdk.SpeechConfig.fromSubscription(
    process.env.AZURE_SPEECH_KEY,
    process.env.AZURE_SPEECH_REGION,
  );
  speechConfig.speechSynthesisOutputFormat =
    sdk.SpeechSynthesisOutputFormat.Audio16Khz128KBitRateMonoMp3;

  // SSML 控制语速
  const ssml = `
    <speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
      <voice name="${voice}">
        <prosody rate="${speed}">${escapeXml(text)}</prosody>
      </voice>
    </speak>`;

  return new Promise((resolve, reject) => {
    const synth = sdk.SpeechSynthesizer.FromConfig(speechConfig,
      sdk.AudioConfig.fromDefaultSpeakerOutput());

    // 使用 speakSsmlAsync 返回 Buffer
    const pullStream = sdk.AudioOutputStream.createPullStream();
    const audioConfig = sdk.AudioConfig.fromStreamOutput(pullStream);
    const s = new sdk.SpeechSynthesizer(speechConfig, audioConfig);

    s.speakSsmlAsync(ssml,
      result => {
        s.close();
        if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
          resolve(Buffer.from(result.audioData));
        } else {
          reject(new Error(result.errorDetails));
        }
      },
      err => { s.close(); reject(err); }
    );
  });
}

// ── OpenAI TTS 实现 ───────────────────────────────────
async function ttsOpenAI(text, { voice = 'alloy', speed = 1.0 } = {}) {
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: 'tts-1', input: text, voice, speed }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI TTS error: ${err}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// ── XML 转义（Azure SSML 需要）────────────────────────
function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ── 路由处理 ───────────────────────────────────────────
router.post('/', validate, async (req, res) => {
  const { text, voice, speed = 1.0 } = req.body;
  const provider = process.env.TTS_PROVIDER || 'azure';

  try {
    let audioBuffer;

    if (provider === 'openai') {
      audioBuffer = await ttsOpenAI(text, { voice: voice || 'alloy', speed });
    } else {
      audioBuffer = await ttsAzure(text, { voice: voice || 'en-US-JennyNeural', speed });
    }

    res.set('Content-Type', 'audio/mpeg');
    res.set('Content-Length', audioBuffer.length);
    res.set('Cache-Control', 'no-store');   // 音频不缓存（隐私）
    res.send(audioBuffer);

  } catch (err) {
    console.error('[TTS]', err.message);
    res.status(502).json({ error: 'TTS 服务暂时不可用' });
  }
});

module.exports = router;
```

---

## 5. app.html 的加载顺序变更

将原来的 `<script>` 引用顺序改为：

```html
<!-- 替换原有的 dictionary.js 引用 -->
<!-- <script src="dictionary.js"></script>  ← 删除这行 -->

<script src="js/dict-loader.js"></script>   <!-- 新词典加载器 -->
<script src="js/reader.js"></script>         <!-- 现有，基本不动 -->
<script src="js/tts-client.js"></script>     <!-- 新 TTS 客户端 -->
```

`dictionary.js` 文件保留但不再引用（备用）。`TIER_ORDER` / `TIER_LABEL` / `TIER_COLOR` 这三个全局常量移到 `dict-loader.js` 顶部声明，保持对 `reader.js` 和 `app.html` 内联脚本的兼容性。

---

## 6. 音频预取优化（可选，Phase 2）

在 `createPlayer` 中，当第 N 段开始播放时，提前请求第 N+1 段：

```js
// reader.js 内 speak(idx) 函数末尾追加：
const nextIdx = idx + 1;
if (nextIdx < segments.length && !prefetchCache[nextIdx]) {
  prefetchCache[nextIdx] = TTSClient.prefetch(segments[nextIdx].text, {
    rate: config.rate,
    voice: config.voiceURI || null,
  });
}
```

`TTSClient.prefetch()` 提前 fetch 音频并缓存为 Blob URL，播放时直接用，无需等待网络。

---

## 7. 移动端响应式（app.css 补充）

在 `app.css` 末尾追加，窄屏时隐藏双侧 rail，改为底部抽屉或折叠面板：

```css
@media (max-width: 860px) {
  .v2-root {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr auto;
  }
  .rail-left  { display: none; }   /* 暂时隐藏，后续做成抽屉 */
  .rail-right { display: none; }
  .column { padding: 28px 20px 140px; }
  .seg p  { font-size: 18px; }
  .article-head { flex-direction: column; align-items: flex-start; gap: 12px; }
}
```

---

## 8. 实现顺序建议

1. **词典扩充**：跑 `build-dict.py`，生成五个 `dict/*.json`
2. **dict-loader.js**：实现按需加载 + IndexedDB 缓存，在 app.html 中替换 dictionary.js
3. **tts-client.js**：实现降级逻辑（先不接后端，纯 Web Speech 降级版）
4. **reader.js 改造**：将内部 TTS 调用切换到 TTSClient
5. **后端搭建**：`api/` 目录，先实现 `/api/health` 和 `/api/tts`（OpenAI 版更简单，先跑通）
6. **联调**：前端 `_apiAvailable` 探测后端，端到端测试
7. **移动端 CSS**：补充响应式样式

---

## 9. 不做的事（范围限定）

- 不做用户账号、登录、收藏
- 不做生词本、复习功能
- 不做发音评分
- 不做服务端渲染（SSR）
- 不引入数据库（Redis/PostgreSQL）
- 不引入前端框架（React/Vue）
- 不引入 TypeScript

---

*文档版本：v1.0 · 2026-05-17*
