// Follow Me · tts-client.js
// Reliable Edge TTS playback with a small look-ahead cache and explicit fallback state.

(() => {
  const API_URL = '/api/tts';
  const DEFAULT_VOICE = 'en-US-JennyNeural';
  const CLOUD_VOICE_RE = /^en-(US|GB|AU)-.+Neural$/;
  const CACHE_LIMIT = 8;
  const API_RECHECK_MS = 30_000;

  let currentAudio = null;
  let currentAbort = null;
  let currentUrl = '';
  let playing = false;
  let apiAvailable = null;
  let apiCheckedAt = 0;
  let provider = 'checking';
  let playToken = 0;

  // key -> { promise: Promise<Blob>, controller, touchedAt }
  const cache = new Map();

  function cloudVoice(voice) {
    return CLOUD_VOICE_RE.test(voice || '') ? voice : DEFAULT_VOICE;
  }

  function cacheKey(text, options = {}) {
    return `${text}|${cloudVoice(options.voice)}|${options.rate || 1}`;
  }

  function emit(state, detail = {}) {
    provider = detail.provider || provider;
    window.dispatchEvent(new CustomEvent('tts:status', {
      detail: { state, provider, ...detail },
    }));
  }

  async function assertPlayableAudio(res) {
    if (!res.ok) throw new Error(`API ${res.status}`);
    const type = (res.headers.get('content-type') || '').toLowerCase();
    if (!type.includes('audio/')) throw new Error('TTS returned non-audio data');
    const blob = await res.blob();
    if (blob.size < 512) throw new Error('TTS audio is incomplete');
    const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
    const mp3 = (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33)
      || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
    if (type.includes('mpeg') && !mp3) throw new Error('Invalid MP3 payload');
    return blob;
  }

  async function fetchAudio(text, options, signal) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voice: cloudVoice(options.voice),
        speed: options.rate || 1,
      }),
      signal,
    });
    return assertPlayableAudio(res);
  }

  function trimCache() {
    if (cache.size <= CACHE_LIMIT) return;
    const oldest = [...cache.entries()]
      .sort((a, b) => a[1].touchedAt - b[1].touchedAt)
      .slice(0, cache.size - CACHE_LIMIT);
    oldest.forEach(([key, entry]) => {
      entry.controller.abort();
      cache.delete(key);
    });
  }

  function prefetchOne(text, options = {}) {
    const clean = String(text || '').trim();
    if (!clean || apiAvailable === false) return Promise.resolve(null);
    const key = cacheKey(clean, options);
    const existing = cache.get(key);
    if (existing) {
      existing.touchedAt = Date.now();
      return existing.promise;
    }
    const controller = new AbortController();
    const promise = fetchAudio(clean, options, controller.signal)
      .catch(err => {
        cache.delete(key);
        if (err.name === 'AbortError') return null;
        throw err;
      });
    cache.set(key, { promise, controller, touchedAt: Date.now() });
    trimCache();
    return promise;
  }

  async function takeAudio(text, options = {}) {
    const key = cacheKey(text, options);
    const hit = cache.get(key);
    if (hit) {
      cache.delete(key);
      currentAbort = hit.controller;
      const blob = await hit.promise;
      if (blob) return blob;
    }
    const controller = new AbortController();
    currentAbort = controller;
    return fetchAudio(text, options, controller.signal);
  }

  function releaseCurrentAudio() {
    if (currentAudio) {
      currentAudio.onplay = null;
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.src = '';
      currentAudio = null;
    }
    if (currentUrl) {
      URL.revokeObjectURL(currentUrl);
      currentUrl = '';
    }
    currentAbort = null;
    playing = false;
  }

  async function speakViaAPI(text, options = {}) {
    const token = ++playToken;
    emit('loading', { provider: 'cloud', message: '正在准备自然语音' });
    const blob = await takeAudio(text, options);
    if (!blob || token !== playToken) return;

    return new Promise((resolve, reject) => {
      currentUrl = URL.createObjectURL(blob);
      const audio = new Audio(currentUrl);
      currentAudio = audio;
      audio.preload = 'auto';
      audio.onplay = () => {
        playing = true;
        emit('playing', { provider: 'cloud', message: '云端自然语音' });
      };
      audio.onended = () => {
        if (token !== playToken) return resolve();
        releaseCurrentAudio();
        emit('ready', { provider: 'cloud', message: '云端自然语音' });
        resolve();
      };
      audio.onerror = () => {
        releaseCurrentAudio();
        reject(new Error('Audio playback failed'));
      };
      audio.play().catch(err => {
        releaseCurrentAudio();
        reject(err);
      });
    });
  }

  function speakViaWebSpeech(text, { rate = 1, voice = null } = {}) {
    return new Promise((resolve, reject) => {
      if (!window.speechSynthesis) return reject(new Error('System speech is unavailable'));
      speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = speechSynthesis.getVoices();
      const selected = voices.find(v => v.voiceURI === voice)
        || voices.find(v => /en[-_]/i.test(v.lang));
      if (selected) utterance.voice = selected;
      utterance.rate = rate;
      utterance.pitch = 1;
      utterance.lang = selected?.lang || 'en-US';
      utterance.onstart = () => {
        playing = true;
        emit('playing', { provider: 'browser', message: '系统备用语音' });
      };
      utterance.onend = () => {
        playing = false;
        emit('ready', { provider: 'browser', message: '系统备用语音' });
        resolve();
      };
      utterance.onerror = event => {
        playing = false;
        if (event.error === 'canceled' || event.error === 'interrupted') resolve();
        else reject(new Error(event.error || 'System speech failed'));
      };
      speechSynthesis.speak(utterance);
    });
  }

  async function checkAPI(force = false) {
    const fresh = Date.now() - apiCheckedAt < API_RECHECK_MS;
    if (!force && apiAvailable !== null && fresh) return apiAvailable;
    try {
      const res = await fetch('/api/health', { signal: AbortSignal.timeout(3000) });
      apiAvailable = res.ok;
    } catch {
      apiAvailable = false;
    }
    apiCheckedAt = Date.now();
    emit('ready', {
      provider: apiAvailable ? 'cloud' : 'browser',
      message: apiAvailable ? '云端自然语音' : '系统备用语音',
    });
    return apiAvailable;
  }

  function stop({ clearQueue = true } = {}) {
    playToken += 1;
    if (currentAbort) currentAbort.abort();
    releaseCurrentAudio();
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (clearQueue) {
      cache.forEach(entry => entry.controller.abort());
      cache.clear();
    }
    emit('ready', {
      provider: apiAvailable ? 'cloud' : 'browser',
      message: apiAvailable ? '云端自然语音' : '系统备用语音',
    });
  }

  window.TTSClient = {
    async speak(text, options = {}) {
      const clean = String(text || '').trim();
      if (!clean) return;
      // Cancel only the active audio; keep look-ahead audio warm.
      stop({ clearQueue: false });
      if (await checkAPI()) {
        try {
          return await speakViaAPI(clean, options);
        } catch (err) {
          if (err.name === 'AbortError') return;
          console.warn('[TTS] cloud failed, using system voice:', err.message);
          apiAvailable = false;
          apiCheckedAt = Date.now();
          emit('fallback', { provider: 'browser', message: '云端语音异常，已切换系统语音' });
        }
      }
      return speakViaWebSpeech(clean, options);
    },

    async prefetch(text, options = {}) {
      if (!(await checkAPI())) return null;
      try {
        return await prefetchOne(text, options);
      } catch (err) {
        console.warn('[TTS] prefetch failed:', err.message);
        return null;
      }
    },

    async prefetchMany(texts, options = {}) {
      if (!(await checkAPI())) return;
      const unique = [...new Set((texts || []).map(t => String(t || '').trim()).filter(Boolean))];
      await Promise.allSettled(unique.slice(0, 3).map(text => prefetchOne(text, options)));
    },

    stop,
    isPlaying: () => playing,
    getProvider: () => provider,
    isAPIAvailable: () => checkAPI(),
    retryAPI: () => checkAPI(true),
  };
})();
