# Follow Me · Follow Me — 技术设计

> 基于 `SPEC.md` v1.0（2026-05-17）整理的实现设计。
> 本文档用于指导后续编码：不改变规格中已确定的接口，不引入额外前端框架、打包工具或数据库。

---

## 1. 目标与边界

### 目标

把当前纯静态原型升级为“静态前端 + 极简 TTS 代理后端”的可部署版本：

- 前端仍保持原生 HTML/CSS/JS。
- 主应用继续使用当前 V2 Reading Room UI。
- 词典从内嵌 `dictionary.js` 迁移为 `dict/*.json` 按需加载，并使用 IndexedDB 缓存。
- TTS 优先走后端 `/api/tts`，失败时自动降级到浏览器 Web Speech API。
- 后端只代理 TTS，不保存用户文本，不引入数据库。

### 非目标

- 不做账号、登录、生词本、复习、发音评分。
- 不做 SSR，不引入 React/Vue/TypeScript/打包工具。
- 不做音频持久缓存；后端返回音频时使用 `Cache-Control: no-store`。

---

## 2. 当前代码基线

当前仓库是静态原型，核心文件如下：

- `App.html`：主应用，当前已是 V2 Reading Room 三栏布局。
- `app.css`：V2 Reading Room 样式，已包含窄屏隐藏 rails 的响应式规则。
- `reader.js`：分段、分词、词级渲染、播放器。
- `dictionary.js`：内嵌词表、`TIER_ORDER`、`TIER_LABEL`、`TIER_COLOR`、`lookupTier()`。
- `Landing.html` / `landing.css`：落地页。

当前需要注意的实现细节：

- `App.html` 仍通过 `<script src="dictionary.js"></script>` 加载内嵌词典。
- `reader.js` 的播放器直接调用 `SpeechSynthesisUtterance`。
- `parseAndShow()` 是同步函数；词典迁移后需要变成 async，并在解析前确保词典已加载。
- `segsEl.addEventListener('click', ...)` 当前在 `parseAndShow()` 内部注册，重复解析可能导致重复监听；实施迁移时应顺手移出为单次注册。
- V2 样式已有 `@media (max-width: 900px)`，SPEC 中的移动端补充需要按当前 class 名审慎合并。

---

## 3. 目标目录

最终目录采用 SPEC 指定结构，保留兼容文件：

```text
reader-coach/
├── index.html
├── app.html
├── app.css
├── landing.css
├── js/
│   ├── dictionary.js
│   ├── reader.js
│   ├── dict-loader.js
│   └── tts-client.js
├── dict/
│   ├── cet4.json
│   ├── cet6.json
│   ├── kaoyan.json
│   ├── ielts.json
│   └── gre.json
├── api/
│   ├── package.json
│   ├── server.js
│   ├── .env.example
│   └── routes/
│       ├── health.js
│       └── tts.js
└── scripts/
    └── build-dict.py
```

迁移策略：

- `Landing.html` 重命名为 `index.html`，并将内部链接从 `App.html` 调整为 `app.html`。
- `App.html` 重命名为 `app.html`。
- `reader.js`、`dictionary.js` 移入 `js/`。其中 `js/dictionary.js` 仅作为备用兼容文件，不再由主应用引用。
- 设计探索文件 `Follow Me.html`、`versions/`、`shared/` 可以暂时保留，不纳入生产入口。

---

## 4. 前端架构

### 4.1 启动流程

页面加载顺序：

```html
<script src="js/dict-loader.js"></script>
<script src="js/reader.js"></script>
<script src="js/tts-client.js"></script>
```

启动阶段：

1. 初始化 DOM refs 与本地配置。
2. 调用 `DictLoader.init()` 打开 IndexedDB。
3. 预加载 `cet4`、`cet6`。
4. 启用解析按钮。
5. 用户解析文章时调用 `await DictLoader.load()` 确保五档词典就绪。
6. 使用 `Reader.renderArticle()` 渲染文章。
7. 使用 `Reader.createPlayer()` 创建播放器，内部通过 `TTSClient.speak()` 播放。

### 4.2 词典加载器

模块：`js/dict-loader.js`

公开接口：

```js
window.DictLoader = {
  async init(version = '1.0'),
  async load(tiers = ['cet4', 'cet6', 'kaoyan', 'ielts', 'gre']),
  lookup(word),
}
```

兼容全局：

```js
window.TIER_ORDER = ['cet4', 'cet6', 'kaoyan', 'ielts', 'gre'];
window.TIER_LABEL = { cet4: 'CET-4', cet6: 'CET-6', kaoyan: '考研', ielts: '雅思托福', gre: 'GRE' };
window.TIER_COLOR = { ... };
window.lookupTier = (word) => DictLoader.lookup(word);
```

设计要点：

