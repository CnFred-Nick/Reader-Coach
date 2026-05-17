// V4 · Editorial — Big confident type, color via highlight (not underline),
// almost no chrome. Just a tiny mark in the top corner and a floating
// playback bar at the bottom. The article is the page.

const V4 = (() => {
  const PAPER  = '#fbfaf6';
  const INK    = '#171513';
  const INK_2  = '#46413c';
  const INK_3  = '#807870';
  const RULE   = '#e7e1d4';

  // Highlight tints — softer, almost watercolor; the doc's pure colors used
  // as the underline-bar accent instead.
  const TINT = {
    cet4:   '#cfe9ff',
    cet6:   '#e0d7ff',
    kaoyan: '#ffd9ec',
    ielts:  '#ffd9b8',
    gre:    '#ffc8c0',
  };

  const styles = {
    root: {
      width:'100%', height:'100%', background: PAPER, color: INK,
      fontFamily:'"Inter Tight","Inter",-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
      overflow:'hidden', position:'relative',
      display:'flex', flexDirection:'column',
    },
    chrome: {
      position:'absolute', top: 28, left: 32, right: 32,
      display:'flex', alignItems:'center', justifyContent:'space-between',
      zIndex: 5,
    },
    mark: {
      display:'flex', alignItems:'center', gap: 10,
      fontSize: 13, fontWeight: 600, letterSpacing: -0.1,
      color: INK,
    },
    markDot: {
      width: 8, height: 8, borderRadius: 2, background: INK,
      transform: 'rotate(45deg)',
    },
    chromeRight: {
      display:'flex', alignItems:'center', gap: 6,
    },
    chip: {
      display:'inline-flex', alignItems:'center', gap: 6,
      padding: '6px 10px', borderRadius: 999, fontSize: 12,
      background: 'transparent', color: INK_2,
      border: `1px solid ${RULE}`, cursor:'pointer',
    },
    body: {
      flex: 1, minHeight: 0, overflow:'hidden',
      display:'grid', gridTemplateColumns:'1fr min(720px, 80%) 1fr',
      paddingTop: 100, paddingBottom: 140,
    },
    col: { gridColumn: '2 / 3', minHeight: 0, overflow:'hidden', position:'relative' },
    kicker: {
      fontSize: 11, fontWeight: 600, letterSpacing: 2.4, textTransform:'uppercase',
      color: INK_3, marginBottom: 14,
      display:'flex', alignItems:'center', gap: 12,
    },
    artTitle: {
      margin: 0,
      fontFamily:'"GT Sectra","Source Serif Pro","Cormorant Garamond",Georgia,serif',
      fontWeight: 500, fontSize: 56, lineHeight: 1.02, letterSpacing: -1.2,
      color: INK,
    },
    byline: {
      marginTop: 14, marginBottom: 36,
      fontSize: 13, color: INK_3, letterSpacing: 0.2,
      display:'flex', alignItems:'center', gap: 10,
    },
    bylineRule: { flex: 1, height: 1, background: RULE },
    // Bottom transport
    transport: {
      position:'absolute', left:'50%', bottom: 32,
      transform: 'translateX(-50%)',
      display:'flex', alignItems:'center', gap: 0,
      padding: 6, borderRadius: 999,
      background: '#171513',
      boxShadow: '0 16px 44px rgba(60,40,15,0.22), 0 0 0 1px rgba(0,0,0,0.04)',
      color: '#fbfaf6',
      zIndex: 6,
    },
    transportBtn: {
      width: 36, height: 36, borderRadius: 999, border: 0, cursor:'pointer',
      background: 'transparent', color: '#fbfaf6',
      display:'inline-flex', alignItems:'center', justifyContent:'center',
    },
    transportPlay: {
      width: 40, height: 40, borderRadius: 999, border: 0, cursor:'pointer',
      background: '#fbfaf6', color: '#171513',
      display:'inline-flex', alignItems:'center', justifyContent:'center',
      margin: '0 4px',
    },
    transportTrack: {
      display:'flex', alignItems:'center', gap: 12,
      padding: '0 18px 0 10px', fontSize: 12,
      minWidth: 260,
    },
  };

  function Word4({ token, onHover, onLeave }) {
    if (!token.isWord) return token.raw;
    if (!token.level) return <span>{token.raw}</span>;
    const bg = TINT[token.level];
    const bar = LEVEL_COLORS[token.level];
    return (
      <span
        className={`word lv-${token.level}`}
        style={{
          position:'relative',
          backgroundColor: bg,
          padding: '0 4px',
          borderRadius: 3,
          cursor: 'help',
          color: INK,
        }}
        onMouseEnter={(e) => onHover(e, token)}
        onMouseLeave={onLeave}
      >{token.raw}<span style={{
        position:'absolute', left: 4, right: 4, bottom: -2,
        height: 2, background: bar, borderRadius: 1,
      }} /></span>
    );
  }

  function Segment({ seg, segIdx, active, completed, onHoverWord, onLeaveWord, onReplay, onNext }) {
    return (
      <div
        style={{
          position:'relative',
          padding: '4px 0 4px',
          margin: '0 0 22px 0',
          opacity: active ? 1 : 0.32,
          transition: 'opacity .3s',
        }}
      >
        {active && (
          <span style={{
            position:'absolute', left: -28, top: 18,
            fontFamily:'"GT Sectra","Source Serif Pro",Georgia,serif',
            fontStyle: 'italic', fontSize: 14, color: INK_3,
            fontVariantNumeric:'tabular-nums',
          }}>{seg.id + 1}.</span>
        )}
        <p style={{
          margin: 0,
          fontFamily:'"GT Sectra","Source Serif Pro","Cormorant Garamond",Georgia,serif',
          fontSize: 26, lineHeight: 1.5, color: INK,
          letterSpacing: -0.3,
          textWrap: 'pretty', fontWeight: 400,
        }}>
          {seg.tokens.map((tok, ti) => (
            <Word4 key={ti} token={tok} onHover={onHoverWord} onLeave={onLeaveWord} />
          ))}
        </p>
        {active && completed && (
          <div style={{
            display:'flex', gap: 14, marginTop: 18, alignItems:'center',
            fontFamily:'"Inter Tight","Inter",sans-serif',
          }}>
            <button onClick={onReplay} style={{
              display:'inline-flex', alignItems:'center', gap: 8,
              padding: '8px 14px 8px 12px', borderRadius: 999,
              background: 'transparent', color: INK,
              border: `1px solid ${INK}`, fontSize: 13, cursor:'pointer',
              fontWeight: 500,
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>
              Replay this passage
            </button>
            <button onClick={onNext} style={{
              display:'inline-flex', alignItems:'center', gap: 8,
              padding: '8px 16px 8px 16px', borderRadius: 999,
              background: INK, color: PAPER, border: 0, fontSize: 13, cursor:'pointer',
              fontWeight: 500,
            }}>
              Continue
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
            <span style={{ color: INK_3, fontSize: 12 }}>or simply listen</span>
          </div>
        )}
      </div>
    );
  }

  function GlossPopover({ hover }) {
    if (!hover) return null;
    const { token, rect } = hover;
    const left = rect.left + rect.width / 2;
    const top = rect.top - 10;
    const color = LEVEL_COLORS[token.level];
    return (
      <div style={{
        position: 'fixed', left, top, transform: 'translate(-50%, -100%)',
        zIndex: 50, pointerEvents: 'none',
        fontFamily:'"Inter Tight","Inter",sans-serif',
      }}>
        <div style={{
          background: PAPER, border: `1px solid ${INK}`,
          borderRadius: 6, padding: '10px 14px',
          boxShadow: '0 12px 36px rgba(40,30,20,0.18)',
          minWidth: 180, color: INK,
        }}>
          <div style={{ display:'flex', alignItems:'baseline', gap: 10, marginBottom: 4 }}>
            <span style={{
              fontFamily:'"GT Sectra","Source Serif Pro",Georgia,serif',
              fontSize: 17, fontWeight: 500,
            }}>{token.raw}</span>
            <span style={{ fontStyle:'italic', fontSize: 11.5, color: INK_3 }}>adj.</span>
            <span style={{ flex: 1 }} />
            <span style={{
              display:'inline-flex', alignItems:'center', gap: 5,
              fontSize: 10.5, fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase',
              color,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: color }} />
              {LEVEL_LABELS[token.level]}
            </span>
          </div>
          <div style={{
            fontFamily:'"GT Sectra","Source Serif Pro",Georgia,serif',
            fontSize: 15, color: INK,
          }}>{token.gloss}</div>
        </div>
      </div>
    );
  }

  function App() {
    const article = ARTICLE;
    const stats = useMemo(() => articleStats(article), [article]);
    const { activeIdx, playing, progress, showTail, replay, next, toggle } = usePlayer(article);
    const { hover, setHover, onHover, onLeave } = useGlossPopover();
    const readerRef = useRef(null);

    useEffect(() => {
      const tick = setTimeout(() => {
        const els = readerRef.current?.querySelectorAll('.word.lv-gre');
        const el = els && els[0];
        if (el) {
          const r = el.getBoundingClientRect();
          setHover({
            token: { raw: el.textContent, level: 'gre', gloss: '秘密的；私下进行的' },
            rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width },
          });
        }
      }, 80);
      return () => clearTimeout(tick);
    }, [setHover]);

    return (
      <div style={styles.root}>
        {/* Minimal chrome */}
        <div style={styles.chrome}>
          <div style={styles.mark}>
            <span style={styles.markDot} />
            Reader Coach
            <span style={{ color: INK_3, fontWeight: 400 }}>· 跟读侠</span>
          </div>
          <div style={styles.chromeRight}>
            <button style={styles.chip}>
              Threshold · ≥ CET-4
            </button>
            <button style={styles.chip}>
              Eleanor · 1.0×
            </button>
            <button style={{ ...styles.chip, background: INK, color: PAPER, border:`1px solid ${INK}` }}>
              + Paste new
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={styles.body}>
          <div style={styles.col} ref={readerRef}>
            <div style={styles.kicker}>
              <span>An Essay</span>
              <span style={{ width: 20, height: 1, background: RULE }} />
              <span>10 passages</span>
              <span style={{ width: 20, height: 1, background: RULE }} />
              <span>~4 min</span>
            </div>
            <h1 style={styles.artTitle}>{article.title}</h1>
            <div style={styles.byline}>
              <span>Alberto Manguel</span>
              <span style={styles.bylineRule} />
              <span>{stats.total} words · {Object.values(stats.counts).reduce((a,b)=>a+b,0)} flagged</span>
            </div>

            {article.segments.slice(0, 5).map((seg, i) => (
              <Segment
                key={seg.id} seg={seg} segIdx={i}
                active={i === activeIdx}
                completed={i === activeIdx && showTail}
                onHoverWord={onHover} onLeaveWord={onLeave}
                onReplay={replay} onNext={next}
              />
            ))}
          </div>
        </div>

        {/* Transport */}
        <div style={styles.transport}>
          <button style={styles.transportBtn} title="Previous">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
          </button>
          <button style={styles.transportPlay} onClick={toggle}>
            {playing
              ? <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
              : <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>}
          </button>
          <button style={styles.transportBtn} title="Next" onClick={next}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM6 6v12l8.5-6z"/></svg>
          </button>
          <div style={styles.transportTrack}>
            <span style={{ fontVariantNumeric:'tabular-nums', fontFamily:'"SF Mono",monospace', opacity: 0.7 }}>
              {String(activeIdx + 1).padStart(2,'0')}/{String(article.segments.length).padStart(2,'0')}
            </span>
            <span style={{ flex: 1, height: 3, background: 'rgba(255,255,255,0.15)', borderRadius: 2, overflow:'hidden' }}>
              <span style={{ display:'block', height:'100%', width: `${((activeIdx + progress) / article.segments.length) * 100}%`, background:'#fbfaf6' }} />
            </span>
            <span style={{ fontVariantNumeric:'tabular-nums', fontFamily:'"SF Mono",monospace', opacity: 0.7 }}>
              {(() => {
                const tot = article.segments.reduce((a,s) => a + s.wordCount/2.6, 0);
                const cur = article.segments.slice(0, activeIdx).reduce((a,s) => a + s.wordCount/2.6, 0)
                  + article.segments[activeIdx].wordCount/2.6 * progress;
                const mm = (x) => `${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`;
                return `${mm(cur)} / ${mm(tot)}`;
              })()}
            </span>
          </div>
        </div>

        <GlossPopover hover={hover} />
      </div>
    );
  }

  return App;
})();

window.V4 = V4;
