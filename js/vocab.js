// Follow Me · vocab.js
// 生词本：IndexedDB 持久化，纯本地存储，不上传。
// 暴露 window.Vocab。
// 数据结构：
//   { base, raw, level, pos, gloss, context, articleTitle, savedAt }

(() => {
  const DB_NAME    = 'rc-vocab';
  const DB_VERSION = 1;
  const STORE      = 'words';

  let db = null;
  let initPromise = null;

  function init() {
    if (initPromise) return initPromise;
    initPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) {
          const store = d.createObjectStore(STORE, { keyPath: 'base' });
          store.createIndex('savedAt', 'savedAt', { unique: false });
          store.createIndex('level',   'level',   { unique: false });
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

  async function add(entry) {
    await init();
    entry.savedAt = entry.savedAt || Date.now();
    return new Promise((resolve, reject) => {
      const req = tx('readwrite').put(entry);
      req.onsuccess = () => resolve(entry);
      req.onerror   = () => reject(req.error);
    });
  }

  async function remove(base) {
    await init();
    return new Promise((resolve, reject) => {
      const req = tx('readwrite').delete(base);
      req.onsuccess = () => resolve();
      req.onerror   = () => reject(req.error);
    });
  }

  async function has(base) {
    await init();
    return new Promise((resolve) => {
      const req = tx('readonly').getKey(base);
      req.onsuccess = () => resolve(!!req.result);
      req.onerror   = () => resolve(false);
    });
  }

  async function get(base) {
    await init();
    return new Promise((resolve) => {
      const req = tx('readonly').get(base);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror   = () => resolve(null);
    });
  }

  async function getAll() {
    await init();
    return new Promise((resolve) => {
      const req = tx('readonly').getAll();
      req.onsuccess = () => {
        const arr = req.result || [];
        arr.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        resolve(arr);
      };
      req.onerror = () => resolve([]);
    });
  }

  async function count() {
    await init();
    return new Promise((resolve) => {
      const req = tx('readonly').count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror   = () => resolve(0);
    });
  }

  async function clear() {
    await init();
    return new Promise((resolve) => {
      const req = tx('readwrite').clear();
      req.onsuccess = () => resolve();
      req.onerror   = () => resolve();
    });
  }

  async function exportJSON() {
    const arr = await getAll();
    return JSON.stringify({ version: 1, exportedAt: Date.now(), words: arr }, null, 2);
  }

  async function importJSON(text) {
    let data;
    try { data = JSON.parse(text); }
    catch (e) { throw new Error('文件不是合法的 JSON'); }
    const arr = Array.isArray(data) ? data : data.words;
    if (!Array.isArray(arr)) throw new Error('文件结构不对，找不到 words 数组');
    await init();
    let n = 0;
    await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, 'readwrite');
      const s = t.objectStore(STORE);
      arr.forEach(w => { if (w && w.base) { s.put(w); n++; } });
      t.oncomplete = resolve;
      t.onerror    = () => reject(t.error);
    });
    return n;
  }

  window.Vocab = {
    init, add, remove, has, get, getAll, count, clear, exportJSON, importJSON,
  };
})();