- IndexedDB 数据库名：`rc-dict`。
- object store：`tiers`，key 为 tier，value 为 `{ version, data }`。
- `DICT_VERSION` 控制缓存失效。
- `loaded` 使用 plain object 存储 `{ word: { pos, gloss } }`，保持读取简单。
- `lookup()` 必须按 `TIER_ORDER` 从低到高查找，确保“最低档优先”。
- 词形还原沿用现有 `dictionary.js` 的行为，避免迁移后标词结果大幅变化。

错误处理：

- `init()` 失败时，继续允许后续 `fetch` 词典，但不写缓存。
- 某个 tier 加载失败时阻止解析，并向用户 toast：`词典加载失败，请检查网络或稍后重试`。
- 本地直接打开 `file://app.html` 时，`fetch('/dict/...')` 可能失败；正式运行建议通过本地静态服务器或部署环境访问。

### 4.3 Reader 模块

模块：`js/reader.js`

保留现有公开接口：

```js
window.Reader = {
  segment,
  tokenize,
  renderArticle,
  applyThreshold,
  articleStats,
  createPlayer,
  wordCount,
}
```

需要改造的范围：

- `tokenize()` 继续调用 `window.lookupTier()`，不直接依赖 `DictLoader`。
- `createPlayer()` 去除直接 `SpeechSynthesisUtterance` 创建，改用 `TTSClient.speak()`。
- `stop()` 调用 `TTSClient.stop()`。
- `speakText()` 调用 `TTSClient.speak()`，结束后按原逻辑恢复文章播放。
- 暂停能力分两阶段处理：
  - Phase 1：`pause()` 等价于 `stop()` 或只停止播放，保持接口可用。
  - Phase 2：为 `TTSClient` 补充 cloud audio pause/resume 与 Web Speech pause/resume 后再精细恢复。

播放器状态约定：

- `playing` 表示用户意图是否连续播放。
- `TTSClient.isPlaying()` 表示当前是否有音频正在输出。
- `cursor` 仍由 `Reader.createPlayer()` 管理，TTSClient 不感知段落。

### 4.4 TTS Client

模块：`js/tts-client.js`

公开接口：

```js
window.TTSClient = {
  async speak(text, options = {}),
  stop(),
  isPlaying(),
}
```

播放策略：

1. 首次调用时请求 `/api/health`，3 秒超时。
2. 后端可用则 POST `/api/tts`。
3. 请求成功后把响应 blob 转成 `Audio` 播放。
4. 请求失败时标记 `_apiAvailable = false`，后续直接降级到 Web Speech。
5. Web Speech 不可用时 reject，由 `Reader` 层停止播放并提示。

入参映射：

- `rate` -> `/api/tts` body 的 `speed`。
- `voice`：
  - 后端 Azure 默认使用 `en-US-JennyNeural`。
  - OpenAI 默认使用 `alloy`。
  - 前端浏览器 voiceURI 只对 Web Speech 有意义；调用后端时需要后续单独做 voice 映射，Phase 1 可先忽略或传默认。

隐私：

- 每次只发送当前段落文本，不发送整篇文章。
- 前端不存 API key。
- 后端不缓存音频，不记录正文日志。

---

## 5. 后端架构

后端目录：`api/`

技术栈：

- Node.js CommonJS。
- Express。
- `express-rate-limit`。
- `cors`。
- `dotenv`。
- Azure Speech SDK。
- OpenAI TTS 通过 Node 原生 `fetch`。

### 5.1 路由

`GET /api/health`

返回：

```json
{ "ok": true, "time": 1710000000000 }
```

用途：

- 前端判断是否使用云端 TTS。
- 部署健康检查。

`POST /api/tts`

请求：

```json
{
  "text": "There is a peculiar magic...",
  "voice": "alloy",
  "speed": 1.0
}
```

响应：

- 成功：`audio/mpeg`。
- 失败：`{ "error": "TTS 服务暂时不可用" }`。

校验：

- `text` 必须为非空字符串。
- `text.length <= 1500`。
- `speed` 范围为 `0.5–2.0`。
- 单 IP 全局每分钟 60 次。
- TTS 路由单 IP 每分钟 30 次。

### 5.2 Provider 切换

环境变量：

```text
TTS_PROVIDER=azure | openai
AZURE_SPEECH_KEY=...
AZURE_SPEECH_REGION=eastasia
OPENAI_API_KEY=...
PORT=3001
ALLOWED_ORIGIN=*
```

实现约定：

- `TTS_PROVIDER=openai` 时调用 OpenAI `/v1/audio/speech`。
- 其他值默认 Azure。
- 缺少对应 key 时返回 502，不把 key 或上游详细错误暴露给前端。

Azure 注意点：

- 使用 SSML 前必须 `escapeXml(text)`。
- Azure 的 `prosody rate` 对数字倍率支持需要实测；如 SDK 要求百分比，需在实现时转换为 `+0%`、`+20%` 等兼容格式。

