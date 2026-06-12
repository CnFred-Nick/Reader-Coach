// Follow Me · dict-online.js
// 通过后端 /api/lookup 查询 dictionaryapi.dev，缓存到 IndexedDB + 内存。
// 暴露 window.OnlineDict。
//
// 返回结构（与后端 trimEntry 对齐）：
// { word, phonetic, audioUS, audioUK, audio, meanings: [{ pos, defs:[{def,ex,syn}] }] }
// 找不到时：{ word, notFound: true }

(() => {
  const DB_NAME    = 'rc-online-dict';
  const DB_VERSION = 1;
  const STORE      = 'entries';
  const TTL_MS     = 14 * 24 * 3600 * 1000;   // 14 天

  let db = null;
  let initPromise = null;
  const mem = new Map();
  const inflight = new Map();

  function init() {
    if (initPromise) return initPromise;
    initPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) {
          d.createObjectStore(STORE, { keyPath: 'word' });
        }
      };
      req.onsuccess = () => { db = req.result; resolve(); };
      req.onerror   = () => reject(req.error);
    });
    return initPromise;
  }

  function tx(mode) {
    return db.transaction(STORE, mode).objectStore(STORE);
  }

  async function readCache(word) {
    await init();
    return new Promise((resolve) => {
      const r = tx('readonly').get(word);
      r.onsuccess = () => {
        const row = r.result;
        if (!row) return resolve(null);
        if (Date.now() - row.savedAt > TTL_MS) return resolve(null);
        resolve(row.data);
      };
      r.onerror = () => resolve(null);
    });
  }

  async function writeCache(word, data) {
    try {
      await init();
      tx('readwrite').put({ word, data, savedAt: Date.now() });
    } catch {}
  }

  async function lookup(word) {
    const key = String(word || '').trim().toLowerCase();
    if (!key) return null;

    if (mem.has(key)) return mem.get(key);
    if (inflight.has(key)) return inflight.get(key);

    const promise = (async () => {
      // L1: IndexedDB
      const cached = await readCache(key);
      if (cached) { mem.set(key, cached); return cached; }

      // L2: 后端 /api/lookup
      try {
        const r = await fetch(`/api/lookup?word=${encodeURIComponent(key)}`);
        if (r.status === 404) {
          const nf = { word: key, notFound: true };
          mem.set(key, nf);
          await writeCache(key, nf);
          return nf;
        }
        if (!r.ok) return null;
        const data = await r.json();
        mem.set(key, data);
        await writeCache(key, data);
        return data;
      } catch {
        return null;
      } finally {
        inflight.delete(key);
      }
    })();

    inflight.set(key, promise);
    return promise;
  }

  // 提示已知发音音频可被播放器使用
  function playAudio(url) {
    if (!url) return Promise.reject(new Error('no audio url'));
    return new Promise((resolve, reject) => {
      const a = new Audio(url);
      a.onended = resolve;
      a.onerror = reject;
      a.play().catch(reject);
    });
  }

  window.OnlineDict = { init, lookup, playAudio };
})();
