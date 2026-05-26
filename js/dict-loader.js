// Follow Me · dict-loader.js
// 按需加载 dict/*.json，IndexedDB 持久缓存，替代内嵌的 dictionary.js
// 对外暴露 window.DictLoader 和向下兼容的 window.lookupTier()

(() => {
  // ── 常量（与 dictionary.js 保持一致，供 reader.js / app.html 使用）──
  const TIER_ORDER = ['cet4', 'cet6', 'kaoyan', 'ielts', 'gre'];
  const TIER_LABEL = { cet4:'CET-4', cet6:'CET-6', kaoyan:'考研', ielts:'雅思托福', gre:'GRE' };
  const TIER_COLOR = { cet4:'#6EC1FF', cet6:'#A78BFA', kaoyan:'#F472B6', ielts:'#FB923C', gre:'#EF4444' };

  window.TIER_ORDER = TIER_ORDER;
  window.TIER_LABEL = TIER_LABEL;
  window.TIER_COLOR = TIER_COLOR;

  // ── IndexedDB 配置 ─────────────────────────────────────────────────────
  const DB_NAME      = 'rc-dict';
  const DB_VERSION   = 1;
  const DICT_VERSION = '1.0';   // 词典文件更新时递增，触发重新下载

  let db = null;
  const loaded = {};            // tier → { word: { pos, gloss } }
  const loading = {};           // tier → Promise（防止并发重复 fetch）

  // ── IndexedDB helpers ──────────────────────────────────────────────────
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = e => {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('tiers')) {
          d.createObjectStore('tiers');
        }
      };
      req.onsuccess = e => resolve(e.target.result);
      req.onerror   = ()  => reject(req.error);
    });
  }

  function dbGet(tier) {
    return new Promise(resolve => {
      try {
        const req = db.transaction('tiers', 'readonly').objectStore('tiers').get(tier);
        req.onsuccess = e => {
          const rec = e.target.result;
          resolve(rec && rec.version === DICT_VERSION ? rec.data : null);
        };
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }

  function dbPut(tier, data) {
    try {
      const tx = db.transaction('tiers', 'readwrite');
      tx.objectStore('tiers').put({ version: DICT_VERSION, data }, tier);
    } catch { /* 写缓存失败不影响使用 */ }
  }

  // ── 词形还原（简化 suffix stripping）─────────────────────────────────
  const SUFFIXES = [
    [/ies$/,    'y'],  [/ied$/,    'y'],
    [/ves$/,    'f'],  [/oes$/,    'o'],
    [/s$/,       ''],  [/ed$/,    'e'],
    [/ed$/,      ''],  [/ing$/,   'e'],
    [/ing$/,     ''],  [/er$/,    'e'],
    [/er$/,      ''],  [/est$/,   'e'],
    [/est$/,     ''],  [/ly$/,     ''],
    [/ness$/,    ''],  [/ment$/,   ''],
    [/tion$/,    ''],  [/ation$/,  ''],
    [/ity$/,     ''],  [/ible$/,   ''],
    [/able$/,    ''],  [/ful$/,    ''],
    [/less$/,    ''],  [/ize$/,    ''],
    [/ise$/,     ''],
  ];

  function lemmatize(w) {
    for (const [re, rep] of SUFFIXES) {
      if (re.test(w)) {
        const base = w.replace(re, rep);
        if (base.length < 3) continue;
        for (const tier of TIER_ORDER) {
          if (loaded[tier]?.[base]) {
            return { tier, base, entry: loaded[tier][base] };
          }
        }
      }
    }
    return null;
  }

  // ── 加载单个档位 ───────────────────────────────────────────────────────
  async function loadTier(tier) {
    if (loaded[tier]) return;
    if (loading[tier]) return loading[tier];

    loading[tier] = (async () => {
      // 1. IndexedDB 缓存
      if (db) {
        const cached = await dbGet(tier);
        if (cached) { loaded[tier] = cached; return; }
      }

      // 2. fetch 静态文件（路径相对于 HTML 文件位置）
      const res = await fetch(`dict/${tier}.json`);
      if (!res.ok) throw new Error(`dict/${tier}.json 加载失败 (${res.status})`);
      const data = await res.json();
      loaded[tier] = data;

      // 3. 异步写入缓存（不阻塞主流程）
      if (db) dbPut(tier, data);
    })();

    return loading[tier];
  }

  // ── 公开 API ───────────────────────────────────────────────────────────
  const DictLoader = {
    async init() {
      try {
        db = await openDB();
      } catch {
        db = null;   // IndexedDB 不可用（隐私模式等），降级为纯内存
      }
    },

    // 预加载指定档位，不传则加载全部
    async load(tiers = TIER_ORDER) {
      await Promise.all(tiers.map(loadTier));
    },

    // 查词：直接命中 → lemmatize → null
    lookup(word) {
      const w = word.toLowerCase();
      for (const tier of TIER_ORDER) {
        if (loaded[tier]?.[w]) {
          return { tier, base: w, entry: loaded[tier][w] };
        }
      }
      return lemmatize(w);
    },

    // 已加载的档位列表
    loadedTiers() {
      return TIER_ORDER.filter(t => !!loaded[t]);
    },
  };

  window.DictLoader = DictLoader;

  // 向下兼容 dictionary.js 的接口，reader.js 调用此函数无需改动
  window.lookupTier = (word) => {
    const hit = DictLoader.lookup(word);
    if (!hit) return null;
    return { tier: hit.tier, base: hit.base, entry: hit.entry };
  };
})();
