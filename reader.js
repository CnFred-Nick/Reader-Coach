// Follow Me · prototype core logic.
// Segmenter, tokenizer, leveler, renderer, TTS-backed player, hover
// glossary, and selection-bar — all the modules from §3 of the design doc,
// implemented in vanilla JS for the single-file prototype.

(() => {

// ── Segmenter ──────────────────────────────────────────────
// Heuristic, two-pass: hard-split on . ! ? 。！？ (with abbreviation +
// quotation-mark safety), then soft-split runs >TARGET_MAX on commas /
// semicolons / colons / em-dashes. Stragglers shorter than 3 words merge
// back into the previous chunk if it leaves us within TARGET_MAX × 1.15.

const TARGET_MIN = 8;
const TARGET_MAX = 22;
const TAIL_MAX = TARGET_MAX * 1.15;

function wordCount(s) {
  return (s.match(/[A-Za-z][A-Za-z'\u2019-]*/g) || []).length;
}

function splitSentences(p) {
  // Place a fence after every ".?!。！？" that's followed by whitespace +
  // capital letter / end-of-string / quote. Avoids breaking "Dr." or "U.S.".

  // Known multi-letter abbreviations that end with "."
  const ABBREVS = /^(Dr|Mr|Mrs|Ms|Prof|Jr|Sr|St|vs|etc|approx|Dept|Est|Govt|Intl|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec|No|Vol|Ave|Blvd|Rd|Sq|Inc|Ltd|Corp|Co|Fig|pp|ed|eds|cf|al)$/i;

  const out = [];
  let buf = '';
  for (let i = 0; i < p.length; i++) {
    buf += p[i];
    if (/[.!?。！？]/.test(p[i])) {
      // Eat trailing close-quote / paren.
      while (i + 1 < p.length && /["’‘')\]]/.test(p[i+1])) { buf += p[++i]; }

      // Skip abbreviations:
      // 1. Single uppercase letter → U. S. A. (parts of U.S., U.K., etc.)
      // 2. Known abbreviation list → Dr. Mr. Jan. Inc. etc.
      const wordMatch = buf.match(/\b([A-Za-z]+)\.$/);
      if (wordMatch) {
        const word = wordMatch[1];
        if ((word.length === 1 && /[A-Z]/.test(word)) || ABBREVS.test(word)) continue;
      }

      const next = p.slice(i + 1).match(/^\s+(\S)/);
      if (!next || /[A-Z\u4e00-\u9fff]/.test(next[1])) {
        out.push(buf.trim()); buf = '';
      }
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function softSplit(s) {
  // Split on , ; : — but keep the punctuation glued to the left side.
  const parts = s.split(/(?<=[,;:—])\s+/);
  // Greedy-merge until we'd exceed TARGET_MAX.
  const merged = [];
  let cur = '';
  for (const p of parts) {
    const trial = cur ? cur + ' ' + p : p;
    if (wordCount(trial) > TARGET_MAX && cur) {
      merged.push(cur); cur = p;
    } else {
      cur = trial;
    }
  }
  if (cur) merged.push(cur);
  // Tail cleanup.
  if (merged.length >= 2) {
    const tail = merged[merged.length - 1];
    const prev = merged[merged.length - 2];
    if (wordCount(tail) < 3 && wordCount(prev + ' ' + tail) <= TAIL_MAX) {
      merged[merged.length - 2] = prev + ' ' + tail;
      merged.pop();
    }
  }
  return merged;
}

function segment(text) {
  const paragraphs = text.split(/\n\s*\n+|\r\n/).map(s => s.trim()).filter(Boolean);
  const segs = [];
  for (const p of paragraphs) {
    for (const s of splitSentences(p)) {
      if (wordCount(s) <= TARGET_MAX) segs.push(s);
      else segs.push(...softSplit(s));
    }
  }
  return segs;
}

// ── Tokenizer + Leveler ────────────────────────────────────

function tokenize(text) {
  // Each token is either a word (letters/apostrophes/hyphens) or
  // a run of non-word characters (punct/spaces).
  const re = /([A-Za-z][A-Za-z'\u2019-]*)|([^A-Za-z]+)/g;
  const tokens = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m[1]) {
      const hit = window.lookupTier(m[1]);
      tokens.push({
        raw: m[1], isWord: true,
        level: hit ? hit.tier : null,
        base: hit ? hit.base : m[1].toLowerCase(),
        entry: hit ? hit.entry : null,
      });
    } else {
      tokens.push({ raw: m[2], isWord: false });
    }
  }
  return tokens;
}

// ── Renderer ───────────────────────────────────────────────

function renderArticle(rawText, opts = {}) {
  const segs = segment(rawText);
  const out = [];
  let firstWord = true;
  for (let i = 0; i < segs.length; i++) {
    const text = segs[i];
    const tokens = tokenize(text);
    const segEl = document.createElement('div');
    segEl.className = 'seg';
    segEl.dataset.idx = i;
    segEl.innerHTML = `
      <span class="seg-bar"></span>
      <span class="seg-num">${i + 1}.</span>
      <p></p>
      <div class="seg-tail">
        <button class="btn-tail seg-tool" data-act="replay" title="重读本段" aria-label="重读本段">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>
        </button>
        <button class="btn-tail seg-tool" data-act="shadow" title="跟读训练" aria-label="跟读训练">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8"/></svg>
        </button>
        <button class="btn-tail seg-tool" data-act="more" title="更多操作" aria-label="更多操作" aria-expanded="false">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>
        </button>
        <div class="seg-more-menu" hidden>
          <button data-act="share">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
            生成朗读卡片
          </button>
        </div>
      </div>
    `;
    const p = segEl.querySelector('p');
    for (const tok of tokens) {
      if (!tok.isWord) {
        p.appendChild(document.createTextNode(tok.raw));
      } else if (tok.level) {
        const span = document.createElement('span');
        span.className = 'word lv-' + tok.level;
        span.dataset.level = tok.level;
        span.dataset.base = tok.base;
        span.dataset.pos = tok.entry.pos;
        span.dataset.gloss = tok.entry.gloss;
        span.textContent = tok.raw;
        p.appendChild(span);
      } else {
        const span = document.createElement('span');
        span.textContent = tok.raw;
        p.appendChild(span);
      }
    }
    out.push({ el: segEl, text, tokens, wordCount: wordCount(text) });
  }
  return out;
}

function articleStats(segs) {
  let total = 0;
  const counts = { cet4:0, cet6:0, kaoyan:0, ielts:0, gre:0 };
  for (const s of segs) {
    for (const t of s.tokens) {
      if (t.isWord) total++;
      if (t.level) counts[t.level]++;
    }
  }
  return { total, counts, flagged: Object.values(counts).reduce((a,b)=>a+b,0) };
}

// ── Threshold (which tiers to render as colored) ───────────

function applyThreshold(rootEl, threshold) {
  const minIdx = TIER_ORDER.indexOf(threshold);
  rootEl.querySelectorAll('.word[data-level]').forEach(w => {
    const idx = TIER_ORDER.indexOf(w.dataset.level);
    w.classList.toggle('below-threshold', idx < minIdx);
  });
}

// ── Player (TTS via Web Speech API) ────────────────────────
// Wraps SpeechSynthesis as a "Player" with a current segment cursor,
// play/pause/stop, and tail-button reveal at segment end. Voice/rate
// reconfigurable mid-playback.

function createPlayer({ segments, root, config, onProgress, onSegmentChange }) {
  let cursor = 0;
  let playing = false;
  let currentUtter = null;
  let rafId = null;
  let utterStart = 0;
  let utterEstMs = 0;

  function getVoice() {
    const voices = speechSynthesis.getVoices();
    if (!voices.length) return null;
    if (config.voiceURI) {
      const v = voices.find(v => v.voiceURI === config.voiceURI);
      if (v) return v;
    }
    // Prefer the first English voice.
    return voices.find(v => /en[-_]/i.test(v.lang)) || voices[0];
  }

  function setActive(idx, completed = false) {
    root.querySelectorAll('.seg.is-active').forEach(e => e.classList.remove('is-active','is-completed'));
    const el = root.querySelector(`.seg[data-idx="${idx}"]`);
    if (el) {
      el.classList.add('is-active');
      if (completed) el.classList.add('is-completed');
    }
    onSegmentChange && onSegmentChange(idx);
  }

  function warmQueue(idx) {
    if (!window.TTSClient?.prefetchMany) return;
    const upcoming = segments.slice(idx + 1, idx + 4).map(segment => segment.text);
    TTSClient.prefetchMany(upcoming, {
      rate: config.rate,
      voice: config.voiceURI || undefined,
    });
  }

  function speak(idx) {
    cursor = idx;
    setActive(cursor);
    if (cursor >= segments.length) { stop(); return; }
    const seg = segments[cursor];
    warmQueue(cursor);
    utterStart = performance.now();
    utterEstMs = (seg.wordCount / (2.6 * config.rate)) * 1000;

    function onSegEnd() {
      currentUtter = null;
      setActive(cursor, true);
      onProgress && onProgress(cursor, 1);
      setTimeout(() => {
        if (!playing || currentUtter) return;
        if (root.querySelector(`.seg[data-idx="${cursor}"]`)?.classList.contains('is-completed')) {
          if (cursor + 1 < segments.length) speak(cursor + 1);
          else stop();
        }
      }, config.gap);
    }

    if (window.TTSClient) {
      // ── 云端 TTS 路径 ──────────────────────────────────
      const token = {};            // 用于检测是否已被 stop() 取消
      currentUtter = token;
      tickProgress();
      TTSClient.speak(seg.text, { rate: config.rate, voice: config.voiceURI || undefined })
        .then(() => { if (currentUtter === token) onSegEnd(); })
        .catch((err) => {
          if (currentUtter !== token) return;
          currentUtter = null;
          console.warn('[TTS] segment failed, skipping:', err && err.message);
          // 失败也别卡住整篇：等 gap 后跳到下一段
          setTimeout(() => {
            if (!playing) return;
            if (cursor + 1 < segments.length) speak(cursor + 1);
            else stop();
          }, config.gap);
        });
    } else {
      // ── Web Speech 降级路径 ────────────────────────────
      const u = new SpeechSynthesisUtterance(seg.text);
      const v = getVoice();
      if (v) u.voice = v;
      u.rate = config.rate; u.pitch = 1;
      u.lang = (v && v.lang) || 'en-US';
      currentUtter = u;
      u.onend   = () => { if (u !== currentUtter) return; onSegEnd(); };
      u.onerror = () => { currentUtter = null; };
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      tickProgress();
    }
  }

  function tickProgress() {
    cancelAnimationFrame(rafId);
    let prefetched = false;
    const loop = () => {
      if (!currentUtter || !playing) return;
      const t = Math.min(1, (performance.now() - utterStart) / utterEstMs);
      onProgress && onProgress(cursor, t);
      // Keep the immediate next segment warm if the initial queue was interrupted.
      if (!prefetched && t >= 0.35 && window.TTSClient?.prefetch) {
        const next = cursor + 1;
        if (next < segments.length) {
          TTSClient.prefetch(segments[next].text, { rate: config.rate, voice: config.voiceURI || undefined });
          prefetched = true;
        }
      }
      if (t < 1) rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  function play() {
    if (playing && currentUtter) return;
    playing = true;
    if (!window.TTSClient && speechSynthesis.paused) {
      speechSynthesis.resume();
      utterStart = performance.now() - utterEstMs * 0;
      tickProgress();
    } else if (!currentUtter) {
      speak(cursor);
    }
  }
  function pause() {
    playing = false;
    if (window.TTSClient) {
      TTSClient.stop({ clearQueue: false });
      currentUtter = null;
    } else if (speechSynthesis.speaking && !speechSynthesis.paused) {
      speechSynthesis.pause();
    }
  }
  function toggle() { playing ? pause() : play(); }
  function stop() {
    playing = false;
    cancelAnimationFrame(rafId);
    if (currentUtter) currentUtter._cancelled = true;
    if (window.TTSClient) TTSClient.stop();
    else speechSynthesis.cancel();
    currentUtter = null;
  }
  function replay() {
    stop(); playing = true; speak(cursor);
  }
  function next() {
    if (cursor + 1 < segments.length) { stop(); playing = true; speak(cursor + 1); }
  }
  function prev() {
    if (cursor > 0) { stop(); playing = true; speak(cursor - 1); }
  }
  function jumpTo(idx) {
    stop(); playing = true; speak(idx);
  }
  function speakText(text) {
    const wasPlaying = playing;
    stop();
    if (window.TTSClient) {
      TTSClient.speak(text, { rate: config.rate, voice: config.voiceURI || undefined })
        .then(() => { if (wasPlaying) { playing = true; speak(cursor); } })
        .catch(() => {});
    } else {
      const u = new SpeechSynthesisUtterance(text);
      const v = getVoice();
      if (v) u.voice = v;
      u.rate = config.rate;
      u.onend = () => { if (wasPlaying) { playing = true; speak(cursor); } };
      speechSynthesis.speak(u);
    }
  }
  function reconfigure(patch) {
    Object.assign(config, patch);
  }
  function isPlaying() { return playing; }
  function currentIndex() { return cursor; }

  return { play, pause, toggle, stop, replay, next, prev, jumpTo, speakText, reconfigure, isPlaying, currentIndex };
}

// ── Exports ────────────────────────────────────────────────
window.Reader = {
  segment, tokenize, renderArticle, applyThreshold, articleStats, createPlayer, wordCount,
};

})();