OpenAI 注意点：

- `model` 按 SPEC 使用 `tts-1`。
- voice 需要限制在 OpenAI 支持列表内；无效值使用 `alloy`。

---

## 6. 词典生成

脚本：`scripts/build-dict.py`

输入：

```sh
python scripts/build-dict.py ecdict.csv ./dict
```

输出：

- `dict/cet4.json`
- `dict/cet6.json`
- `dict/kaoyan.json`
- `dict/ielts.json`
- `dict/gre.json`

实现按 SPEC 提供脚本落地，不添加第三方 Python 依赖。

若本地没有 `ecdict.csv`：

- 先用当前 `dictionary.js` 中的内嵌词表导出五个最小 JSON，保证前端新加载链路可跑通。
- 后续拿到 ECDICT 后再运行脚本生成完整词典。

---

## 7. 实施计划

### Phase 1：结构迁移与前端可跑

1. 创建 `js/`，移动或复制 `reader.js`、`dictionary.js`。
2. 新增 `js/dict-loader.js`。
3. 创建 `dict/`，先生成最小词典 JSON。
4. 将 `App.html` 重命名为 `app.html`，替换 script 加载顺序。
5. 将 `parseAndShow()` 改为 async，解析前 `await DictLoader.load()`。
6. 把重复注册的 segment tail listener 移出 `parseAndShow()`。
7. 验证文章解析、标色、hover 释义、threshold、示例载入。

### Phase 2：TTS 抽象与降级

1. 新增 `js/tts-client.js`。
2. 改造 `Reader.createPlayer()` 使用 `TTSClient.speak()`。
3. 保留播放器外部接口。
4. 验证 Web Speech 降级播放、停止、下一段、上一段、重读所选。

### Phase 3：后端代理

1. 创建 `api/package.json`、`api/server.js`、`api/routes/health.js`、`api/routes/tts.js`、`api/.env.example`。
2. 先跑通 `/api/health`。
3. 先实现 OpenAI provider，便于快速端到端测试。
4. 再实现 Azure provider。
5. 验证后端不可用时前端自动降级。

### Phase 4：落地页与路径整理

1. `Landing.html` 重命名为 `index.html`。
2. 更新所有内部链接：
   - `Landing.html` -> `index.html`
   - `App.html` -> `app.html`
3. 更新 README 中的运行方式、目录结构和词典规模描述。

### Phase 5：真实词典

1. 放入 `ecdict.csv`。
2. 运行 `scripts/build-dict.py`。
3. 检查五个 JSON 大小与词条数量。
4. 抽样验证 `lookupTier()` 的最低档优先行为。

---

## 8. 验收清单

前端：

- 打开 `app.html` 后不会因词典初始化阻塞页面渲染。
- `cet4`、`cet6` 预加载完成后，粘贴文本可以解析。
- 解析前会确保五档词典加载完成。
- 难词颜色、hover 释义、threshold 隐藏行为与旧版一致。
- 连续多次解析不会重复触发 tail button 事件。
- 示例文章可载入并自动播放。
- `Space` 播放/停止，`L` 重读，`N` 下一段，`R` 重读所选。
- 后端不可用时可用 Web Speech 朗读。

后端：

- `GET /api/health` 返回 `{ ok: true }`。
- `POST /api/tts` 对空文本、超长文本、非法 speed 返回 400。
- 缺 key 或上游失败返回 502。
- 成功响应 `Content-Type: audio/mpeg`。
- 响应包含 `Cache-Control: no-store`。
- 限流生效。

词典：

- 五个 `dict/*.json` 是扁平对象。
- `pos` 不超过 8 字符。
- `gloss` 保留中文释义且长度受控。
- 同一词只归入最低档。

---

## 9. 风险与处理

- `file://` 下 fetch JSON 可能不可用：推荐开发时用简单静态服务器访问，或通过后端同时托管静态文件。
- IndexedDB 在隐私模式中可能失败：失败时改用内存加载，不影响核心功能。
- 浏览器 Web Speech 语音列表异步加载：保留 `speechSynthesis.onvoiceschanged`，没有 voice 时使用默认。
- 云端 TTS 首段有网络延迟：Phase 2 可加入音频预取；Phase 1 先保证降级链路可靠。
- Azure voice 与浏览器 voiceURI 不同：Phase 1 使用后端默认 voice；后续再做 provider voice selector。
- 当前仓库已有未提交 UI 改动：实施时避免用批量覆盖方式迁移，逐文件小步修改。

---

## 10. 建议的本地运行方式

前端静态服务：

```sh
python3 -m http.server 8080
```

访问：

```text
http://localhost:8080/app.html
```

后端：

```sh
cd api
npm install
npm run dev
```

健康检查：

```text
http://localhost:3001/api/health
```

