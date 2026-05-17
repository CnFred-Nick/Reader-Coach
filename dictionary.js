// Embedded difficulty dictionary — a representative 150-word slice across
// five tiers. Lookup happens in tier order so the *lowest* tier a word
// appears in wins (which is what students want: "is this a CET-4 word?"
// should beat "is this also in the GRE list?").
//
// This is intentionally small for the prototype. Phase 1 swaps this out
// for a remote JSON dictionary; the API (window.lookup) stays the same.

const DICT = {
  cet4: {
    absorb:      { pos: 'v.',   gloss: '吸收' },
    abstract:    { pos: 'adj.', gloss: '抽象的' },
    ample:       { pos: 'adj.', gloss: '充足的' },
    awkward:     { pos: 'adj.', gloss: '尴尬的；笨拙的' },
    cautious:    { pos: 'adj.', gloss: '谨慎的' },
    concrete:    { pos: 'adj.', gloss: '具体的；混凝土的' },
    confess:     { pos: 'v.',   gloss: '坦白' },
    consume:     { pos: 'v.',   gloss: '消耗；吃掉' },
    decline:     { pos: 'v./n.', gloss: '下降；婉拒' },
    deserve:     { pos: 'v.',   gloss: '应得' },
    eager:       { pos: 'adj.', gloss: '热切的' },
    fierce:      { pos: 'adj.', gloss: '凶猛的；激烈的' },
    forbid:      { pos: 'v.',   gloss: '禁止' },
    fragile:     { pos: 'adj.', gloss: '脆弱的' },
    ghost:       { pos: 'n.',   gloss: '鬼；幽灵' },
    glance:      { pos: 'v./n.', gloss: '瞥一眼' },
    gloomy:      { pos: 'adj.', gloss: '阴郁的；昏暗的' },
    hollow:      { pos: 'adj.', gloss: '空心的；空洞的' },
    intimate:    { pos: 'adj.', gloss: '亲密的' },
    occasion:    { pos: 'n.',   gloss: '场合' },
    odd:         { pos: 'adj.', gloss: '奇怪的；奇数的' },
    overhead:    { pos: 'adv./adj.', gloss: '在头顶上；上方的' },
    refuge:      { pos: 'n.',   gloss: '避难所' },
    reluctant:   { pos: 'adj.', gloss: '不情愿的' },
    severe:      { pos: 'adj.', gloss: '严重的；严厉的' },
    sigh:        { pos: 'v./n.', gloss: '叹息' },
    sincere:     { pos: 'adj.', gloss: '真诚的' },
    solid:       { pos: 'adj.', gloss: '固体的；牢固的' },
    sturdy:      { pos: 'adj.', gloss: '坚固的' },
    visitor:     { pos: 'n.',   gloss: '访客' },
    whisper:     { pos: 'v./n.', gloss: '低声说；低语' },
  },
  cet6: {
    acknowledge: { pos: 'v.',   gloss: '承认；致谢' },
    accumulate:  { pos: 'v.',   gloss: '积累' },
    ambiguous:   { pos: 'adj.', gloss: '模糊的；歧义的' },
    coherent:    { pos: 'adj.', gloss: '连贯的；条理清晰的' },
    contemplate: { pos: 'v.',   gloss: '凝视；思忖' },
    diligent:    { pos: 'adj.', gloss: '勤勉的' },
    elaborate:   { pos: 'adj./v.', gloss: '精心制作的；详尽阐述' },
    eloquent:    { pos: 'adj.', gloss: '雄辩的；有说服力的' },
    embark:      { pos: 'v.',   gloss: '上船；着手' },
    exhale:      { pos: 'v.',   gloss: '呼气' },
    flourish:    { pos: 'v.',   gloss: '繁荣；茁壮成长' },
    fluctuate:   { pos: 'v.',   gloss: '波动' },
    foster:      { pos: 'v.',   gloss: '培养；促进' },
    hum:         { pos: 'v.',   gloss: '发出嗡嗡声；哼唱' },
    immense:     { pos: 'adj.', gloss: '巨大的' },
    inevitable:  { pos: 'adj.', gloss: '不可避免的' },
    integrate:   { pos: 'v.',   gloss: '整合；融入' },
    linger:      { pos: 'v.',   gloss: '逗留；徘徊' },
    obscure:     { pos: 'adj./v.', gloss: '晦涩的；遮蔽' },
    ornate:      { pos: 'adj.', gloss: '华丽的' },
    peculiar:    { pos: 'adj.', gloss: '奇特的；独特的' },
    profound:    { pos: 'adj.', gloss: '深刻的；深远的' },
    prevalent:   { pos: 'adj.', gloss: '普遍的；流行的' },
    radiant:     { pos: 'adj.', gloss: '光芒四射的' },
    serene:      { pos: 'adj.', gloss: '宁静的' },
    spine:       { pos: 'n.',   gloss: '脊柱；书脊' },
    subtle:      { pos: 'adj.', gloss: '微妙的；不易察觉的' },
    tranquil:    { pos: 'adj.', gloss: '宁静的' },
    vibrant:     { pos: 'adj.', gloss: '充满活力的；鲜艳的' },
    weary:       { pos: 'adj.', gloss: '疲倦的' },
  },
  kaoyan: {
    abate:       { pos: 'v.',   gloss: '减轻；减少' },
    advocate:    { pos: 'v./n.', gloss: '提倡；提倡者' },
    austere:     { pos: 'adj.', gloss: '朴素的；严厉的' },
    bequeath:    { pos: 'v.',   gloss: '遗赠' },
    contrive:    { pos: 'v.',   gloss: '设计；图谋' },
    custodian:   { pos: 'n.',   gloss: '看守人；管理员' },
    denote:      { pos: 'v.',   gloss: '指示；表示' },
    depict:      { pos: 'v.',   gloss: '描绘' },
    discreet:    { pos: 'adj.', gloss: '谨慎的；慎重的' },
    elucidate:   { pos: 'v.',   gloss: '阐明' },
    eminent:     { pos: 'adj.', gloss: '著名的；显赫的' },
    exemplify:   { pos: 'v.',   gloss: '举例说明；典型代表' },
    fervent:     { pos: 'adj.', gloss: '热切的' },
    frugal:      { pos: 'adj.', gloss: '节俭的' },
    indignant:   { pos: 'adj.', gloss: '愤慨的' },
    laborious:   { pos: 'adj.', gloss: '费力的' },
    meticulous:  { pos: 'adj.', gloss: '一丝不苟的' },
    pertinent:   { pos: 'adj.', gloss: '相关的；切题的' },
    poignant:    { pos: 'adj.', gloss: '心酸的；尖锐的' },
    pristine:    { pos: 'adj.', gloss: '原始的；崭新的' },
    rebuke:      { pos: 'v.',   gloss: '指责' },
    refute:      { pos: 'v.',   gloss: '驳斥' },
    rendition:   { pos: 'n.',   gloss: '演绎；表演' },
    scrutinize:  { pos: 'v.',   gloss: '仔细审查' },
    solitary:    { pos: 'adj.', gloss: '孤独的；单独的' },
    stack:       { pos: 'n.',   gloss: '书架；一叠' },
    succumb:     { pos: 'v.',   gloss: '屈服；死于' },
    tedious:     { pos: 'adj.', gloss: '乏味的' },
    trespass:    { pos: 'v.',   gloss: '擅入；侵犯' },
    veneration:  { pos: 'n.',   gloss: '尊敬' },
  },
  ielts: {
    anthropology:{ pos: 'n.',   gloss: '人类学' },
    biodiversity:{ pos: 'n.',   gloss: '生物多样性' },
    calibrate:   { pos: 'v.',   gloss: '校准' },
    catalyst:    { pos: 'n.',   gloss: '催化剂' },
    chronology:  { pos: 'n.',   gloss: '年代顺序' },
    coalition:   { pos: 'n.',   gloss: '联盟' },
    correlate:   { pos: 'v.',   gloss: '相关；关联' },
    demographic: { pos: 'adj./n.', gloss: '人口统计的' },
    deposit:     { pos: 'n./v.', gloss: '沉积；存款' },
    ecosystem:   { pos: 'n.',   gloss: '生态系统' },
    erosion:     { pos: 'n.',   gloss: '侵蚀' },
    excavate:    { pos: 'v.',   gloss: '挖掘' },
    fluorescent: { pos: 'adj.', gloss: '荧光的' },
    geothermal:  { pos: 'adj.', gloss: '地热的' },
    hierarchy:   { pos: 'n.',   gloss: '等级体系' },
    hypothesis:  { pos: 'n.',   gloss: '假设' },
    irrigation:  { pos: 'n.',   gloss: '灌溉' },
    longitude:   { pos: 'n.',   gloss: '经度' },
    metabolism:  { pos: 'n.',   gloss: '新陈代谢' },
    migration:   { pos: 'n.',   gloss: '迁徙；迁移' },
    photosynthesis:{ pos: 'n.', gloss: '光合作用' },
    proliferate: { pos: 'v.',   gloss: '激增；扩散' },
    sediment:    { pos: 'n.',   gloss: '沉积物' },
    sustainable: { pos: 'adj.', gloss: '可持续的' },
    synthesis:   { pos: 'n.',   gloss: '综合；合成' },
    terrestrial: { pos: 'adj.', gloss: '陆地的' },
  },
  gre: {
    aberration:  { pos: 'n.',   gloss: '反常；偏离' },
    abscond:     { pos: 'v.',   gloss: '潜逃' },
    clandestine: { pos: 'adj.', gloss: '秘密的；私下的' },
    congregation:{ pos: 'n.',   gloss: '聚集；会众' },
    drone:       { pos: 'n.',   gloss: '低嗡声；无人机' },
    ephemeral:   { pos: 'adj.', gloss: '短暂的' },
    enigmatic:   { pos: 'adj.', gloss: '神秘难解的' },
    erudite:     { pos: 'adj.', gloss: '博学的' },
    evanescent:  { pos: 'adj.', gloss: '转瞬即逝的' },
    feign:       { pos: 'v.',   gloss: '假装' },
    garrulous:   { pos: 'adj.', gloss: '喋喋不休的' },
    ineffable:   { pos: 'adj.', gloss: '难以言喻的' },
    laconic:     { pos: 'adj.', gloss: '简洁的；言简意赅的' },
    luminous:    { pos: 'adj.', gloss: '发光的；璀璨的' },
    nascent:     { pos: 'adj.', gloss: '初生的；新兴的' },
    obfuscate:   { pos: 'v.',   gloss: '使模糊' },
    paradox:     { pos: 'n.',   gloss: '悖论' },
    paragon:     { pos: 'n.',   gloss: '典范' },
    pellucid:    { pos: 'adj.', gloss: '清澈的；明晰的' },
    perfunctory: { pos: 'adj.', gloss: '敷衍的' },
    quixotic:    { pos: 'adj.', gloss: '不切实际的' },
    repository:  { pos: 'n.',   gloss: '储藏室；宝库' },
    sanctuary:   { pos: 'n.',   gloss: '庇护所；圣殿' },
    sophistry:   { pos: 'n.',   gloss: '诡辩' },
    surreptitious:{ pos: 'adj.',gloss: '偷偷摸摸的' },
    taciturn:    { pos: 'adj.', gloss: '沉默寡言的' },
    ubiquitous:  { pos: 'adj.', gloss: '无处不在的' },
    vex:         { pos: 'v.',   gloss: '使恼怒' },
    voracious:   { pos: 'adj.', gloss: '贪婪的；如饥似渴的' },
    zealous:     { pos: 'adj.', gloss: '热心的' },
  },
};

