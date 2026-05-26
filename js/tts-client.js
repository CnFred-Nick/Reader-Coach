// Follow Me · tts-client.js
// 封装 TTS 请求：优先调用后端 /api/tts（Edge TTS），失败时降级到 Web Speech API
// 支持 prefetch 预加载下一段，消除段间网络等待。
// 对外暴露 window.TTSClient

(() => {
  const API_URL = '/api/tts';

  let currentAudio    = null;   // HTMLAudioElement（云端播放时使用）
  let currentAbort    = null;   // AbortController（当前播放请求）
  let _playing        = false;
  let _apiAvailable   = null;   // null=未检测, true/false=已知

  // ── 预加载缓存 ─────────────────────────────────────────
  // key → { promise: Promise<string|null>, controller: AbortController }
  const prefetchCache = new Map();

  function cacheKey(text, options) {
    return `${text}|${options.voice || ''}|${options.rate || 1.0}`;
  }

  // ── 云端 TTS（后端代理 Edge TTS）──────────────────────
  function speakViaAPI(text, options = {}) {
    const { rate = 1.0, voice = 'en-US-JennyNeural' } = options;

    // 每次发起前先 abort 正在途中的旧请求
    if (currentAbort) { currentAbort.abort(); currentAbort = null; }

    // 检查是否有预加载缓存
    const key = cacheKey(text, options);
    const cached = prefetchCache.get(key);
    if (cached) prefetchCache.delete(key);

    const controller = new AbortController();
    currentAbort = controller;

    // blobUrlPromise：预加载命中则直接用，否则重新 fetch
    const blobUrlPromise = cached
      ? cached.promise
      : fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voice, speed: rate }),
          signal: controller.signal,
        })
          .then(res => { if (!res.ok) throw new Error(`API ${res.status}`); return res.blob(); })
          .then(blob => URL.createObjectURL(blob))
          .catch(err => { if (err.name === 'AbortError') return null; throw err; });

    return new Promise((resolve, reject) => {
      blobUrlPromise.then(url => {
        if (!url || controller.signal.aborted) { resolve(); return; }

        const audio = new Audio(url);
        currentAudio = audio;

        audio.onplay  = () => { _playing = true; };
        audio.onended = () => {
          _playing = false;
          URL.revokeObjectURL(url);
          currentAudio = null;
          currentAbort = null;
          resolve();
        };
        audio.onerror = (e) => {
          _playing = false;
          URL.revokeObjectURL(url);
          currentAudio = null;
          currentAbort = null;
          reject(e);
        };
        audio.play();
      }).catch(err => {
        if (err.name === 'AbortError') resolve();
        else reject(err);
      });
    });
  }

  // ── 降级：浏览器 Web Speech API ───────────────────────
  function speakViaWebSpeech(text, { rate = 1.0, voice = null } = {}) {
    return new Promise((resolve, reject) => {
      if (!window.speechSynthesis) {
        reject(new Error('speechSynthesis not available')); return;
      }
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
      u.onstart = () => { _playing = true; };
      u.onend   = () => { _playing = false; resolve(); };
      u.onerror = (e) => { _playing = false; reject(e); };
      speechSynthesis.speak(u);
    });
  }

  // ── 探测后端是否可用（只做一次）──────────────────────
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
  window.TTSClient = {

    async speak(text, options = {}) {
      const apiOk = await checkAPI();
      if (apiOk) {
        try {
          return await speakViaAPI(text, options);
        } catch (err) {
          console.warn('[TTS] API 失败，降级到 Web Speech:', err.message);
          _apiAvailable = false;
        }
      }
      return speakViaWebSpeech(text, options);
    },

    // 预加载下一段音频（在当前段播放途中调用，消除切段延迟）
    async prefetch(text, options = {}) {
      const apiOk = await checkAPI();
      if (!apiOk) return;
      const key = cacheKey(text, options);
      if (prefetchCache.has(key)) return; // 已在缓存中
      const { rate = 1.0, voice = 'en-US-JennyNeural' } = options;
      const controller = new AbortController();
      const promise = fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice, speed: rate }),
        signal: controller.signal,
      })
        .then(res => { if (!res.ok) throw new Error(`API ${res.status}`); return res.blob(); })
        .then(blob => URL.createObjectURL(blob))
        .catch(() => null);
      prefetchCache.set(key, { promise, controller });
    },

    // 停止当前播放（同时 abort 进行中的 fetch）
    stop() {
      _playing = false;
      if (currentAbort) { currentAbort.abort(); currentAbort = null; }
      if (currentAudio) { currentAudio.pause(); currentAudio = null; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      // 清空预加载缓存，revoke 已生成的 blob URL
      prefetchCache.forEach(({ promise, controller }) => {
        controller.abort();
        promise.then(url => { if (url) URL.revokeObjectURL(url); });
      });
      prefetchCache.clear();
    },

    isPlaying() { return _playing; },
    async isAPIAvailable() { return checkAPI(); },
  };
})();
