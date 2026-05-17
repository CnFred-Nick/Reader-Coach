// V2 · Reading Room — Warm paper, single literary column, serif type.
// Magazine/library aesthetic: marginalia rail on the left for stats &
// controls, narrow centered text column. Difficulty shown with a delicate
// colored ribbon beneath each word + a tiny level glyph in the margin.

const V2 = (() => {
  const PAPER = '#f4ede0';
  const PAPER_DARK = '#ecdfca';
  const INK = '#2a221a';
  const INK_SOFT = '#6b5d4e';
  const RULE = '#d9caaf';
  const ACCENT = '#8a3324';   // oxblood

  const styles = {
    root: {
      width: '100%', height: '100%',
      background: PAPER,
      color: INK,
      fontFamily: '"Source Serif Pro","Source Serif 4","Iowan Old Style","Cormorant Garamond",Georgia,serif',
      display: 'grid',
      gridTemplateColumns: '260px 1fr 260px',
      overflow: 'hidden',
      position: 'relative',
      backgroundImage: 'radial-gradient(circle at 30% 10%, rgba(232,210,170,0.5) 0%, transparent 50%), radial-gradient(circle at 75% 85%, rgba(160,120,80,0.08) 0%, transparent 55%)',
    },
    rail: {
      borderRight: `1px solid ${RULE}`,
      padding: '40px 28px',
      display: 'flex', flexDirection: 'column', gap: 28,
      fontFamily: '"Inter","Helvetica Neue",sans-serif',
      fontSize: 12, color: INK_SOFT,
      overflow: 'hidden',
    },
    railRight: {
      borderLeft: `1px solid ${RULE}`, borderRight: 0,
      padding: '40px 28px',
      display: 'flex', flexDirection: 'column', gap: 28,
      fontFamily: '"Inter","Helvetica Neue",sans-serif',
      fontSize: 12, color: INK_SOFT,
      overflow: 'hidden',
    },
    folio: {
      fontFamily: '"Source Serif Pro",Georgia,serif',
      fontStyle: 'italic', fontSize: 13, color: INK_SOFT,
      letterSpacing: 0.2,
    },
    railTitle: {
      fontSize: 10, fontWeight: 600, letterSpacing: 2.2, textTransform: 'uppercase',
      color: ACCENT, marginBottom: 10,
    },
    column: {
      overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
      position: 'relative',
    },
    head: {
      padding: '36px 64px 24px',
      borderBottom: `1px solid ${RULE}`,
      display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24,
    },
    titleblock: {},
    kicker: {
      fontFamily: '"Inter",sans-serif',
      fontSize: 10, letterSpacing: 2.6, textTransform: 'uppercase',
      color: ACCENT, marginBottom: 10,
    },
    artTitle: {
      margin: 0,
      fontFamily: '"Cormorant Garamond","Source Serif Pro",Georgia,serif',
      fontWeight: 500, fontSize: 44, lineHeight: 1.05, letterSpacing: -0.4,
      color: INK,
    },
    byline: {
      marginTop: 8,
      fontStyle: 'italic', fontSize: 14, color: INK_SOFT,
    },
    headTools: {
      display: 'flex', gap: 8, fontFamily: '"Inter",sans-serif',
    },
    reader: {
      flex: 1, minHeight: 0, overflow: 'hidden',
      padding: '32px 64px 80px',
      position: 'relative',
    },
    dropcapWrap: {
      // first paragraph gets a small drop-cap
    },
    statusBar: {
      position: 'absolute', left: 64, right: 64, bottom: 24,
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '10px 16px',
      borderTop: `1px solid ${RULE}`,
      borderBottom: `1px solid ${RULE}`,
      background: `linear-gradient(180deg, rgba(244,237,224,0.95), rgba(236,223,202,0.95))`,
      fontFamily: '"Inter",sans-serif',
      fontSize: 12, color: INK_SOFT,
      letterSpacing: 0.3,
    },
    chip: {
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '4px 9px', borderRadius: 999,
      border: `1px solid ${RULE}`, color: INK,
      fontSize: 11, fontFamily: '"Inter",sans-serif',
    },
    btn: {
      height: 30, padding: '0 12px',
      background: 'transparent', border: `1px solid ${RULE}`,
      color: INK, fontSize: 12.5, borderRadius: 4,
      fontFamily: '"Inter",sans-serif',
      cursor: 'pointer',
      display: 'inline-flex', alignItems: 'center', gap: 6,
    },
    btnFilled: {
      height: 30, padding: '0 12px',
      background: INK, border: `1px solid ${INK}`,
      color: PAPER, fontSize: 12.5, borderRadius: 4, fontWeight: 500,
      fontFamily: '"Inter",sans-serif',
      cursor: 'pointer',
      display: 'inline-flex', alignItems: 'center', gap: 6,
    },
  };

  function Marginalia({ article, stats, activeIdx }) {
    return (
      <>
        <div>
          <div style={styles.folio}>{article.title}</div>
          <div style={{ fontSize: 11, color: INK_SOFT, marginTop: 6, letterSpacing: 0.6, textTransform: 'uppercase' }}>folio i · recto</div>
        </div>

        <div>
          <div style={styles.railTitle}>Reading</div>
          <div style={{ fontFamily:'"Source Serif Pro",Georgia,serif', fontSize: 32, color: INK, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
            {String(activeIdx + 1).padStart(2,'0')}
            <span style={{ color: RULE, fontSize: 18 }}> / {String(article.segments.length).padStart(2,'0')}</span>
          </div>
          <div style={{ marginTop: 4, fontSize: 11, color: INK_SOFT }}>segment</div>
        </div>

        <div>
          <div style={styles.railTitle}>Pace</div>
          <div style={{ display:'flex', gap: 6, marginTop: 6 }}>
            {['0.8×','1.0×','1.2×'].map((r, i) => (
              <span key={r} style={{
                ...styles.chip,
                background: i===1 ? INK : 'transparent',
                color: i===1 ? PAPER : INK,
                borderColor: i===1 ? INK : RULE,
              }}>{r}</span>
            ))}
          </div>
        </div>

        <div>
          <div style={styles.railTitle}>Voice</div>
          <div style={{ fontFamily:'"Source Serif Pro",Georgia,serif', fontSize: 15, color: INK, fontStyle: 'italic' }}>Eleanor · British</div>
          <div style={{ fontSize: 11, marginTop: 2 }}>ElevenLabs</div>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 20, borderTop: `1px solid ${RULE}` }}>
          <div style={{ fontFamily:'"Source Serif Pro",Georgia,serif', fontStyle:'italic', fontSize: 13, color: INK_SOFT, lineHeight: 1.5 }}>
            “A library is an idea of order, an act of faith against the night.”
          </div>
          <div style={{ fontSize: 11, marginTop: 8, color: INK_SOFT }}>— A. Manguel</div>
        </div>
      </>
    );
  }

  function LegendRail({ article, stats }) {
    return (
      <>
        <div>
          <div style={styles.railTitle}>Difficulty</div>
          <div style={{ display:'flex', flexDirection:'column', gap: 10, marginTop: 10 }}>
            {Object.entries(LEVEL_LABELS).map(([k, label]) => (
              <div key={k} style={{ display:'flex', alignItems:'center', gap: 10, fontSize: 12.5, color: INK }}>
                <span style={{
                  width: 26, height: 26, borderRadius: '50%',
                  border: `1.5px solid ${LEVEL_COLORS[k]}`,
                  display:'inline-flex', alignItems:'center', justifyContent:'center',
                  fontSize: 11, fontFamily:'"Source Serif Pro",Georgia,serif', fontStyle:'italic',
                  color: LEVEL_COLORS[k],
                }}>{k === 'cet4' ? '4' : k === 'cet6' ? '6' : k === 'kaoyan' ? '研' : k === 'ielts' ? '雅' : 'G'}</span>
                <span style={{ flex: 1 }}>{label}</span>
                <span style={{ fontVariantNumeric:'tabular-nums', color: INK_SOFT }}>{stats.counts[k]}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div style={styles.railTitle}>Threshold</div>
          <div style={{ fontFamily:'"Source Serif Pro",Georgia,serif', fontSize: 15, color: INK }}>
            ≥ CET-6
          </div>
          <div style={{ fontSize: 11, color: INK_SOFT, marginTop: 4 }}>basic words go unmarked</div>
        </div>

        <div style={{ marginTop: 'auto' }}>
          <div style={styles.railTitle}>Today</div>
          <div style={{ display:'flex', gap: 16, marginTop: 8 }}>
            <div>
              <div style={{ fontFamily:'"Source Serif Pro",Georgia,serif', fontSize: 26, color: INK }}>14m</div>
              <div style={{ fontSize: 10.5, color: INK_SOFT, letterSpacing: 0.6 }}>read</div>
            </div>
            <div>
              <div style={{ fontFamily:'"Source Serif Pro",Georgia,serif', fontSize: 26, color: INK }}>23</div>
              <div style={{ fontSize: 10.5, color: INK_SOFT, letterSpacing: 0.6 }}>looked up</div>
            </div>
          </div>
        </div>
      </>
    );
  }

  function Word2({ token, segIdx, tokIdx, onHover, onLeave }) {
    if (!token.isWord) return token.raw;
    if (!token.level) return <span>{token.raw}</span>;
    const color = LEVEL_COLORS[token.level];
    return (
      <span
        className={`word lv-${token.level}`}
        style={{
          position: 'relative', cursor: 'help',
          background: `linear-gradient(to top, ${color}22 0%, ${color}22 22%, transparent 22%)`,
          paddingBottom: 1,
          borderBottom: `1.5px solid ${color}`,
          textDecorationThickness: 1,
        }}
        onMouseEnter={(e) => onHover(e, token)}
        onMouseLeave={onLeave}
      >{token.raw}</span>
    );
  }

  function Segment({ seg, segIdx, active, completed, onHoverWord, onLeaveWord, onReplay, onNext, isFirst }) {
    return (
      <div
        style={{
          position: 'relative', padding: '6px 0 8px 28px',
          marginBottom: 22,
          opacity: active ? 1 : 0.92,
        }}
      >
        <span style={{
          position: 'absolute', left: 0, top: 14, width: 18,
          fontFamily:'"Inter",sans-serif', fontSize: 10, color: active ? ACCENT : '#c8b693',
          letterSpacing: 0.8, fontVariantNumeric: 'tabular-nums',
        }}>{String(seg.id + 1).padStart(2,'0')}</span>
        {active && <span style={{
          position: 'absolute', left: 22, top: 8, bottom: 8, width: 2,
          background: ACCENT, borderRadius: 1,
        }} />}
        <p style={{
          margin: 0,
          fontFamily:'"Source Serif Pro","Iowan Old Style","Cormorant Garamond",Georgia,serif',
          fontSize: 21, lineHeight: 1.6, color: INK,
          textWrap: 'pretty', fontWeight: 400,
        }}>
          {isFirst && seg.tokens[0]?.isWord ? (
            <>
              <span style={{
                float: 'left', fontFamily:'"Cormorant Garamond",Georgia,serif',
                fontSize: 64, lineHeight: 0.85, paddingRight: 8, paddingTop: 4, color: ACCENT,
              }}>{seg.tokens[0].raw[0]}</span>
              <span>{seg.tokens[0].raw.slice(1)}</span>
              {seg.tokens.slice(1).map((tok, ti) => (
                <Word2 key={ti+1} token={tok} segIdx={segIdx} tokIdx={ti+1}
                       onHover={onHoverWord} onLeave={onLeaveWord} />
              ))}
            </>
          ) : (
            seg.tokens.map((tok, ti) => (
              <Word2 key={ti} token={tok} segIdx={segIdx} tokIdx={ti}
                     onHover={onHoverWord} onLeave={onLeaveWord} />
            ))
          )}
        </p>
        {active && completed && (
          <div style={{ display: 'flex', gap: 8, marginTop: 12, fontFamily:'"Inter",sans-serif' }}>
            <button onClick={onReplay} style={{
              ...styles.btn,
              borderColor: ACCENT, color: ACCENT,
            }}>
              ↻ 重读本段
            </button>
            <button onClick={onNext} style={styles.btnFilled}>
              继续整篇 →
            </button>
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
        fontFamily: '"Inter",sans-serif',
      }}>
        <div style={{
          background: PAPER, border: `1px solid ${RULE}`,
          borderRadius: 2, padding: '12px 14px 11px',
          boxShadow: '0 10px 28px rgba(80,50,20,0.18), 0 0 0 6px rgba(244,237,224,0.4)',
          minWidth: 200, color: INK,
        }}>
          <div style={{ display:'flex', alignItems:'baseline', gap: 10, marginBottom: 6, borderBottom: `1px solid ${RULE}`, paddingBottom: 6 }}>
            <span style={{ fontFamily:'"Source Serif Pro",Georgia,serif', fontWeight: 500, fontSize: 18, color: INK }}>
              {token.raw}
            </span>
            <span style={{
              fontSize: 9.5, fontWeight: 600, padding: '2px 6px', borderRadius: 2,
              border: `1px solid ${color}`, color, letterSpacing: 0.6,
            }}>{LEVEL_LABELS[token.level]}</span>
          </div>
          <div style={{ fontFamily:'"Source Serif Pro",Georgia,serif', fontSize: 14, color: INK }}>
            <span style={{ color: INK_SOFT, fontStyle: 'italic', marginRight: 6 }}>adj.</span>
            {token.gloss}
          </div>
          <div style={{ marginTop: 6, fontSize: 11, color: INK_SOFT, fontStyle: 'italic' }}>
            done in secret · private and concealed
          </div>
        </div>
        <div style={{
          position:'absolute', left:'50%', bottom:-6, transform:'translateX(-50%) rotate(45deg)',
          width: 10, height: 10, background: PAPER,
          borderRight: `1px solid ${RULE}`, borderBottom: `1px solid ${RULE}`,
        }} />
      </div>
    );
  }

  function App() {
    const article = ARTICLE;
    const stats = useMemo(() => articleStats(article), [article]);
    const { activeIdx, playing, progress, showTail, replay, next, toggle } = usePlayer(article);
    const { hover, setHover, onHover, onLeave } = useGlossPopover();
    const articleRef = useRef(null);

    // Pin a demo gloss target.
    useEffect(() => {
      const tick = setTimeout(() => {
        const els = articleRef.current?.querySelectorAll('.word.lv-kaoyan');
        const el = els && els[0];
        if (el) {
          const r = el.getBoundingClientRect();
          setHover({
            token: { raw: el.textContent, level: 'kaoyan', gloss: '书架；堆，叠' },
            rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width },
          });
        }
      }, 80);
      return () => clearTimeout(tick);
    }, [setHover]);

    return (
      <div style={styles.root}>
        <aside style={styles.rail}>
          <Marginalia article={article} stats={stats} activeIdx={activeIdx} />
        </aside>

        <section style={styles.column}>
          <header style={styles.head}>
            <div style={styles.titleblock}>
              <div style={styles.kicker}>跟读侠 · Reading Room · No. 27</div>
              <h1 style={styles.artTitle}>{article.title}</h1>
              <div style={styles.byline}>after Alberto Manguel · ten passages</div>
            </div>
            <div style={styles.headTools}>
              <button style={styles.btn}>Paste new</button>
              <button style={styles.btnFilled}>▶ Read</button>
            </div>
          </header>

          <div style={styles.reader} ref={articleRef}>
            {article.segments.slice(0, 6).map((seg, i) => (
              <Segment
                key={seg.id} seg={seg} segIdx={i} isFirst={i === 0}
                active={i === activeIdx}
                completed={i === activeIdx && showTail}
                onHoverWord={onHover} onLeaveWord={onLeave}
                onReplay={replay} onNext={next}
              />
            ))}

            <div style={styles.statusBar}>
              <span style={{
                width: 7, height: 7, borderRadius: 999, background: ACCENT,
                boxShadow: `0 0 0 4px ${ACCENT}1f`,
              }} />
              <span>Reading aloud · passage <b style={{ color: INK, fontFamily:'"Source Serif Pro",Georgia,serif', fontStyle:'italic' }}>{activeIdx + 1}</b> of {article.segments.length}</span>
              <span style={{ flex: 1, height: 1, background: RULE, position:'relative', overflow:'hidden' }}>
                <span style={{ display:'block', position:'absolute', left:0, top:-1, height: 3, width: `${progress*100}%`, background: ACCENT }} />
              </span>
              <button onClick={toggle} style={{ ...styles.btn, padding: '0 10px' }}>
                {playing ? '⏸ Pause' : '▶ Play'}
              </button>
              <button style={{ ...styles.btn, padding: '0 10px' }}>■ Stop</button>
            </div>
          </div>

          <GlossPopover hover={hover} />
        </section>

        <aside style={styles.railRight}>
          <LegendRail article={article} stats={stats} />
        </aside>
      </div>
    );
  }

  return App;
})();

window.V2 = V2;
