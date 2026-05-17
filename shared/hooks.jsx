// Shared React hooks + helpers each version uses to wire the demo
// "reader" experience: which segment is currently playing, hover-glossary,
// text-selection floating bar.
//
// Each version owns its visual treatment; the state machine is shared so
// the four prototypes behave consistently.

const { useState, useEffect, useRef, useCallback, useMemo } = React;

// usePlayer — simulates the doc's "Player": which segment is active,
// playing/paused, progress within the segment (0..1), and a "completed"
// flag that surfaces the [重读本段] [继续整篇] buttons at the segment tail.
function usePlayer(article, opts = {}) {
  const { wordsPerSec = 2.6 } = opts;
  const [activeIdx, setActiveIdx] = useState(2);   // demo starts mid-article
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0.55);  // 0..1 within segment
  const [showTail, setShowTail] = useState(false);

  // Advance demo progress smoothly while playing. When a segment ends,
  // surface the tail buttons for ~1.4s, then auto-advance.
  useEffect(() => {
    if (!playing) return;
    const seg = article.segments[activeIdx];
    if (!seg) return;
    const duration = (seg.wordCount / wordsPerSec) * 1000;
    let raf;
    let start = performance.now() - progress * duration;
    const tick = (now) => {
      const t = (now - start) / duration;
      if (t >= 1) {
        setProgress(1);
        setShowTail(true);
        setPlaying(false);
        return;
      }
      setProgress(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line
  }, [playing, activeIdx]);

  const replay = useCallback(() => {
    setProgress(0); setShowTail(false); setPlaying(true);
  }, []);
  const next = useCallback(() => {
    setActiveIdx(i => Math.min(article.segments.length - 1, i + 1));
    setProgress(0); setShowTail(false); setPlaying(true);
  }, [article.segments.length]);
  const jumpTo = useCallback((idx) => {
    setActiveIdx(idx); setProgress(0); setShowTail(false); setPlaying(true);
  }, []);
  const toggle = useCallback(() => setPlaying(p => !p), []);

  return { activeIdx, playing, progress, showTail, replay, next, jumpTo, toggle, setPlaying };
}

// Word — renders a single token; level adds `.word.lv-<level>` classes
// + a hover tooltip with the gloss. Renders nothing fancy for non-words.
// Each version can override by passing its own className/tooltip renderer.
function Word({ token, segIdx, tokIdx, onHover, onLeave, activeWord, dim }) {
  if (!token.isWord) return token.raw;
  const isActive = activeWord && activeWord.segIdx === segIdx && activeWord.tokIdx === tokIdx;
  const cls = ['word'];
  if (token.level) cls.push('lv-' + token.level);
  if (isActive) cls.push('is-active');
  if (dim) cls.push('is-dim');
  return (
    <span
      className={cls.join(' ')}
      data-level={token.level || ''}
      onMouseEnter={token.level ? (e) => onHover && onHover(e, token) : undefined}
      onMouseLeave={token.level ? () => onLeave && onLeave() : undefined}
    >{token.raw}</span>
  );
}

// useGlossPopover — tracks which word the mouse is hovering, plus a
// pinned demo target (so the screenshot looks alive even before the user
// touches anything).
function useGlossPopover(initialPin = null) {
  const [hover, setHover] = useState(initialPin);   // {token, x, y, rect}
  const onHover = useCallback((e, token) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover({ token, rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width } });
  }, []);
  const onLeave = useCallback(() => setHover(null), []);
  return { hover, setHover, onHover, onLeave };
}

// useSelection — tracks a (faked) text selection range + bar position,
// so we can show the floating "🔊 重读所选" pill.
function useSelectionBar(initialDemo = null) {
  const [sel, setSel] = useState(initialDemo);   // {text, x, y}
  return { sel, setSel };
}

Object.assign(window, { usePlayer, Word, useGlossPopover, useSelectionBar });
