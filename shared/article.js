// Shared sample article + word-level annotations, used by all four versions.
// Each segment is one "breathable" chunk per the design doc (8–22 words).
// Tokens have optional level (cet4|cet6|kaoyan|ielts|gre) + gloss (中文释义).

const LEVEL_LABELS = {
  cet4:   'CET-4',
  cet6:   'CET-6',
  kaoyan: '考研',
  ielts:  '雅思托福',
  gre:    'GRE',
};

const LEVEL_COLORS = {
  cet4:   '#6EC1FF',
  cet6:   '#A78BFA',
  kaoyan: '#F472B6',
  ielts:  '#FB923C',
  gre:    '#EF4444',
};

// `t` helper makes inline token annotation readable.
// t(raw, level, gloss) → token object
const t = (raw, level, gloss) => ({ raw, level, gloss, isWord: true });
const w = (raw) => ({ raw, isWord: true });          // plain word, no level
const p = (raw) => ({ raw, isWord: false });          // punctuation / space

// Build a segment from a string with simple inline markup:
//   "The {clandestine|gre|秘密的} library" → tokens
// Anything outside braces is split on word boundaries.
function seg(id, source) {
  const tokens = [];
  const re = /\{([^|}]+)\|([^|}]+)\|([^}]+)\}|([A-Za-z'\u2019-]+)|(\s+)|([^A-Za-z\s])/g;
  let m;
  while ((m = re.exec(source)) !== null) {
    if (m[1]) tokens.push(t(m[1], m[2], m[3]));
    else if (m[4]) tokens.push(w(m[4]));
    else if (m[5]) tokens.push(p(m[5]));
    else if (m[6]) tokens.push(p(m[6]));
  }
  const wc = tokens.filter(x => x.isWord).length;
  const text = source.replace(/\{([^|}]+)\|[^|}]+\|[^}]+\}/g, '$1');
  return { id, text, tokens, wordCount: wc };
}

const ARTICLE = {
  title: 'The Library at Night',
  source: 'Adapted · Alberto Manguel',
  segments: [
    seg(0, "There is a {peculiar|cet6|奇特的} magic to a library after the last visitor has gone."),
    seg(1, "The {fluorescent|ielts|荧光的} lights {hum|cet6|发出嗡嗡声} overhead, a low {drone|gre|嗡嗡声} that no one notices in daylight."),
    seg(2, "Shadows pool between the {stacks|kaoyan|书架}, and the spines of the books seem to lean forward, eager to be noticed."),
    seg(3, "A {clandestine|gre|秘密的} conversation begins, one that has, in some form, been going on for centuries."),
    seg(4, "Borges, who was both a librarian and blind, {imagined|cet4|想象} paradise as a kind of library."),
    seg(5, "He understood that books are not merely {repositories|gre|储藏室} of information, but {sanctuaries|gre|庇护所} of attention."),
    seg(6, "To enter one at night is to {trespass|kaoyan|擅入} gently on the lives of strangers who have long since gone to bed."),
    seg(7, "The {custodian|kaoyan|看守人} switches off the reading lamps one by one, and the building exhales."),
    seg(8, "In that exhale you can hear, if you listen, the {accumulated|cet6|积累的} whispers of every reader who ever sat there."),
    seg(9, "It is, perhaps, the closest thing we have to a {congregation|gre|聚集} of ghosts that is also kind."),
  ],
};

// Stats for the legend.
function articleStats(article) {
  const counts = { cet4:0, cet6:0, kaoyan:0, ielts:0, gre:0 };
  let total = 0;
  for (const s of article.segments) {
    for (const tok of s.tokens) {
      if (tok.isWord) total++;
      if (tok.level) counts[tok.level]++;
    }
  }
  return { counts, total };
}

window.ARTICLE = ARTICLE;
window.LEVEL_LABELS = LEVEL_LABELS;
window.LEVEL_COLORS = LEVEL_COLORS;
window.articleStats = articleStats;