const TIER_ORDER = ['cet4','cet6','kaoyan','ielts','gre'];
const TIER_LABEL = { cet4:'CET-4', cet6:'CET-6', kaoyan:'考研', ielts:'雅思托福', gre:'GRE' };
const TIER_COLOR = { cet4:'#6EC1FF', cet6:'#A78BFA', kaoyan:'#F472B6', ielts:'#FB923C', gre:'#EF4444' };

// Super-simple suffix lemmatizer. Goes through tier dictionaries first
// looking for the raw form, then for a handful of common inflections.
// Returns { tier, base, entry } or null.
function lookupTier(word) {
  const lower = word.toLowerCase();
  for (const tier of TIER_ORDER) {
    if (DICT[tier][lower]) return { tier, base: lower, entry: DICT[tier][lower] };
  }
  // Try lemmatized forms.
  for (const base of lemmaCandidates(lower)) {
    for (const tier of TIER_ORDER) {
      if (DICT[tier][base]) return { tier, base, entry: DICT[tier][base] };
    }
  }
  return null;
}

function lemmaCandidates(w) {
  const out = [];
  // -ies → -y    (libraries → library)
  if (w.endsWith('ies') && w.length > 4) out.push(w.slice(0, -3) + 'y');
  // -ied → -y    (carried → carry)
  if (w.endsWith('ied') && w.length > 4) out.push(w.slice(0, -3) + 'y');
  // -es          (matches → match), and -s
  if (w.endsWith('es') && w.length > 3) out.push(w.slice(0, -2));
  if (w.endsWith('s')  && w.length > 3) out.push(w.slice(0, -1));
  // -ed and -ing — also try with doubled consonant collapsed
  if (w.endsWith('ed') && w.length > 3) {
    out.push(w.slice(0, -2));
    out.push(w.slice(0, -1));   // accumulated → accumulate (drop only d)
    // doubled-consonant (stopped → stop)
    if (w.length > 4 && w[w.length-3] === w[w.length-4]) out.push(w.slice(0, -3));
  }
  if (w.endsWith('ing') && w.length > 4) {
    out.push(w.slice(0, -3));
    out.push(w.slice(0, -3) + 'e');   // contemplating → contemplate
    if (w.length > 5 && w[w.length-4] === w[w.length-5]) out.push(w.slice(0, -4));
  }
  // -er / -est / -ly — comparative & adverbial
  if (w.endsWith('er')  && w.length > 4) out.push(w.slice(0, -2));
  if (w.endsWith('est') && w.length > 5) out.push(w.slice(0, -3));
  if (w.endsWith('ly')  && w.length > 4) out.push(w.slice(0, -2));
  return out;
}

window.DICT = DICT;
window.TIER_ORDER = TIER_ORDER;
window.TIER_LABEL = TIER_LABEL;
window.TIER_COLOR = TIER_COLOR;
window.lookupTier = lookupTier;
