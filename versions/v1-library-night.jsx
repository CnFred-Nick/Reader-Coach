// V1 · Library Night — Faithful to the design doc's wireframes.
// Dark dual-pane: 380px import panel on the left, reader on the right.
// CET difficulty shown as underline color. Bottom floating status bar.

const V1 = (() => {
  const styles = {
    root: {
      width: '100%', height: '100%',
      background: '#0e1117',
      color: '#e6e3dc',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
      fontFeatureSettings: '"ss01","cv11"',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
      position: 'relative',
    },
    topbar: {
      height: 52, flex: '0 0 52px',
      display: 'flex', alignItems: 'center', gap: 16,
      padding: '0 20px',
      borderBottom: '1px solid #1c222b',
      background: 'rgba(14,17,23,0.92)',
      backdropFilter: 'blur(8px)',
      position: 'relative', zIndex: 5,
    },
    brand: {
      display: 'flex', alignItems: 'center', gap: 10,
      fontWeight: 600, fontSize: 14, letterSpacing: 0.2,
    },
    brandDot: {
      width: 22, height: 22, borderRadius: 6,
      background: 'linear-gradient(135deg,#6EC1FF 0%,#A78BFA 60%,#F472B6 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 12, color: '#0e1117',
    },
    crumb: { color: '#5e6773', fontSize: 12, marginLeft: 6 },
    spacer: { flex: 1 },
    iconBtn: {
      width: 32, height: 32, borderRadius: 7,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'transparent', color: '#a8aebb', border: '1px solid transparent',
      cursor: 'pointer',
    },
    ghostBtn: {
      height: 32, padding: '0 12px', borderRadius: 7, fontSize: 13,
      background: 'transparent', color: '#c2c8d4',
      border: '1px solid #232a35', cursor: 'pointer',
      display: 'inline-flex', alignItems: 'center', gap: 6,
    },
    primaryBtn: {
      height: 32, padding: '0 14px', borderRadius: 7, fontSize: 13, fontWeight: 600,
      background: '#e6e3dc', color: '#0e1117', border: 0, cursor: 'pointer',
      display: 'inline-flex', alignItems: 'center', gap: 6,
    },
    body: { flex: 1, display: 'flex', minHeight: 0, position: 'relative' },
    side: {
      width: 380, flex: '0 0 380px',
      borderRight: '1px solid #1c222b',
      background: '#0b0e13',
      display: 'flex', flexDirection: 'column',
      padding: '20px 20px 24px',
      gap: 16, overflow: 'hidden',
    },
    sideTitle: {
      fontSize: 11, fontWeight: 600, letterSpacing: 1.4, textTransform: 'uppercase',
      color: '#6b7280',
    },
    textarea: {
      background: '#10141b', border: '1px solid #1f2632', borderRadius: 10,
      color: '#cdd2dc', padding: '12px 14px', fontSize: 12.5, lineHeight: 1.55,
      fontFamily: '"JetBrains Mono","SF Mono",ui-monospace,monospace',
      resize: 'none', outline: 'none', flex: '0 0 180px', minHeight: 0,
      whiteSpace: 'pre-wrap',
    },
    btnRow: { display: 'flex', gap: 8 },
    sideStat: {
      display: 'flex', justifyContent: 'space-between',
      fontSize: 12, color: '#8b94a3', padding: '6px 0',
      borderBottom: '1px dashed #1c222b',
    },
    legend: { display: 'flex', flexDirection: 'column', gap: 8 },
    legendRow: {
      display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: '#b9c0cc',
    },
    legendSwatch: { width: 22, height: 2, borderRadius: 1 },
    main: {
      flex: 1, minWidth: 0, position: 'relative',
      overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
    },
    article: {
      flex: 1, minHeight: 0, overflow: 'hidden',
      padding: '40px 56px 80px 56px',
      position: 'relative',
    },
    artHeader: { marginBottom: 28 },
    artTitle: {
      fontFamily: '"Source Serif Pro","Source Serif 4","Iowan Old Style",Georgia,serif',
      fontSize: 32, fontWeight: 600, lineHeight: 1.15, color: '#f3efe7',
      letterSpacing: -0.4, margin: 0,
    },
    artMeta: {
      marginTop: 8, fontSize: 12, color: '#5e6773', letterSpacing: 0.6, textTransform: 'uppercase',
    },
    statusbar: {
      position: 'absolute', left: '50%', bottom: 20, transform: 'translateX(-50%)',
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '8px 8px 8px 18px',
      borderRadius: 999,
      background: 'rgba(20,24,32,0.92)',
      border: '1px solid #232b38',
      boxShadow: '0 12px 36px rgba(0,0,0,0.5)',
      backdropFilter: 'blur(10px)',
      fontSize: 12.5, color: '#cdd2dc',
      zIndex: 4,
    },
    statusDot: {
      width: 8, height: 8, borderRadius: 999, background: '#6EC1FF',
      boxShadow: '0 0 0 4px rgba(110,193,255,0.16)',
    },
    statusBtn: {
      width: 30, height: 30, borderRadius: 999, border: 0,
      background: '#262d3a', color: '#cdd2dc', cursor: 'pointer',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    },
  };

  function Segment({ segIdx, seg, active, completed, dimAll, onHoverWord, onLeaveWord, onReplay, onNext }) {
    return (
      <div
        className="v1-seg"
        data-active={active || undefined}
        style={{
          position: 'relative', padding: '4px 0 4px 20px',
          marginBottom: 18,
          opacity: dimAll && !active ? 0.42 : 1,
          transition: 'opacity .25s',
        }}
      >
        {active && <span style={{
          position: 'absolute', left: 0, top: 6, bottom: 6, width: 3,
          background: 'linear-gradient(180deg,#6EC1FF,#A78BFA)',
          borderRadius: 2,
        }} />}
        <p style={{
          margin: 0, fontFamily: '"Source Serif Pro","Iowan Old Style",Georgia,serif',
          fontSize: 19, lineHeight: 1.7, color: active ? '#f5f1e8' : '#cdd2dc',
          textWrap: 'pretty',
        }}>
          {seg.tokens.map((tok, ti) => (
            <Word key={ti} token={tok} segIdx={segIdx} tokIdx={ti}
                  onHover={onHoverWord} onLeave={onLeaveWord} />
          ))}
        </p>
        {active && completed && (
          <div style={{
            display: 'flex', gap: 8, marginTop: 12,
            animation: 'v1-tail-in .22s ease both',
          }}>
            <button onClick={onReplay} style={{
              height: 30, padding: '0 12px', borderRadius: 7, fontSize: 12.5,
              background: '#1a212c', color: '#e6e3dc',
              border: '1px solid #2a3140', cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>
              重读本段
            </button>
            <button onClick={onNext} style={{
              height: 30, padding: '0 12px', borderRadius: 7, fontSize: 12.5,
              background: '#e6e3dc', color: '#0e1117', border: 0, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600,
            }}>
              继续整篇 <span style={{ opacity: 0.5 }}>›</span>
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
        animation: 'v1-pop-in .14s ease both',
      }}>
        <div style={{
          background: '#161b24', border: '1px solid #2a3140',
          borderRadius: 10, padding: '10px 14px',
          boxShadow: '0 14px 38px rgba(0,0,0,0.55)',
          minWidth: 180, color: '#e6e3dc',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <span style={{ fontWeight: 600, fontSize: 14.5, fontFamily: '"Source Serif Pro",Georgia,serif' }}>{token.raw}</span>
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
              background: color, color: '#0e1117', letterSpacing: 0.4,
            }}>{LEVEL_LABELS[token.level]}</span>
          </div>
          <div style={{ fontSize: 13, color: '#b9c0cc' }}>{token.gloss}</div>
        </div>
        <div style={{
          position: 'absolute', left: '50%', bottom: -6, transform: 'translateX(-50%) rotate(45deg)',
          width: 10, height: 10, background: '#161b24',
          borderRight: '1px solid #2a3140', borderBottom: '1px solid #2a3140',
        }} />
      </div>
    );
  }

  function SelectionBar({ x, y, text }) {
    return (
      <div style={{
        position: 'absolute', left: x, top: y, transform: 'translate(-50%, 8px)',
        zIndex: 6,
      }}>
        <button style={{
          height: 32, padding: '0 12px 0 10px', borderRadius: 8,
          background: '#1a212c', border: '1px solid #2a3140',
          color: '#e6e3dc', fontSize: 12.5, fontWeight: 500,
          display: 'inline-flex', alignItems: 'center', gap: 7,
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
          cursor: 'pointer',
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6EC1FF" strokeWidth="2"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
          重读所选
          <span style={{ color: '#5e6773', fontSize: 11 }}>· {text.split(' ').length} 词</span>
        </button>
      </div>
    );
  }

  function App() {
    const article = ARTICLE;
    const stats = useMemo(() => articleStats(article), [article]);
    const { activeIdx, playing, progress, showTail, replay, next, toggle } = usePlayer(article);
    const { hover, setHover, onHover, onLeave } = useGlossPopover();
    const articleRef = useRef(null);

    // Pin a demo gloss target after mount so the first paint looks alive.
    useEffect(() => {
      const tick = setTimeout(() => {
        const el = articleRef.current?.querySelector('.word.lv-gre');
        if (el) {
          const r = el.getBoundingClientRect();
          setHover({
            token: { raw: el.textContent, level: 'gre', gloss: '秘密的；私下的' },
            rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width },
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
            <div style={styles.brandDot}>📖</div>
            <span>跟读侠</span>
            <span style={{ color: '#5e6773', fontWeight: 400 }}>Reader Coach</span>
          </div>
          <span style={styles.crumb}>· Prototype</span>
          <div style={styles.spacer} />
          <button style={styles.ghostBtn}>载入示例</button>
          <button style={styles.iconBtn} title="设置">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          </button>
          <button style={styles.primaryBtn}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            开始朗读
          </button>
        </div>

        <div style={styles.body}>
          {/* Sidebar */}
          <aside style={styles.side}>
            <div>
              <div style={styles.sideTitle}>导入文章</div>
            </div>
            <textarea
              style={styles.textarea}
              defaultValue={"There is a peculiar magic to a library after the last visitor has gone. The fluorescent lights hum overhead, a low drone that no one notices in daylight. Shadows pool between the stacks, and the spines of the books seem to lean forward, eager to be noticed.\n\nA clandestine conversation begins..."}
            />
            <div style={styles.btnRow}>
              <button style={{ ...styles.primaryBtn, flex: 1, justifyContent: 'center' }}>
                解析文章
              </button>
              <button style={{ ...styles.ghostBtn, padding: '0 14px' }}>清空</button>
            </div>

            <div>
              <div style={{ ...styles.sideTitle, marginBottom: 10 }}>本文统计</div>
              <div style={styles.sideStat}><span>总词数</span><span style={{ color: '#e6e3dc' }}>{stats.total}</span></div>
              <div style={styles.sideStat}><span>难词比例</span><span style={{ color: '#e6e3dc' }}>{Math.round(Object.values(stats.counts).reduce((a,b)=>a+b,0)/stats.total*100)}%</span></div>
              <div style={styles.sideStat}><span>段落数</span><span style={{ color: '#e6e3dc' }}>{article.segments.length}</span></div>
            </div>

            <div>
              <div style={{ ...styles.sideTitle, marginBottom: 10 }}>难度图例</div>
              <div style={styles.legend}>
                {Object.entries(LEVEL_LABELS).map(([k, label]) => (
                  <div key={k} style={styles.legendRow}>
                    <span style={{ ...styles.legendSwatch, background: LEVEL_COLORS[k] }} />
                    <span style={{ flex: 1 }}>{label}</span>
                    <span style={{ color: '#5e6773', fontVariantNumeric: 'tabular-nums' }}>{stats.counts[k]}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Reader */}
          <main style={styles.main}>
            <div style={styles.article} ref={articleRef}>
              <header style={styles.artHeader}>
                <h1 style={styles.artTitle}>{article.title}</h1>
                <div style={styles.artMeta}>{article.source} · {article.segments.length} segments · ~{stats.total} words</div>
              </header>
              {article.segments.slice(0, 7).map((seg, i) => (
                <Segment
                  key={seg.id} seg={seg} segIdx={i}
                  active={i === activeIdx}
                  completed={i === activeIdx && showTail}
                  dimAll={false}
                  onHoverWord={onHover} onLeaveWord={onLeave}
                  onReplay={replay} onNext={next}
                />
              ))}
            </div>

            {/* Status bar */}
            <div style={styles.statusbar}>
              <span style={styles.statusDot} />
              <span>朗读中 · 第 <b style={{ color: '#e6e3dc' }}>{activeIdx + 1}</b> / {article.segments.length} 段</span>
              <span style={{ width: 100, height: 3, background: '#232b38', borderRadius: 2, overflow: 'hidden' }}>
                <span style={{ display: 'block', height: '100%', width: `${progress*100}%`, background: '#6EC1FF', transition: 'width .1s linear' }} />
              </span>
              <button style={styles.statusBtn} onClick={toggle} title={playing ? '暂停' : '播放'}>
                {playing
                  ? <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
                  : <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>}
              </button>
              <button style={styles.statusBtn} title="停止">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>
              </button>
            </div>

            <GlossPopover hover={hover} />
          </main>
        </div>
      </div>
    );
  }

  return App;
})();

window.V1 = V1;
