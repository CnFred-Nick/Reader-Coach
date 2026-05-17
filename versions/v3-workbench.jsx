// V3 · Workbench — Linear/Arc-style dense tool aesthetic.
// Compact monochrome chrome, segment minimap rail on the right, keyboard
// shortcuts visible, command-bar feel. Difficulty surfaces as a small
// colored dot riding above each marked word.

const V3 = (() => {
  const BG       = '#0b0c0f';
  const BG_PANEL = '#13141a';
  const BG_HOVER = '#1c1e26';
  const LINE     = '#22242d';
  const LINE_2   = '#2e313c';
  const TXT      = '#e6e8ef';
  const TXT_DIM  = '#8b8fa0';
  const TXT_MUTE = '#5d6172';
  const ACCENT   = '#5e6ad2';      // Linear-ish blurple

  const styles = {
    root: {
      width: '100%', height: '100%',
      background: BG, color: TXT,
      fontFamily: '"Inter Variable","Inter",-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
      fontFeatureSettings: '"cv11","ss01","ss03"',
      display: 'grid',
      gridTemplateRows: '40px 1fr 30px',
      overflow: 'hidden',
      position: 'relative',
      fontSize: 13,
    },
    topbar: {
      display:'flex', alignItems:'center', gap: 8,
      padding: '0 10px',
      borderBottom: `1px solid ${LINE}`,
      background: BG_PANEL,
      fontSize: 12,
    },
    topGroup: { display:'flex', alignItems:'center', gap: 4 },
    topDivider: { width: 1, height: 18, background: LINE, margin: '0 6px' },
    brand: {
      display:'flex', alignItems:'center', gap: 7,
      padding: '0 8px', height: 26, borderRadius: 5,
      fontWeight: 600, letterSpacing: 0.2,
    },
    brandSq: {
      width: 16, height: 16, borderRadius: 4,
      background: `linear-gradient(135deg, ${ACCENT}, #b16fd9)`,
      display:'inline-flex', alignItems:'center', justifyContent:'center',
      fontSize: 10, color: '#fff',
    },
    crumb: {
      display:'inline-flex', alignItems:'center', gap: 5,
      color: TXT_DIM, fontSize: 12,
    },
    crumbActive: {
      color: TXT, padding: '2px 6px', borderRadius: 4,
      background: BG_HOVER,
    },
    iconBtn: {
      width: 26, height: 26, borderRadius: 5,
      display:'inline-flex', alignItems:'center', justifyContent:'center',
      background: 'transparent', color: TXT_DIM, border: 0, cursor: 'pointer',
    },
    pill: {
      display:'inline-flex', alignItems:'center', gap: 6,
      padding: '0 8px', height: 24, borderRadius: 5,
      border: `1px solid ${LINE_2}`, background: 'transparent',
      color: TXT, fontSize: 11.5, cursor: 'pointer',
    },
    kbd: {
      fontFamily:'"SF Mono",ui-monospace,monospace', fontSize: 10.5,
      padding: '1px 5px', borderRadius: 3,
      border: `1px solid ${LINE_2}`, background: BG, color: TXT_DIM,
    },
    primary: {
      display:'inline-flex', alignItems:'center', gap: 6,
      padding: '0 10px', height: 26, borderRadius: 5,
      background: ACCENT, color: '#fff', border: 0, cursor: 'pointer',
      fontSize: 12, fontWeight: 500,
    },
    body: {
      display: 'grid', gridTemplateColumns: '46px 1fr 280px',
      minHeight: 0, overflow: 'hidden',
    },
    nav: {
      borderRight: `1px solid ${LINE}`, background: BG,
      display:'flex', flexDirection:'column', alignItems:'center',
      padding: '8px 0', gap: 4,
    },
    navBtn: {
      width: 32, height: 32, borderRadius: 7,
      display:'inline-flex', alignItems:'center', justifyContent:'center',
      background: 'transparent', color: TXT_DIM, border: 0, cursor: 'pointer',
    },
    navBtnActive: {
      background: BG_HOVER, color: TXT,
      boxShadow: `inset 0 0 0 1px ${LINE_2}`,
    },
    center: {
      minHeight: 0, position:'relative',
      display:'flex', flexDirection:'column', overflow:'hidden',
    },
    docHead: {
      padding: '20px 40px 14px',
      borderBottom: `1px solid ${LINE}`,
      display:'flex', alignItems:'center', gap: 14,
    },
    docTitle: {
      fontSize: 18, fontWeight: 600, letterSpacing: -0.2,
      margin: 0,
    },
    metaChip: {
      display:'inline-flex', alignItems:'center', gap: 6,
      padding: '2px 8px', height: 22, borderRadius: 4,
      border: `1px solid ${LINE_2}`, color: TXT_DIM, fontSize: 11,
      fontVariantNumeric: 'tabular-nums',
    },
    reader: {
      flex: 1, minHeight: 0, overflow: 'hidden',
      padding: '24px 40px 20px',
      position:'relative',
    },
    rightRail: {
      borderLeft: `1px solid ${LINE}`, background: BG_PANEL,
      display:'flex', flexDirection:'column', minHeight: 0, overflow:'hidden',
    },
    rrTabs: {
      display:'flex', gap: 0, padding: '8px 8px 0',
      borderBottom: `1px solid ${LINE}`,
    },
    rrTab: {
      padding: '6px 10px', fontSize: 11.5, color: TXT_DIM, cursor: 'pointer',
      borderRadius: '5px 5px 0 0', position:'relative',
    },
    rrTabActive: {
      color: TXT, background: BG,
      boxShadow: `inset 0 1px 0 ${LINE_2}, inset 1px 0 0 ${LINE_2}, inset -1px 0 0 ${LINE_2}`,
    },
    rrBody: { padding: 10, overflow:'hidden', minHeight: 0, flex: 1 },
    statusbar: {
      display:'flex', alignItems:'center', gap: 12,
      padding: '0 12px',
      borderTop: `1px solid ${LINE}`,
      background: BG_PANEL,
      fontSize: 11, color: TXT_DIM,
      fontFamily:'"SF Mono",ui-monospace,monospace',
    },
    statusDot: {
      width: 7, height: 7, borderRadius: 999, background: '#10b981',
      boxShadow: '0 0 0 3px rgba(16,185,129,0.16)',
    },
  };

  function NavRail() {
    const icons = [
      { id:'doc', active: true, svg: <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6"/> },
      { id:'lib', svg: <path d="M2 3h6v18H2zM10 3h6v18h-6zM18 3l4 1-3 17-4-1z"/> },
      { id:'voc', svg: <path d="M4 4h16v4H4zM4 12h10v4H4zM4 20h16v0H4z" /> },
      { id:'stats', svg: <path d="M3 21V9M9 21V3M15 21v-9M21 21V6"/> },
    ];
    return (
      <div style={styles.nav}>
        {icons.map((ic, i) => (
          <button key={ic.id} style={{
            ...styles.navBtn,
            ...(ic.active ? styles.navBtnActive : {}),
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              {ic.svg}
            </svg>
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button style={styles.navBtn}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="3"/><path d="M12 1v6M12 17v6M4.2 4.2l4.3 4.3M15.5 15.5l4.3 4.3M1 12h6M17 12h6M4.2 19.8l4.3-4.3M15.5 8.5l4.3-4.3"/></svg>
        </button>
      </div>
    );
  }

  function Word3({ token, segIdx, tokIdx, onHover, onLeave }) {
    if (!token.isWord) return token.raw;
    if (!token.level) return <span>{token.raw}</span>;
    const c = LEVEL_COLORS[token.level];
    return (
      <span
        className={`word lv-${token.level}`}
        style={{
          position: 'relative', cursor: 'help',
          color: TXT,
          background: `${c}10`,
          padding: '0 2px', margin: '0 -1px', borderRadius: 3,
          boxShadow: `inset 0 -1px 0 ${c}`,
        }}
        onMouseEnter={(e) => onHover(e, token)}
        onMouseLeave={onLeave}
      >{token.raw}</span>
    );
  }

  function Segment({ seg, segIdx, active, completed, onHoverWord, onLeaveWord, onReplay, onNext }) {
    return (
      <div style={{
        position:'relative',
        padding: active ? '10px 16px 12px' : '8px 16px',
        margin: '0 -16px 6px',
        borderRadius: 8,
        background: active ? `linear-gradient(180deg, ${BG_HOVER} 0%, ${BG_PANEL} 100%)` : 'transparent',
        boxShadow: active ? `inset 0 0 0 1px ${LINE_2}` : 'none',
        opacity: active ? 1 : 0.85,
      }}>
        <div style={{
          position:'absolute', left: -10, top: 12,
          fontFamily:'"SF Mono",ui-monospace,monospace', fontSize: 10,
          color: active ? ACCENT : TXT_MUTE, fontVariantNumeric:'tabular-nums',
        }}>
          {String(seg.id+1).padStart(2,'0')}
        </div>
        <p style={{
          margin: 0,
          fontFamily:'"Inter Variable","Inter",sans-serif', fontSize: 15.5, lineHeight: 1.65,
          color: active ? TXT : TXT_DIM,
          textWrap: 'pretty',
          letterSpacing: -0.1,
        }}>
          {seg.tokens.map((tok, ti) => (
            <Word3 key={ti} token={tok} segIdx={segIdx} tokIdx={ti}
                   onHover={onHoverWord} onLeave={onLeaveWord} />
          ))}
        </p>
        {active && completed && (
          <div style={{ display:'flex', gap: 6, marginTop: 10, alignItems:'center' }}>
            <button onClick={onReplay} style={{
              ...styles.pill,
              borderColor: LINE_2, color: TXT, gap: 7, height: 26,
            }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>
              重读本段 <span style={styles.kbd}>L</span>
            </button>
            <button onClick={onNext} style={{
              ...styles.pill, background: ACCENT, color: '#fff', borderColor: ACCENT, gap: 7, height: 26,
            }}>
              继续整篇 <span style={{ ...styles.kbd, background:'rgba(0,0,0,0.18)', borderColor:'rgba(255,255,255,0.18)', color:'rgba(255,255,255,0.8)' }}>N</span>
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
      }}>
        <div style={{
          background: BG_PANEL, border: `1px solid ${LINE_2}`,
          borderRadius: 8, padding: '8px 10px',
          boxShadow: '0 14px 38px rgba(0,0,0,0.6)',
          minWidth: 180, color: TXT,
        }}>
          <div style={{ display:'flex', alignItems:'center', gap: 8, marginBottom: 3 }}>
            <span style={{ fontSize: 13.5, fontWeight: 600 }}>{token.raw}</span>
            <span style={{
              display:'inline-flex', alignItems:'center', gap: 4,
              fontSize: 10, padding: '1px 6px', borderRadius: 3,
              background: `${color}22`, color, border: `1px solid ${color}55`,
            }}>
              <span style={{ width: 5, height: 5, borderRadius: 999, background: color }} />
              {LEVEL_LABELS[token.level]}
            </span>
            <span style={{ flex: 1 }} />
            <span style={styles.kbd}>↵</span>
          </div>
          <div style={{ fontSize: 12, color: TXT_DIM }}>{token.gloss}</div>
        </div>
      </div>
    );
  }

  function SelectionBar({ left, top, text }) {
    return (
      <div style={{ position: 'absolute', left, top, transform: 'translate(-50%, 8px)', zIndex: 6 }}>
        <div style={{
          display:'flex', alignItems:'center', gap: 6,
          padding: '4px 6px 4px 10px', borderRadius: 8,
          background: BG_PANEL, border: `1px solid ${LINE_2}`,
          boxShadow: '0 10px 28px rgba(0,0,0,0.5)',
          fontSize: 11.5,
        }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill={ACCENT}><path d="M11 5L6 9H2v6h4l5 4V5z"/></svg>
          <span>重读所选</span>
          <span style={{ color: TXT_DIM }}>· {text}</span>
          <span style={styles.kbd}>R</span>
        </div>
      </div>
    );
  }

  function Minimap({ article, activeIdx, onJump, stats }) {
    return (
      <div style={{ display:'flex', flexDirection:'column', gap: 4, height:'100%', overflow:'hidden' }}>
        <div style={{ padding: '6px 6px 8px', fontSize: 10.5, color: TXT_MUTE, letterSpacing: 1, textTransform: 'uppercase', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <span>Outline</span>
          <span style={{ fontFamily:'"SF Mono",monospace', fontVariantNumeric:'tabular-nums' }}>{article.segments.length}</span>
        </div>
        <div style={{ overflow:'hidden', flex: '0 1 auto', display:'flex', flexDirection:'column', gap: 3 }}>
          {article.segments.map((s, i) => {
            const isActive = i === activeIdx;
            const hard = s.tokens.filter(t => t.level).length;
            return (
              <button key={s.id} onClick={() => onJump(i)} style={{
                display:'flex', alignItems:'center', gap: 8,
                padding: '6px 8px', borderRadius: 6,
                background: isActive ? BG_HOVER : 'transparent',
                color: isActive ? TXT : TXT_DIM,
                border: 0, cursor: 'pointer', textAlign:'left', width:'100%',
                fontSize: 11.5, lineHeight: 1.3,
                boxShadow: isActive ? `inset 0 0 0 1px ${LINE_2}` : 'none',
              }}>
                <span style={{
                  fontFamily:'"SF Mono",monospace', fontSize: 10,
                  color: isActive ? ACCENT : TXT_MUTE,
                  width: 18, flex: '0 0 18px', fontVariantNumeric:'tabular-nums',
                }}>{String(i+1).padStart(2,'0')}</span>
                <span style={{ flex:1, minWidth: 0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                  {s.text.slice(0, 60)}
                </span>
                {hard > 0 && (
                  <span style={{
                    fontFamily:'"SF Mono",monospace', fontSize: 10,
                    color: TXT_MUTE, fontVariantNumeric:'tabular-nums',
                  }}>{hard}</span>
                )}
              </button>
            );
          })}
        </div>

        <div style={{ marginTop: 12, padding: '10px 8px', borderTop: `1px solid ${LINE}`, display:'flex', flexDirection:'column', gap: 8 }}>
          <div style={{ fontSize: 10.5, color: TXT_MUTE, letterSpacing: 1, textTransform: 'uppercase' }}>Difficulty</div>
          {Object.entries(LEVEL_LABELS).map(([k, label]) => {
            const c = LEVEL_COLORS[k];
            const n = stats.counts[k];
            const max = Math.max(...Object.values(stats.counts), 1);
            return (
              <div key={k} style={{ display:'flex', alignItems:'center', gap: 8 }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: c }} />
                <span style={{ fontSize: 11.5, color: TXT, width: 64, flex:'0 0 64px' }}>{label}</span>
                <span style={{ flex: 1, height: 3, background: BG, borderRadius: 2, overflow:'hidden' }}>
                  <span style={{ display:'block', height:'100%', width: `${(n/max)*100}%`, background: c }} />
                </span>
                <span style={{ fontFamily:'"SF Mono",monospace', fontSize: 10.5, color: TXT_DIM, width: 18, textAlign:'right', fontVariantNumeric:'tabular-nums' }}>{n}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function App() {
    const article = ARTICLE;
    const stats = useMemo(() => articleStats(article), [article]);
    const { activeIdx, playing, progress, showTail, replay, next, jumpTo, toggle } = usePlayer(article);
    const { hover, setHover, onHover, onLeave } = useGlossPopover();
    const readerRef = useRef(null);
    const [selBar, setSelBar] = useState(null);

    useEffect(() => {
      const tick = setTimeout(() => {
        const el = readerRef.current?.querySelector('.word.lv-cet6');
        if (el) {
          const r = el.getBoundingClientRect();
          setHover({
            token: { raw: el.textContent, level: 'cet6', gloss: 'v. 发出低嗡声；哼唱' },
            rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width },
          });
        }
        // also surface a selection bar near segment 3
        const segEls = readerRef.current?.querySelectorAll('p');
        const segP = segEls && segEls[3];
        if (segP) {
          const rr = segP.getBoundingClientRect();
          const parent = readerRef.current.getBoundingClientRect();
          setSelBar({
            left: rr.left - parent.left + rr.width * 0.45,
            top: rr.top - parent.top + rr.height,
            text: 'the spines of the books seem to lean forward',
          });
        }
      }, 80);
      return () => clearTimeout(tick);
    }, [setHover]);

    return (
      <div style={styles.root}>
        {/* Topbar */}
        <div style={styles.topbar}>
          <div style={styles.brand}>
            <span style={styles.brandSq}>跟</span>
            <span>Reader Coach</span>
          </div>
          <div style={styles.topDivider} />
          <div style={styles.crumb}>
            <span>Library</span>
            <span style={{ opacity: 0.5 }}>/</span>
            <span>Drafts</span>
            <span style={{ opacity: 0.5 }}>/</span>
            <span style={styles.crumbActive}>The Library at Night</span>
          </div>
          <div style={{ flex: 1 }} />
          <button style={styles.pill}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            Search article…
            <span style={styles.kbd}>⌘K</span>
          </button>
          <div style={styles.topDivider} />
          <button style={styles.iconBtn} title="History">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>
          </button>
          <button style={styles.iconBtn} title="Settings">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          </button>
          <button style={styles.primary}>
            <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            Read
            <span style={{ ...styles.kbd, background:'rgba(255,255,255,0.12)', color:'rgba(255,255,255,0.78)', borderColor:'rgba(255,255,255,0.16)' }}>⏎</span>
          </button>
        </div>

        {/* Body */}
        <div style={styles.body}>
          <NavRail />

          <section style={styles.center}>
            <header style={styles.docHead}>
              <h1 style={styles.docTitle}>{article.title}</h1>
              <span style={styles.metaChip}>
                <span style={{ width: 5, height: 5, borderRadius: 999, background: '#10b981' }} />
                Parsed
              </span>
              <span style={styles.metaChip}>{stats.total} words</span>
              <span style={styles.metaChip}>{article.segments.length} segments</span>
              <span style={styles.metaChip}>{Object.values(stats.counts).reduce((a,b)=>a+b,0)} flagged</span>
              <div style={{ flex: 1 }} />
              <button style={styles.pill}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                Threshold: ≥ CET-6
              </button>
              <button style={styles.pill}>
                Voice: en-GB · 1.0×
              </button>
            </header>

            <div style={styles.reader} ref={readerRef}>
              {article.segments.slice(0, 7).map((seg, i) => (
                <Segment
                  key={seg.id} seg={seg} segIdx={i}
                  active={i === activeIdx}
                  completed={i === activeIdx && showTail}
                  onHoverWord={onHover} onLeaveWord={onLeave}
                  onReplay={replay} onNext={next}
                />
              ))}
              {selBar && <SelectionBar {...selBar} />}
            </div>

            <GlossPopover hover={hover} />
          </section>

          <aside style={styles.rightRail}>
            <div style={styles.rrTabs}>
              <div style={{ ...styles.rrTab, ...styles.rrTabActive }}>Outline</div>
              <div style={styles.rrTab}>Words (23)</div>
              <div style={styles.rrTab}>Notes</div>
            </div>
            <div style={styles.rrBody}>
              <Minimap article={article} activeIdx={activeIdx} onJump={jumpTo} stats={stats} />
            </div>
          </aside>
        </div>

        {/* Statusbar */}
        <div style={styles.statusbar}>
          <span style={styles.statusDot} />
          <span>READING</span>
          <span>·</span>
          <span>seg {String(activeIdx + 1).padStart(2,'0')}/{article.segments.length}</span>
          <span>·</span>
          <span>{Math.round(progress * 100)}%</span>
          <span style={{ flex: 1 }} />
          <span><span style={styles.kbd}>Space</span> pause</span>
          <span><span style={styles.kbd}>L</span> replay</span>
          <span><span style={styles.kbd}>N</span> next</span>
          <span><span style={styles.kbd}>R</span> read selection</span>
          <span><span style={styles.kbd}>⌘K</span> command</span>
        </div>
      </div>
    );
  }

  return App;
})();

window.V3 = V3;
