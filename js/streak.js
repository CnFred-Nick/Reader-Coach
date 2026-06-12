// Follow Me · streak.js
// 打卡数据层：IndexedDB 存"按日"明细，localStorage 存元信息（连续/最长/totals）。
// 纯本地，不上传任何数据。
//
// 打卡判定门槛（满足任一即视为今日已打卡）：
//   - 累计听读时长  ≥ 300 秒（5 分钟）
//   - 完整朗读段落  ≥ 10 段
//   - 新加生词     ≥ 3 个

(() => {
  const DB_NAME    = 'rc-streak';
  const DB_VERSION = 1;
  const STORE      = 'days';
  const META_KEY   = 'rc-streak-meta';

  const THRESH = { seconds: 300, segments: 10, words: 3 };

  let db = null;
  let initPromise = null;
  let todayCache = null;        // 当天对象（in-memory，待节流落盘）
  let dirty = false;
  let flushTimer = null;

  // ── 内部工具 ───────────────────────────────────────
  function todayStr(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function daysBetween(a, b) {
    // a, b 都是 "YYYY-MM-DD"，返回 (b - a) 的天数
    const [ay, am, ad] = a.split('-').map(Number);
    const [by, bm, bd] = b.split('-').map(Number);
    const da = Date.UTC(ay, am - 1, ad);
    const db_ = Date.UTC(by, bm - 1, bd);
    return Math.round((db_ - da) / 86400000);
  }
  function isChecked(d) {
    return (d.seconds   >= THRESH.seconds)
        || (d.segments  >= THRESH.segments)
        || (d.newWords  >= THRESH.words);
  }
  function getMeta() {
    try {
      const m = JSON.parse(localStorage.getItem(META_KEY) || 'null');
      if (m && typeof m === 'object') return m;
    } catch {}
    return { current: 0, longest: 0, lastDate: null,
             totals: { seconds: 0, articles: 0, segments: 0, words: 0 } };
  }
  function saveMeta(m) {
    localStorage.setItem(META_KEY, JSON.stringify(m));
  }

  // ── IndexedDB 操作 ─────────────────────────────────
  function init() {
    if (initPromise) return initPromise;
    initPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) {
          d.createObjectStore(STORE, { keyPath: 'date' });
        }
      };
      req.onsuccess = async () => {
        db = req.result;
        await loadToday();
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
    return initPromise;
  }
  function tx(mode) {
    return db.transaction(STORE, mode).objectStore(STORE);
  }
  function getDay(date) {
    return new Promise((resolve) => {
      const req = tx('readonly').get(date);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror   = () => resolve(null);
    });
  }
  function putDay(d) {
    return new Promise((resolve) => {
      const req = tx('readwrite').put(d);
      req.onsuccess = () => resolve();
      req.onerror   = () => resolve();
    });
  }
  function getRange(fromDate, toDate) {
    return new Promise((resolve) => {
      const range = IDBKeyRange.bound(fromDate, toDate);
      const req = tx('readonly').getAll(range);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror   = () => resolve([]);
    });
  }

  async function loadToday() {
    const t = todayStr();
    const existing = await getDay(t);
    todayCache = existing || { date: t, seconds: 0, articles: 0, segments: 0, newWords: 0, checked: false };
  }

  // ── 节流落盘 ───────────────────────────────────────
  function scheduleFlush() {
    dirty = true;
    if (flushTimer) return;
    flushTimer = setTimeout(() => { flushTimer = null; flush(); }, 5000);
  }
  async function flush() {
    if (!dirty || !todayCache) return;
    dirty = false;
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    // 处理可能的"跨日"——内存里 today 是旧日期，先存它再开新一天
    const realToday = todayStr();
    if (todayCache.date !== realToday) {
      await putDay(todayCache);
      await loadToday();
    } else {
      await putDay(todayCache);
    }
  }

  // ── 核心：累加打卡数据 ──────────────────────────────
  function bumpCheckedIfNeeded() {
    if (todayCache.checked) return false;          // 早就打过了
    if (!isChecked(todayCache)) return false;      // 还没达标
    todayCache.checked = true;

    // 更新连续天数 / 最长 / lastDate
    const meta = getMeta();
    const t = todayCache.date;
    if (!meta.lastDate) {
      meta.current = 1;
    } else if (meta.lastDate === t) {
      // 不该发生（checked 是单向的），保险处理
      meta.current = Math.max(meta.current, 1);
    } else {
      const gap = daysBetween(meta.lastDate, t);
      meta.current = gap === 1 ? (meta.current + 1) : 1;
    }
    if (meta.current > meta.longest) meta.longest = meta.current;
    meta.lastDate = t;
    saveMeta(meta);
    return true;
  }

  function addSeconds(n) {
    if (!todayCache || n <= 0) return;
    todayCache.seconds += n;
    const meta = getMeta();
    meta.totals.seconds += n;
    saveMeta(meta);
    const justChecked = bumpCheckedIfNeeded();
    scheduleFlush();
    if (justChecked) fireCheckedEvent();
  }
  function addSegment() {
    if (!todayCache) return;
    todayCache.segments += 1;
    const meta = getMeta();
    meta.totals.segments += 1;
    saveMeta(meta);
    const justChecked = bumpCheckedIfNeeded();
    scheduleFlush();
    if (justChecked) fireCheckedEvent();
  }
  function addArticle() {
    if (!todayCache) return;
    todayCache.articles += 1;
    const meta = getMeta();
    meta.totals.articles += 1;
    saveMeta(meta);
    scheduleFlush();
  }
  function addWord() {
    if (!todayCache) return;
    todayCache.newWords += 1;
    const meta = getMeta();
    meta.totals.words += 1;
    saveMeta(meta);
    const justChecked = bumpCheckedIfNeeded();
    scheduleFlush();
    if (justChecked) fireCheckedEvent();
  }

  function fireCheckedEvent() {
    window.dispatchEvent(new CustomEvent('streak:checked', {
      detail: { ...todayCache, meta: getMeta() }
    }));
  }

  // ── 读取 ───────────────────────────────────────────
  async function getToday() {
    await init();
    return { ...todayCache };
  }
  async function getDisplayStreak() {
    await init();
    const meta = getMeta();
    if (!meta.lastDate) return { current: 0, broken: false };
    const gap = daysBetween(meta.lastDate, todayStr());
    if (gap > 1) return { current: 0, broken: true, lastDate: meta.lastDate, prev: meta.current };
    return { current: meta.current, broken: false };
  }

  async function getLastNDays(n = 84) {
    await init();
    const today = new Date();
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(today); d.setDate(today.getDate() - i);
      out.push(todayStr(d));
    }
    const fromDate = out[0];
    const toDate   = out[out.length - 1];
    const rows = await getRange(fromDate, toDate);
    const byDate = {};
    rows.forEach(r => { byDate[r.date] = r; });
    // 今天的 in-memory 数据可能比 IndexedDB 新
    if (todayCache) byDate[todayCache.date] = todayCache;
    return out.map(date => byDate[date] ||
      { date, seconds: 0, articles: 0, segments: 0, newWords: 0, checked: false });
  }

  async function exportJSON() {
    await init();
    await flush();
    const all = await new Promise((resolve) => {
      const req = tx('readonly').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror   = () => resolve([]);
    });
    return JSON.stringify({
      version: 1, exportedAt: Date.now(),
      meta: getMeta(), days: all,
    }, null, 2);
  }
  async function importJSON(text) {
    let data; try { data = JSON.parse(text); }
    catch { throw new Error('文件不是合法的 JSON'); }
    if (!data || !Array.isArray(data.days)) throw new Error('数据结构不对');
    await init();
    await new Promise((resolve) => {
      const t = db.transaction(STORE, 'readwrite');
      const s = t.objectStore(STORE);
      data.days.forEach(d => { if (d && d.date) s.put(d); });
      t.oncomplete = resolve;
      t.onerror    = resolve;
    });
    if (data.meta) saveMeta(data.meta);
    await loadToday();
    return data.days.length;
  }

  // ── 暴露 API ───────────────────────────────────────
  window.Streak = {
    init, addSeconds, addSegment, addArticle, addWord,
    getToday, getDisplayStreak, getMeta, getLastNDays,
    flush, exportJSON, importJSON,
    THRESH,
    todayStr,
  };

  // 页面隐藏 / 关闭时强制落盘
  window.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('beforeunload',   () => { flush(); });
})();
