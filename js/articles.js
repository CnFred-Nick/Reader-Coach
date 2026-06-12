// Follow Me · articles.js
// 文章库：保存每篇粘贴/抓取过的文章到 IndexedDB，纯本地、不上传。
// 重复保存（按内容 hash）会更新 lastReadAt 和 readCount，不会产生重复条目。
//
// 数据结构：
//   {
//     id:         'a_<hash>',        // 主键，基于内容 hash
//     title:      string,
//     text:       string,             // 原始文本
//     mode:       'segments' | 'doc',
//     source:     string?,            // 抓取来源 URL
//     wordCount:  number,             // 英文词数
//     cnCharCount:number,             // 中文字符数
//     createdAt:  number,             // 首次保存时间
//     lastReadAt: number,             // 最近打开时间
//     readCount:  number,             // 打开次数
//   }

(() => {
  const DB_NAME    = 'rc-articles';
  const DB_VERSION = 1;
  const STORE      = 'articles';

  let db = null;
  let initPromise = null;

  // ── 工具 ───────────────────────────────────────────
  function djb2(str) {
    // 简单 djb2，足够防重复；不需要密码学安全
    let h = 5381;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h) + str.charCodeAt(i);
      h |= 0;
    }
    return (h >>> 0).toString(36);
  }
  function makeId(text) {
    // 取文本前 4000 字符 hash，避免极长文本算两遍
    return 'a_' + djb2(text.slice(0, 4000)) + djb2(text.length + '|' + text.slice(-200));
  }
  function countWords(text) {
    return (text.match(/[A-Za-z][A-Za-z'’-]*/g) || []).length;
  }
  function countCN(text) {
    return (text.match(/[一-鿿]/g) || []).length;
  }
  function deriveTitle(text, fallback = '') {
    const firstLine = text.trim().split(/\n+/)[0] || '';
    let t = firstLine.replace(/^#+\s*/, '').slice(0, 80).trim();
    if (!t) t = fallback || text.trim().slice(0, 40);
    if (!t) t = 'Untitled';
    return t;
  }

  // ── DB ─────────────────────────────────────────────
  function init() {
    if (initPromise) return initPromise;
    initPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) {
          const s = d.createObjectStore(STORE, { keyPath: 'id' });
          s.createIndex('lastReadAt', 'lastReadAt', { unique: false });
          s.createIndex('createdAt',  'createdAt',  { unique: false });
        }
      };
      req.onsuccess = () => { db = req.result; resolve(); };
      req.onerror   = () => reject(req.error);
    });
    return initPromise;
  }
  function tx(mode) { return db.transaction(STORE, mode).objectStore(STORE); }

  function get(id) {
    return new Promise(async (resolve) => {
      await init();
      const r = tx('readonly').get(id);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror   = () => resolve(null);
    });
  }

  async function save({ text, title, mode = 'segments', source = '' }) {
    if (!text || !text.trim()) return null;
    await init();
    const id = makeId(text);
    const existing = await get(id);
    const now = Date.now();
    const article = existing ? { ...existing } : {
      id,
      text,
      createdAt: now,
      readCount: 0,
      wordCount: countWords(text),
      cnCharCount: countCN(text),
    };
    article.title       = title || existing?.title || deriveTitle(text);
    article.mode        = mode;
    article.source      = source || existing?.source || '';
    article.lastReadAt  = now;
    article.readCount   = (existing?.readCount || 0) + 1;
    return new Promise((resolve) => {
      const r = tx('readwrite').put(article);
      r.onsuccess = () => resolve(article);
      r.onerror   = () => resolve(article);
    });
  }

  async function remove(id) {
    await init();
    return new Promise((resolve) => {
      const r = tx('readwrite').delete(id);
      r.onsuccess = () => resolve();
      r.onerror   = () => resolve();
    });
  }

  async function clear() {
    await init();
    return new Promise((resolve) => {
      const r = tx('readwrite').clear();
      r.onsuccess = () => resolve();
      r.onerror   = () => resolve();
    });
  }

  async function getAll() {
    await init();
    return new Promise((resolve) => {
      const r = tx('readonly').getAll();
      r.onsuccess = () => {
        const arr = r.result || [];
        arr.sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0));
        resolve(arr);
      };
      r.onerror = () => resolve([]);
    });
  }

  async function count() {
    await init();
    return new Promise((resolve) => {
      const r = tx('readonly').count();
      r.onsuccess = () => resolve(r.result || 0);
      r.onerror   = () => resolve(0);
    });
  }

  async function exportJSON() {
    const all = await getAll();
    return JSON.stringify({ version: 1, exportedAt: Date.now(), articles: all }, null, 2);
  }
  async function importJSON(text) {
    let data; try { data = JSON.parse(text); }
    catch { throw new Error('文件不是合法的 JSON'); }
    const arr = Array.isArray(data) ? data : data.articles;
    if (!Array.isArray(arr)) throw new Error('数据结构不对：找不到 articles 数组');
    await init();
    let n = 0;
    await new Promise((resolve) => {
      const t = db.transaction(STORE, 'readwrite');
      const s = t.objectStore(STORE);
      arr.forEach(a => {
        if (a && a.id && typeof a.text === 'string') { s.put(a); n++; }
      });
      t.oncomplete = resolve;
      t.onerror    = resolve;
    });
    return n;
  }

  window.Articles = {
    init, save, get, remove, clear, getAll, count, exportJSON, importJSON,
    deriveTitle, makeId,
  };
})();
