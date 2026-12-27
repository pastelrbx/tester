// Ringa <-> English translation engine. Pure functions, no DOM.
// tools/build_translator.py turns this file into an ES module for the site (site/src/lib/generated/translator.js).
// Grammar source: ringa/02-grammar.md. Dictionary: data/lexicon/ (passed in as LEX by tools/build_translator.py).
//
// Both directions work the same way: read the sentence into a clause (who, what, verb, tense, places,
// smaller clauses inside it), then write that clause in the other language. The parts of this file:
//   1. dictionary and grammar words    2. English word forms      3. reading English
//   4. writing Ringa                   5. reading Ringa           6. writing English
//   7. word-by-word gloss and dictionary search
//
// FUNC gives the parser each grammar word's role; tools/test_translator.js checks that every one of
// them is a dictionary word, so the engine cannot invent grammar words the data does not have.
function makeRinga(LEX) {
'use strict';

// ================================================================== 1. dictionary and grammar words
// Particles, prepositions and other closed-class words, with their English role.
const FUNC = {
  su: { p: 'part', g: 'SUBJ', m: 'subject marker' },
  obu: { p: 'part', g: 'OBJ', m: 'object marker' },
  tema: { p: 'part', g: 'TOPIC', m: 'topic marker' },
  de: { p: 'part', g: 'of', m: 'of (possessed de possessor)' },
  na: { p: 'part', g: 'to', m: 'to, toward' },
  bi: { p: 'part', g: 'with/at', m: 'at, by means of' },
  kue: { p: 'part', g: '?', m: 'question marker' },
  anka: { p: 'part', g: 'also', m: 'also, too' },
  e: { p: 'conj', g: 'and', m: 'and' },
  ya: { p: 'part', g: 'yes/right?', m: 'yes; at the end: right?' },
  nei: { p: 'interj', g: 'no', m: 'no' },
  po: { p: 'part', g: 'please', m: 'please (politeness)' },
  o: { p: 'conj', g: 'or', m: 'or' },
  aba: { p: 'conj', g: 'but', m: 'but' },
  kauza: { p: 'conj', g: 'because', m: 'because (ends its clause)' },
  aga: { p: 'conj', g: 'if', m: 'if (ends its clause)' },
  dan: { p: 'conj', g: 'than', m: 'than' },
  mera: { p: 'adv', g: 'more', m: 'more' },
  masima: { p: 'adv', g: 'most', m: 'most' },
  poru: { p: 'prep', g: 'for', m: 'for' },
  kontora: { p: 'prep', g: 'against', m: 'against' },
  minu: { p: 'prep', g: 'without', m: 'without' },
  bifo: { p: 'prep', g: 'before', m: 'before' },
  posu: { p: 'prep', g: 'after', m: 'after' },
  supura: { p: 'prep', g: 'on/above', m: 'above, on' },
  subu: { p: 'prep', g: 'under', m: 'under' },
  toran: { p: 'prep', g: 'through', m: 'through' },
  intera: { p: 'prep', g: 'between', m: 'between' },
  fon: { p: 'prep', g: 'from', m: 'from' },
  dito: { p: 'dem', g: 'this', m: 'this' },
  dato: { p: 'dem', g: 'that', m: 'that' },
};
const NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const NUM_R = ['', 'un', 'du', 'tiri', 'fia', 'fifu', 'se', 'sete', 'oto', 'nove', 'deka'];

const byRinga = {};          // ringa word -> [entry]
const byEnglish = {};        // english sense -> [{r, p, rank}]
const phrases = {};          // first word -> [{rest, r, p, ...}]: senses of more than one word (wake up, mobile phone)
function senses(m) {
  return m.replace(/\([^)]*\)/g, '').split(/[,;\/]| or /).map(s => s.trim().toLowerCase().replace(/^(to|be) /, ''))
    .filter(Boolean);
}
const posList = p => Array.isArray(p) ? p : p === 'adj/v' ? ['adj'] : String(p).split('/');
// A verb entry may also give its noun: "answer; an answer", "rest, take a break; rest" (grammar §3.2)
function nounSenses(e) {
  if (posList(e.p)[0] !== 'v' || /casual/.test(e.m)) return [];
  const [first, ...more] = e.m.replace(/\([^)]*\)/g, '').split(';').map(s => s.trim().toLowerCase());
  const verbs = first.split(/,\s*/);
  return more.flatMap(s => s.split(/,\s*/)).filter(s => /^an? /.test(s) || verbs.includes(s) || /(tion|breath)$/.test(s)).map(s => s.replace(/^an? /, ''));
}
const has = r => !!byRinga[r] || !!FUNC[r];
function addPhrase(s, x) {
  const w = s.split(' ');
  (phrases[w[0]] = phrases[w[0]] || []).push({ rest: w.slice(1), ...x });
}
for (const e of LEX) {
  (byRinga[e.r] = byRinga[e.r] || []).push(e);
  if (e.p === 'num' || e.p === 'gram') continue;
  const ns = nounSenses(e);
  senses(e.m).forEach((s, k) => {
    s = s.replace(/^(an?|the) (?!lot|few|bit)/, '').replace(/[!?.]/g, '').trim();
    const p = ns.includes(s) && k > 0 ? 'n' : posList(e.p)[0];
    if (s.includes(' ')) { addPhrase(s, { r: e.r, p }); return; }
    (byEnglish[s] = byEnglish[s] || []).push({ r: e.r, p, rank: k });
  });
}
for (const [r, f] of Object.entries(FUNC)) if (!byRinga[r]) byRinga[r] = [{ r, p: f.p, m: f.m, e: '', s: 'Grammar words' }];

// Place and direction adverbs that also stand before a noun (grammar §7: hinta hausu, behind the house)
const PLACE_ADV = { hinta: 'behind', forune: 'in front of', nahe: 'near', ausu: 'outside', feren: 'far from', rinku: 'to the left of', rehitsu: 'to the right of' };
const PREPS = { poru: 'for', kontora: 'against', minu: 'without', bifo: 'before', posu: 'after', supura: 'on', subu: 'under',
  toran: 'through', intera: 'between', fon: 'from', bisu: 'until', omu: 'about', samu: 'like' };
// A sentence can be a noun when "dato" closes it (grammar §13: Ono su zikomen dato obu mi su kena). That rule came
// into the grammar together with the word omu, so without that word the sentence stands first and "dato" points back to it.
const NESTED = has('omu');
const isPrepR = r => !!PREPS[r] && r !== 'samu' && has(r);

// When an English word fits several Ringa words, the everyday one: word -> { part of speech: ringa }
const PICK = {
  live: { v: 'viva' }, life: { n: 'viva' }, blue: { adj: 'burau' }, light: { n: 'rumo', adj: 'reti' }, right: { adj: 'rihuti' }, easy: { adj: 'reti' }, clock: { n: 'kuro' }, kind: { n: 'soruto', adj: 'miri' },
  beach: { n: 'sutoran' }, coast: { n: 'kusuto' }, spring: { n: 'vesuna' }, chest: { n: 'burusuto' }, letter: { n: 'burefu' }, lie: { v: 'rugen' },
  give: { v: 'gibu' }, change: { v: 'vekuse' }, call: { v: 'rope' }, back: { n: 'rukun' }, long: { adj: 'rongo' }, nice: { adj: 'gudo' },
  bat: {}, party: { n: 'fesuta' }, card: { n: 'karuta' }, language: { n: 'ringa' }, tongue: { n: 'tungu' }, city: { n: 'sutado' }, town: { n: 'dorupu' },
  class: { n: 'kurase' }, page: { n: 'sida' }, side: { n: 'sida' }, way: { n: 'vegu' }, reason: { n: 'gurunto' }, spirit: { n: 'geisu' }, house: { n: 'hausu' },
  hot: { adj: 'heisu' }, sweet: { adj: 'sote' }, hard: { adj: 'harudo' }, taste: { v: 'sumaku' }, stand: { v: 'sutan' }, chicken: { n: 'henu' }, ball: { n: 'baru' },
  mind: { n: 'geisu' }, order: { n: 'orudo' }, work: { n: 'aruba', v: 'roba' }, play: { v: 'supiru' }, turn: { v: 'vende' }, think: { v: 'denke' },
  tail: { n: 'shuwantsu' }, shine: { v: 'radia' }, rest: { n: 'ruhe', v: 'ruhe' }, first: { adj: 'purima' }, best: { adj: 'purima' }, minister: {}, bright: { adj: 'kura' },
};
// The same meaning under another English word. Used only when the dictionary has no entry of its own for the word.
const SAME = {
  mum: 'mama', mommy: 'mama', mummy: 'mama', daddy: 'papa', boyfriend: 'patonu', girlfriend: 'patonu', husband: 'patonu', wife: 'patonu', spouse: 'patonu',
  granny: 'oma', bike: 'vero', cab: 'takusi', phone: 'terefon', telephone: 'terefon', cellphone: 'mobiru', smartphone: 'mobiru', plane: 'avion', aeroplane: 'avion',
  tv: 'tivi', telly: 'tivi', cop: 'porisu', picture: 'biruto', pic: 'foto', photograph: 'foto', pal: 'furen', buddy: 'furen', mate: 'furen', bunny: 'kanin',
  physician: 'dokuta', fall: 'fare', ocean: 'okean', stone: 'suten', rock: 'suten', supermarket: 'marukuto', store: 'shopu', shop: 'shopu', street: 'sutorase',
  large: 'guroto', huge: 'guroto', enormous: 'guroto', giant: 'guroto', little: 'piti', tiny: 'piti', great: 'subera', awesome: 'subera', amazing: 'subera', fantastic: 'subera', excellent: 'subera',
  lovely: 'bera', pretty: 'bera', handsome: 'bera', gorgeous: 'bera', ill: 'siku', glad: 'gurado', afraid: 'tima', frightened: 'tima', mad: 'ira', loud: 'rauto', silent: 'sira',
  tasty: 'gusuta', okay: 'gudo', ok: 'gudo', yummy: 'gusuta', intelligent: 'kuroku', correct: 'rihuti', incorrect: 'faruse', wealthy: 'rika', quick: 'rapa', rapid: 'rapa', funny: 'amusa', fine: 'gudo', well: 'gudo',
  terrible: 'maru', awful: 'maru', horrible: 'maru', evil: 'maru', exhausted: 'fati', tough: 'difi', chilly: 'korudo', damp: 'nate', amazed: 'sutaune', surprised: 'sutaune', unhappy: 'torisuto',
  work: 'aruba', talk: 'tara', chat: 'tara', tell: 'sage', ask: 'furaga', beg: 'furaga', purchase: 'kupa', pick: 'kize', select: 'kize', reply: 'anto', yell: 'shurai', weep: 'pura', glance: 'guke', observe: 'guke', construct: 'baue', repair: 'repara',
  assist: 'herupu', locate: 'finde', own: 'habe', require: 'nodi', allow: 'eraube', permit: 'eraube', obtain: 'kurige', jog: 'ran', stroll: 'wanda', halt: 'sutopu', finish: 'endo', complete: 'endo', continue: 'buribe',
  donate: 'shenke', love: 'ribu', phone_: null, murder: 'tode', marry: 'hairate', join: 'komen', discover: 'finde', reside: 'vone', drive: 'rija', perhaps: 'mogu', possibly: 'mogu', probably: 'mogu',
  frequently: 'ofute', usually: 'ofute', constantly: 'ime', forever: 'ime', immediately: 'nun', nearly: 'fasuto', rather: 'sere', quite: 'sere', extremely: 'sere', totally: 'gantsu', entirely: 'gantsu', truly: 'virukin', actually: 'virukin',
  goodbye: 'chao', human: 'human', still: 'noku', outdoors: 'ausu', nearby: 'nahe', evening: 'aben', afternoon: 'midagu', kid: 'kindu', folks: 'rudu', crowd: 'rudu', road: 'ruta', highway: 'ruta', hunger: 'hunga', thirst: 'dorusu', film: 'firumu', movie: 'firumu',
  pants: 'hoze', sneakers: 'shu', shoe: 'shu', glass: 'guraze', cup: 'tase', mug: 'tase', fridge: null, english: null, jacket: 'manteru', illness: null, alive: null, storey: null, kitty: 'kato', doggy: 'hundo', puppy: 'hundo', kitten: 'kato', piglet: 'poka',
};
// No Ringa word yet: the closest one there is. The translator says so in a note.
const NEAR = {
  food: 'maruti', lunch: 'maruti', dinner: 'maruti', breakfast: 'maruti', supper: 'maruti', restaurant: 'kafe', return: 'komen', leave: 'va', depart: 'va', keep: 'horude', earn: 'kurige', invite: 'furaga',
  strange: 'varia', weird: 'varia', special: 'varia', sleepy: 'fati', boat: 'boto', future: 'tenpo', career: 'aruba', cook_: null, proud: 'gurado', excited: 'gurado', angry: 'ira', bored: 'fati', upset: 'torisuto', lonely: 'aren',
  important: 'guroto', favorite: 'purima', favourite: 'purima', certainly: 'virukin', definitely: 'virukin', later: 'dane', prefer: 'mage', wear: 'torage', dine: 'eda', cute: 'sote', begin_: null, seem: 'esuta',
};
// adjectives and participles that Ringa says with a verb: "is dead" = died, "is closed" = closed itself. [verb, tense]
// words after which an unknown word is certainly a verb, or an adjective: for the English of a marked word («smoke»)
const UNK_VERB = new Set('smoke depend matter mind miss hurt knock pass hurry sneeze cough yawn whisper hug belong happen appear disappear improve suggest avoid argue apologize relax practice practise succeed fail refuse accept recommend behave complain exist sound seem wear shave'.split(' '));
const unkAdj = g => !UNK_VERB.has(g) && (/(ful|ous|ive|able|ible|less|ish|ic|ed|ly|ent|ant|ar)$/.test(g) && !/(bed|seed|need|weed|music|clinic|fish|car|star|bar|student|plant|elephant|restaurant|parent|accent|event|moment|family|ally|fly|garlic|plastic|fabric|bicycle|table|cable|guitar|sugar|dollar|collar|calendar)$/.test(g) || /ment$/.test(g) === false && ['sure', 'ready', 'round', 'serious', 'sorry', 'boring', 'interesting', 'exciting', 'amazing', 'tiring', 'surprising', 'annoying', 'spicy', 'cloudy', 'foggy', 'lucky', 'busy', 'lazy', 'crazy', 'healthy', 'dirty', 'noisy', 'messy', 'shy', 'last', 'next', 'late', 'impossible', 'free', 'fair', 'jealous', 'final', 'normal', 'legal', 'royal', 'local', 'usual', 'equal', 'modern', 'ancient', 'secret', 'private', 'public', 'similar'].includes(g));
const STATIVE = { dead: ['mori', 'zo'], asleep: ['doma', ''], alive: ['viva', ''], awake: ['veka', 'zo'], married: ['hairate', 'zo'], born: ['gebore', 'keep'],
  gone: ['va', 'zo'], finished: ['endo', 'zo'], done: ['endo', 'zo'], over: ['endo', 'zo'], lost: ['feriru', 'zo'], broken: ['bureku', 'zo'], closed: ['suruta', 'zo'], frozen: ['furize', 'zo'], worried: ['sorugu', ''], located: ['esuta', ''] };

// American and British spelling of the same word
const SPELL = [[/or$/, 'our'], [/or(?=(ful|less|ite|ing|ed|s)$)/, 'our'], [/^gray$/, 'grey'], [/ter$/, 'tre'], [/iz(e|ing|ed)$/, 'is$1'], [/^(jewel|travel|marvel)(er|ing|ed)$/, '$1l$2'], [/^program$/, 'programme'], [/^mom$/, 'mum'], [/^tire$/, 'tyre'], [/^airplane$/, 'aeroplane'], [/^math$/, 'maths']];
const respell = w => { for (const [x, y] of SPELL) { const s = w.replace(x, y); if (s !== w && byEnglish[s]) return s; } const s = w.replace(/our(?=$|ful$|less$|ite$)/, 'or'); return s !== w && byEnglish[s] ? s : null; };
function enLookup(w) {
  if (!byEnglish[w] && !SAME[w] && !NEAR[w] && w.length > 3) w = respell(w) || w;
  let list = (byEnglish[w] || []).slice();
  const add = (r, near) => { const e = r && byRinga[r]; if (e) list.push({ r, p: posList(e[0].p)[0], rank: near ? 3 : 0, near }); };
  // a synonym counts when the dictionary has no entry for the word, or only one of another kind ("a fine", but not "I'm fine")
  const s = SAME[w] && byRinga[SAME[w]]; if (s && !list.some(x => x.p === posList(s[0].p)[0])) add(SAME[w], false);
  if (!list.length && NEAR[w]) add(NEAR[w], true);
  const pk = PICK[w];
  if (pk) { for (const [p, x] of Object.entries(pk)) if (byRinga[x] && !list.some(y => y.r === x)) list.push({ r: x, p, rank: 0 }); list = list.map(x => pk[x.p] === x.r ? { ...x, rank: -1 } : x); }
  return list.sort((a, b) => a.rank - b.rank);
}

// Adjective ending -ji (grammar §6.2): NOUN-ji = "to do with NOUN", added to the whole word.
// English relational adjectives that do not just add an ending to their noun:
const REL_EN = {
  anal: 'anus', oral: 'mouth', solar: 'sun', lunar: 'moon', cardiac: 'heart', dental: 'tooth', nasal: 'nose',
  manual: 'hand', urban: 'city', marine: 'sea', maritime: 'sea', physical: 'body', bodily: 'body', mental: 'mind',
  wooden: 'wood', golden: 'gold', global: 'world', worldly: 'world', familial: 'family', childish: 'child',
  childlike: 'child', maternal: 'mother', paternal: 'father', national: 'country', nocturnal: 'night',
  canine: 'dog', feline: 'cat', domestic: 'house', aquatic: 'water', fiery: 'fire', natural: 'nature',
  salty: 'salt', dangerous: 'danger', sunny: 'sun', rainy: 'rain', snowy: 'snow', windy: 'wind', sandy: 'sand', bloody: 'blood', magical: 'magic', electric: 'electricity', cultural: 'culture', musical: 'music', sexual: 'sex', historical: 'history', historic: 'history', vaginal: 'vagina', penile: 'penis',
  royal: 'king', verbal: 'word', textual: 'text', artistic: 'art', scholastic: 'school', vocal: 'voice',
};
// These read as judgements or are rare in English, so NOUN-ji is shown as a plain noun before the head instead.
const REL_NOT_BACK = new Set(['childish', 'childlike', 'familial', 'feline', 'canine', 'domestic', 'fiery', 'worldly', 'royal', 'scholastic', 'textual', 'verbal', 'national', 'manual', 'mental']);
function relNoun(en) {                 // English noun -> Ringa noun, or null
  const n = enLookup(en).find(x => x.p === 'n');
  return n ? n.r : null;
}
// English adjective -> Ringa NOUN-ji, when the dictionary has no adjective for it
function enRelAdj(w) {
  const bases = [];
  if (REL_EN[w]) bases.push(REL_EN[w]);
  const m = w.match(/^(.{4,}?)(ical|ial|ual|al|ic|ish|ous|ary|en|an|ian|y)$/);
  if (m) { const b = m[1]; bases.push(b, b + 'e', b + 'y', b + 'a', b + 'um', b + 'us'); }
  const ic = w.match(/^(.{3,})ic$/);        // Blue's own style: anusic, sunic
  if (ic) bases.push(ic[1]);
  for (const b of bases) { const r = relNoun(b); if (r) return { r: r + 'ji', noun: b }; }
  return null;
}
let REL_R = null;
function relEnglish(root) {           // Ringa noun -> English adjective for NOUN-ji
  if (!REL_R) { REL_R = {}; for (const [adj, en] of Object.entries(REL_EN)) { if (REL_NOT_BACK.has(adj)) continue; const r = relNoun(en); if (r && !REL_R[r]) REL_R[r] = adj; } }
  return REL_R[root] || null;
}
const NUM_WORD = n => n <= 10 ? NUM_EN[n] : n === 100 ? 'a hundred' : n === 1000 ? 'a thousand' : n === 1000000 ? 'a million' : String(n);

// ================================================================== 2. English word forms
const IRR = {   // base: [past, participle]
  be: ['was', 'been'], eat: ['ate', 'eaten'], see: ['saw', 'seen'], go: ['went', 'gone'], come: ['came', 'come'],
  drink: ['drank', 'drunk'], give: ['gave', 'given'], take: ['took', 'taken'], have: ['had', 'had'],
  make: ['made', 'made'], do: ['did', 'done'], say: ['said', 'said'], speak: ['spoke', 'spoken'],
  sit: ['sat', 'sat'], stand: ['stood', 'stood'], ride: ['rode', 'ridden'], run: ['ran', 'run'],
  fly: ['flew', 'flown'], swim: ['swam', 'swum'], buy: ['bought', 'bought'], sell: ['sold', 'sold'],
  break: ['broke', 'broken'], read: ['read', 'read'], write: ['wrote', 'written'], teach: ['taught', 'taught'],
  sleep: ['slept', 'slept'], think: ['thought', 'thought'], know: ['knew', 'known'],
  understand: ['understood', 'understood'], forget: ['forgot', 'forgotten'], lose: ['lost', 'lost'],
  win: ['won', 'won'], fall: ['fell', 'fallen'], shine: ['shone', 'shone'], sing: ['sang', 'sung'],
  become: ['became', 'become'], hear: ['heard', 'heard'], wake: ['woke', 'woken'], shut: ['shut', 'shut'],
  rise: ['rose', 'risen'], drive: ['drove', 'driven'], feel: ['felt', 'felt'], find: ['found', 'found'],
  get: ['got', 'gotten'], tell: ['told', 'told'], bring: ['brought', 'brought'], meet: ['met', 'met'],
  leave: ['left', 'left'], put: ['put', 'put'], seek: ['sought', 'sought'], can: ['could', 'could'], hurt: ['hurt', 'hurt'], let: ['let', 'let'],
  steal: ['stole', 'stolen'], keep: ['kept', 'kept'], send: ['sent', 'sent'], spend: ['spent', 'spent'], build: ['built', 'built'], catch: ['caught', 'caught'],
  throw: ['threw', 'thrown'], grow: ['grew', 'grown'], blow: ['blew', 'blown'], choose: ['chose', 'chosen'], cut: ['cut', 'cut'], hit: ['hit', 'hit'], hold: ['held', 'held'],
  lead: ['led', 'led'], lend: ['lent', 'lent'], pay: ['paid', 'paid'], begin: ['began', 'begun'], bite: ['bit', 'bitten'], fight: ['fought', 'fought'], freeze: ['froze', 'frozen'],
  shake: ['shook', 'shaken'], shoot: ['shot', 'shot'], sink: ['sank', 'sunk'], swear: ['swore', 'sworn'], wear: ['wore', 'worn'], tear: ['tore', 'torn'], stick: ['stuck', 'stuck'],
  hang: ['hung', 'hung'], hide: ['hid', 'hidden'], draw: ['drew', 'drawn'], mean: ['meant', 'meant'], dream: ['dreamt', 'dreamt'], cost: ['cost', 'cost'], bet: ['bet', 'bet'], ring: ['rang', 'rung'],
  set: ['set', 'set'], show: ['showed', 'shown'], sweat: ['sweated', 'sweated'], spin: ['spun', 'spun'], swallow: ['swallowed', 'swallowed'], weave: ['wove', 'woven'], lay: ['laid', 'laid'], sweep: ['swept', 'swept'], melt: ['melted', 'melted'],
};
const PAST2BASE = {}, PART2BASE = {};
for (const [b, [p, pp]] of Object.entries(IRR)) { PAST2BASE[p] = b; PART2BASE[pp] = b; }
const IRR_PL = { children: 'child', people: 'person', men: 'man', women: 'woman', mice: 'mouse', feet: 'foot', geese: 'goose', oxen: 'ox',
  teeth: 'tooth', kids: 'kid', fish: 'fish', sheep: 'sheep', wolves: 'wolf', leaves: 'leaf', knives: 'knife', lives: 'life', wives: 'wife', loaves: 'loaf', thieves: 'thief', shelves: 'shelf', scarves: 'scarf' };
const PL_IRR = { child: 'children', person: 'people', man: 'men', woman: 'women', mouse: 'mice', foot: 'feet', goose: 'geese', ox: 'oxen', wolf: 'wolves', leaf: 'leaves', knife: 'knives', thief: 'thieves',
  tooth: 'teeth', fish: 'fish', sheep: 'sheep', deer: 'deer', shoes: 'shoes', glasses: 'glasses', clothes: 'clothes', scissors: 'scissors', trousers: 'trousers', news: 'news', stairs: 'stairs', sweets: 'sweets', people: 'people', 'human being': 'human beings', genitals: 'genitals' };
const COMP = { better: ['good', 'comp'], best: ['good', 'sup'], worse: ['bad', 'comp'], worst: ['bad', 'sup'], further: ['far', 'comp'], farther: ['far', 'comp'] };
const MASS = new Set('water coffee tea milk juice bread rice meat fruit sugar salt wine beer alcohol chocolate salad music money paper sex electricity fire rain snow wind time medicine clothes wifi internet light love sky family help food cheese butter honey oil sand gold silver iron wood glass air smoke dust ice weather nature freedom peace luck joy fear courage shame magic grass blood work news art sport culture history heat fog pasta soup cream flour pepper vinegar cocoa lemonade soap skin hair scissors trousers shoes glasses noodle petrol traffic tennis golf chess coal gas plastic metal sushi bacon ham honour power space earth life pizza football basketball volleyball handball hockey dinner lunch breakfast supper equality justice health death knowledge information advice luggage furniture traffic homework progress research patience grammar poetry literature chemistry physics biology mathematics philosophy science technology electricity cotton leather wool silk rubber oxygen'.split(' '));
// Monday, May ...: names of days and months, written with a capital in English and without "the"
const DAY_NAMES = new Set('monday tuesday wednesday thursday friday saturday sunday'.split(' '));
const MONTH_NAMES = new Set('january february march april may june july august september october november december'.split(' '));
const DAYS = new Set(), MONTHS = new Set();       // their Ringa words, from the dictionary
for (const e of LEX) { const s = senses(e.m)[0]; if (posList(e.p)[0] !== 'n' || !/time/i.test(e.s)) continue; if (DAY_NAMES.has(s)) DAYS.add(e.r); if (MONTH_NAMES.has(s)) MONTHS.add(e.r); }

// Candidate (base, inflection) pairs for an English word form.
function lemmas(w) {
  const out = [[w, '']];
  const add = (b, i) => { if (b && b.length > 1) out.push([b, i]); };
  if (PAST2BASE[w]) add(PAST2BASE[w], 'past');
  if (PART2BASE[w]) add(PART2BASE[w], 'part');
  if (IRR_PL[w]) add(IRR_PL[w], 'pl');
  if (COMP[w]) add(COMP[w][0], COMP[w][1]);
  if (w === 'has') add('have', '3s');
  if (w === 'does') add('do', '3s');
  if (w === 'lives') add('live', '3s'); if (w === 'leaves') add('leave', '3s');
  if (PAST2BASE[w] || PART2BASE[w] || IRR_PL[w]) return out;
  const dbl = s => (s.length > 2 && s[s.length - 1] === s[s.length - 2]) ? s.slice(0, -1) : null;
  if (/ies$/.test(w)) { add(w.slice(0, -3) + 'y', 'pl'); add(w.slice(0, -3) + 'y', '3s'); }
  if (/(s|sh|ch|x|o|z)es$/.test(w)) { add(w.slice(0, -2), 'pl'); add(w.slice(0, -2), '3s'); }
  if (/[^s]s$/.test(w)) { add(w.slice(0, -1), 'pl'); add(w.slice(0, -1), '3s'); }
  if (/ied$/.test(w)) add(w.slice(0, -3) + 'y', 'past');
  if (/ed$/.test(w)) { add(w.slice(0, -2), 'past'); add(w.slice(0, -1), 'past'); add(dbl(w.slice(0, -2)), 'past'); }
  if (/ing$/.test(w)) { add(w.slice(0, -3), 'ing'); add(w.slice(0, -3) + 'e', 'ing'); add(dbl(w.slice(0, -3)), 'ing'); if (/ying$/.test(w)) add(w.slice(0, -4) + 'ie', 'ing'); }
  if (/ier$/.test(w)) add(w.slice(0, -3) + 'y', 'comp');
  if (/iest$/.test(w)) add(w.slice(0, -4) + 'y', 'sup');
  if (/er$/.test(w)) { add(w.slice(0, -2), 'comp'); add(w.slice(0, -1), 'comp'); add(dbl(w.slice(0, -2)), 'comp'); }
  if (/est$/.test(w)) { add(w.slice(0, -3), 'sup'); add(w.slice(0, -2), 'sup'); add(dbl(w.slice(0, -3)), 'sup'); }
  return out;
}
function enPlural(n) {
  if (PL_IRR[n]) return PL_IRR[n];
  const sp = n.lastIndexOf(' ');
  if (sp > 0) return n.slice(0, sp + 1) + enPlural(n.slice(sp + 1));
  if (/[^aeiou]y$/.test(n)) return n.slice(0, -1) + 'ies';
  if (/(s|sh|ch|x)$/.test(n) || /(potat|tomat|her|volcan|mosquit|ech)o$/.test(n)) return n + 'es';
  return n + 's';
}
const onHead = f => v => { const sp = v.indexOf(' '); return sp > 0 ? f(v.slice(0, sp)) + v.slice(sp) : f(v); };   // "wake up" -> "woke up"
const DOUBLE = new Set(['grab', 'stop', 'plan', 'drop', 'shop', 'run', 'swim', 'sit', 'win', 'shut', 'put', 'get', 'cut', 'hit', 'set', 'bet', 'spin', 'nod', 'tip', 'hug', 'beg', 'jog', 'let', 'begin', 'forget', 'permit']);
const dblLast = v => DOUBLE.has(v) ? v + v[v.length - 1] : v;
const en3s = onHead(v => {
  if (v === 'have') return 'has'; if (v === 'be') return 'is'; if (v === 'do') return 'does'; if (v === 'go') return 'goes';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  if (/(s|sh|ch|x|o|z)$/.test(v)) return v + 'es';
  return v + 's';
});
const regPast = v => /e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : dblLast(v) + 'ed';
const enPast = onHead(v => IRR[v] ? IRR[v][0] : regPast(v));
const enPart = onHead(v => IRR[v] ? IRR[v][1] : regPast(v));
const enIng = onHead(v => v === 'be' ? 'being' : /[^e]ie$/.test(v) || v === 'lie' ? v.slice(0, -2) + 'ying' : /[^eoy]e$/.test(v) ? v.slice(0, -1) + 'ing' : dblLast(v) + 'ing');
const IRR_COMP = { good: ['better', 'best'], bad: ['worse', 'worst'], far: ['farther', 'farthest'], fun: ['more fun', 'most fun'], tired: ['more tired', 'most tired'], scared: ['more scared', 'most scared'] };
function enCompare(a, sup) {        // big -> bigger / biggest, expensive -> more / most expensive
  if (IRR_COMP[a]) return IRR_COMP[a][sup ? 1 : 0];
  const end = sup ? 'est' : 'er';
  const syl = (a.replace(/e$/, '').match(/[aeiouy]+/g) || []).length;
  if (/[^aeiou]y$/.test(a) && syl <= 2) return a.slice(0, -1) + 'i' + end;
  if (syl === 1 || ['quiet', 'simple', 'clever', 'narrow', 'yellow'].includes(a)) {
    if (/e$/.test(a)) return a + end.slice(1);
    if (/^[^aeiou]*[aeiou][bdgmnt]$/.test(a)) return a + a[a.length - 1] + end;
    return a + end;
  }
  return (sup ? 'most ' : 'more ') + a;
}
const aAn = s => s.replace(/\ba (?=(?:[aeio]|u(?!ni|se)|hour|honest))/gi, m => m[0] + 'n ');
const cap = s => s.replace(/^([«"(]*)([a-z])/, (m, a, b) => a + b.toUpperCase());

// ================================================================== 3. reading English
// Closed word classes. Values are Ringa words.
const EN = {
  poss: { my: 'mi', your: 'tu', his: 'ono', her: 'ona', its: 'eto', our: 'jumi', their: 'juonu', whose: 'wi' },
  possPron: { mine: 'mi', yours: 'tu', hers: 'ona', ours: 'jumi', theirs: 'juonu' },
  pron: { i: 'mi', me: 'mi', you: 'tu', he: 'ono', him: 'ono', she: 'ona', her: 'ona', it: 'eto', we: 'jumi', us: 'jumi',
    they: 'juonu', them: 'juonu', "y'all": 'jutu', someone: 'eman', somebody: 'eman', anyone: 'eman', anybody: 'eman', everyone: 'aro peso', everybody: 'aro peso',
    nobody: 'niman', something: 'etova', anything: 'etova', everything: 'aro dingu', nothing: 'nihitsu',
    myself: 'sebi', yourself: 'sebi', himself: 'sebi', herself: 'sebi', itself: 'sebi', ourselves: 'sebi', yourselves: 'sebi', themselves: 'sebi', themself: 'sebi', oneself: 'sebi' },
  dem: { this: 'dito', that: 'dato', these: 'dito', those: 'dato' },
  aux: { am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', be: 'be', been: 'be', being: 'be', do: 'do', does: 'do', did: 'do',
    have: 'have', has: 'have', had: 'have', will: 'will', shall: 'will', would: 'would', can: 'can', could: 'can', may: 'may', might: 'may', must: 'must', should: 'must' },
  neg: new Set(['not', "n't"]),
  prep: { around: 'toran', across: 'toran', along: 'toran', beside: 'nahe', in: 'in', at: 'in', inside: 'in', during: 'in', on: 'supura', onto: 'supura', upon: 'supura', to: 'na', into: 'na', toward: 'na', towards: 'na', with: 'bi', by: 'bi',
    for: 'poru', against: 'kontora', without: 'minu', before: 'bifo', after: 'posu', above: 'supura', over: 'supura',
    under: 'subu', below: 'subu', beneath: 'subu', underneath: 'subu', through: 'toran', between: 'intera', among: 'intera', from: 'fon', since: 'fon', until: 'bisu', till: 'bisu',
    about: 'omu', behind: 'hinta', near: 'nahe', outside: 'ausu', like: 'samu', of: 'de' },
  wh: { what: 'wato', which: 'wato', who: 'wi', whom: 'wi', where: 'wara', when: 'wen', why: 'wa', how: 'hu', whose: 'wi' },
  sub: { unless: 'aga', because: 'kauza', if: 'aga', when: 'wen', whenever: 'wen', while: 'wen', as: 'wen' },
  interj: { hello: 'hayo', hi: 'hayo', hey: 'hayo', bye: 'chao', goodbye: 'chao', thanks: 'gurashi', sorry: 'padon', pardon: 'padon',
    welcome: 'verukon', wow: 'vau', ah: 'aa', oh: 'aa', yes: 'ya', yeah: 'ya', yep: 'ya', no: 'nei', nope: 'nei', ok: 'oke', okay: 'oke', bravo: 'buravo' },
  // words with no job of their own in Ringa
  skip: new Set(['the', 'a', 'an', 'some', 'any', 'just', 'ever', 'even', 'else']),
};
// verbs that go bare before another verb (grammar §3.1): I want to drink, I like to sing
const HELPER = new Set(['kan', 'muse', 'vori', 'nodi', 'mage', 'ribu', 'hasa', 'purobe', 'begin', 'sutopu', 'endo', 'apuna', 'fageta', 'erine', 'genise', 'kize', 'hopu', 'buribe', 'wunshu']);
const MOTION = new Set(['va', 'komen', 'ran', 'wanda', 'furai', 'suimu', 'rija', 'intora', 'nere', 'kurimu', 'reize', 'ankomu']);
// verbs that take a whole sentence as their object (grammar: sentence + dato)
const SAYING = new Set(['denke', 'kena', 'sage', 'kereda', 'hopu', 'veda', 'hore', 'fageta', 'erine', 'mene', 'fuere', 'kapi', 'wunshu', 'sutime', 'erukare', 'vise', 'vori', 'furaga', 'sorugu', 'tara', 'apuna', 'finde', 'rese', 'shibo', 'anto', 'eraube', 'varune', 'nodi', 'mage', 'doromu', 'dosa']);
const GIVING = new Set(['gibu', 'dosa', 'seru', 'sage', 'shenke', 'vise', 'senda', 'buringe', 'rano', 'shibo', 'rese', 'betara', 'erukare', 'supiru', 'singa']);
const MAKING = new Set(['kupa', 'koke', 'maka', 'finde', 'kurige', 'baue', 'kize']);   // buy me a book = for me
const STATEV = new Set(['kena', 'vori', 'nodi', 'mage', 'ribu', 'hasa', 'habe', 'kapi', 'kereda', 'esuta', 'mene', 'kosute', 'muse', 'kan', 'erine', 'fageta', 'difera', 'hore', 'veda']);
const TIME_N = new Set(['dagu', 'mogen', 'midagu', 'aben', 'nota', 'wiku', 'anyo', 'vesuna', 'soma', 'oton', 'vinta', 'tenpo', 'ora', 'minuta', 'sekun', 'momen', 'runa', 'ferie', 'kere', '«weekend»']);
for (const r of [...DAYS, ...MONTHS]) TIME_N.add(r);
const TIME_ADV = new Set(['nun', 'hoite', 'gesuta', 'imogen']);
const DEGREE = new Set(['sere', 'genu', 'fasuto', 'gantsu', 'virukin']);
const isAnimate = r => (byRinga[r.replace(/^ju/, '')] || byRinga[r] || []).some(e => ['People & family', 'Animals', 'Work & money', 'Society, law & belief', 'Gender, sexuality & presentation'].includes(e.s) && posList(e.p)[0] === 'n' && !INANIMATE.has(e.r)) || ['mi', 'tu', 'ono', 'ona', 'onu', 'jumi', 'jutu', 'juonu', 'juono', 'juona', 'eman', 'niman', 'wi'].includes(r);
const INANIMATE = new Set(['noma', 'nesu', 'aruba', 'kariera', 'ofisu', 'mone', 'munte', 'pureisu', 'rohun', 'eruben', 'shopu', 'marukuto', 'bazaru', 'kiosuku', 'banka', 'firuma', 'geshefu', 'nashon', 'fesuta', 'kurone', 'mahuto', 'ragu', 'reguru', 'orudo', 'rehuto', 'shurudu',
  'eido', 'sutorafu', 'voina', 'furido', 'furaihe', 'gurenze', 'vafe', 'suveru', 'bonbu', 'heru', 'magi', 'fugeru', 'federe', 'shuwantsu', 'parutei']);

// Phrases the dictionary cannot give by itself. Value: a candidate for the merged words.
const v = (r, x) => ({ r, p: 'v', ...x }), adv = r => ({ r, p: 'adv' }), nn = (r, x) => ({ r, p: 'n', ...x });
const PHRASES = {
  'look for': v('soka'), 'look at': v('guke'), 'look after': v('shirume'), 'listen to': v('hore'), 'wait for': v('venta'), 'ask for': v('furaga'), 'search for': v('soka'), 'pay for': v('betara'),
  'get up': v('sutan'), 'stand up': v('sutan'), 'sit down': v('sitsu'), 'lie down': v('rige'), 'lay down': v('rige'), 'wake up': v('veka'), 'go out': v('va', { adv: ['ausu'] }), 'come out': v('komen', { adv: ['ausu'] }), 'go outside': v('va', { adv: ['ausu'] }),
  'come in': v('intora'), 'go in': v('intora'), 'come back': v('komen', { adv: ['vide'] }), 'go back': v('va', { adv: ['vide'] }), 'get back': v('komen', { adv: ['vide'] }), 'give back': v('gibu', { adv: ['vide'] }), 'go away': v('va'),
  'go up': v('va', { adv: ['upu'] }), 'come up': v('komen', { adv: ['upu'] }), 'go down': v('nere'), 'come down': v('nere'), 'put on': v('torage'), 'pick up': v('hebun'), 'grow up': v('vakusu'), 'throw away': v('wurufu'),
  'find out': v('apuna'), 'calm down': null, 'run away': v('ran', { adv: ['feren'] }), 'care about': v('sorugu'), 'worry about': v('sorugu'), 'fall asleep': v('doma'), 'go to bed': v('doma'), 'go to sleep': v('doma'),
  'write down': v('shibo'), 'get off': v('nere'), 'get on': v('intora'), 'get in': v('intora'), 'arrive at': v('ankomu', { goal: 1 }), 'arrive in': v('ankomu', { goal: 1 }), 'depend on': null, 'believe in': v('kereda'), 'agree with': v('sutime'), 'shout at': v('shurai'), 'laugh at': v('raha'), 'talk to': v('tara', { goal: 1 }), 'speak to': v('tara', { goal: 1 }), 'talk with': v('tara', { goal: 1 }), 'have fun': v('genise'),
  'go for a walk': v('wanda'), 'have breakfast': null, 'would like': v('vori'), 'have got': v('habe'), 'take care of': v('shirume'), 'take a break': v('ruhe'), 'have sex': v('sekusu obu maka'),
  'take off': has('aburege') ? v('aburege') : v('taku', { adv: ['ausu'] }), 'turn on': null, 'come on': v('komen'), 'shut up': v('sira', { be: 1 }), 'hurry up': has('aire') ? v('aire') : null, 'at last': adv('dane'), 'good at': null, 'once upon a time': adv('un dagu'), 'next door': adv('nahe'), 'right now': adv('nun'), 'at the moment': adv('nun'), 'these days': adv('nun'), 'at once': adv('nun'), 'far away': adv('feren'), 'a lot': adv('sere'), 'very much': adv('sere'), 'so much': adv('sere'), 'as well': adv('anka'), 'all the time': adv('ime'), 'most of the time': adv('ofute'),
  'of course': adv('virukin'), 'for real': adv('virukin'), 'at last': adv('dane'), 'and then': adv('dane'), 'after that': adv('dane'), 'at home': adv('in-hausu'), 'one day': adv('un dagu'), 'by myself': adv('aren'), 'on my own': adv('aren'), 'by yourself': adv('aren'),
  'last night': adv('gesuta nota'), 'this morning': adv('hoite mogen'), 'this evening': adv('hoite aben'), 'this afternoon': adv('hoite midagu'), 'tomorrow morning': adv('imogen mogen'), 'tomorrow night': adv('imogen nota'), 'tomorrow evening': adv('imogen aben'), 'yesterday morning': adv('gesuta mogen'), 'yesterday evening': adv('gesuta aben'),
  'human being': nn('human'), 'human beings': nn('human', { infl: 'pl' }), 'train station': nn('sutashon'), 'bus station': nn('sutashon'), 'bus stop': nn('sutashon'), 'mobile phone': nn('mobiru'), 'cell phone': nn('mobiru'), 'ice cream': nn('aisu'), 'police officer': nn('porisu'), 'best friend': nn('furen', { adjs: ['purima'] }), 'swimming pool': null, 'other people': nn('peso', { det: 'anda', infl: 'pl' }),
};
const LEAD = {};             // first word -> [[rest words, candidate, whole phrase]], longest first
for (const [k, c] of Object.entries(PHRASES)) if (c && String(c.r).split(' ').every(r => has(r.replace(/^in-/, '')))) { const w = k.split(' '); (LEAD[w[0]] = LEAD[w[0]] || []).push([w.slice(1), c]); }
for (const [f, list] of Object.entries(phrases)) for (const { rest, r, p } of list) (LEAD[f] = LEAD[f] || []).push([rest, { r, p }]);
for (const l of Object.values(LEAD)) l.sort((a, b) => b[0].length - a[0].length);
const PARTICLES = new Set(['up', 'off', 'on', 'away', 'back', 'out', 'down']);   // wake him up

// English text -> tokens { w: lower case, o: as written, cap }. Contractions are spelled out.
const CLOCK_W = { one: 1, two: 2, three: 3, four: 4, five: '05', six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty-five': 45, fifty: 50 }; CLOCK_W.five = 5;
function enTokens(s) {
  s = s.replace(/\b(am|is|are|was|were|'m|'s|'re) in love with\b/gi, (m, x) => ({ am: ' love', are: ' love', is: ' loves', was: ' loved', were: ' loved', "'m": ' love', "'s": ' loves', "'re": ' love' })[x.toLowerCase()]);
  s = s.replace(/\byou (all|guys)(?= (?!of)\w)/gi, "y'all").replace(/\b(hurry|calm|cheer) (up|down)\b/gi, (m, x) => /hurry/i.test(x) ? x : m).replace(/\bnot only (.+?),? but (also )?/gi, '$1 and ').replace(/^(\s*)either (?=.+ or )/i, '$1').replace(/\bneither of\b/gi, 'none of').replace(/\bfeel(s|ing)? like (\w+)ing\b/gi, (m, x, y) => 'want' + (x || '') + ' to ' + (/([^aeiou])\1$/.test(y) && !/(ll|ss)$/.test(y) ? y.slice(0, -1) : /[^aeiou][aeiou]?[vcz]$|nc$/.test(y) ? y + 'e' : y));
  s = s.replace(/\b(ten|eleven|twelve|one|two|three|four|five|six|seven|eight|nine)[ -](thirty|fifteen|twenty|forty|fifty|ten|five|forty-five)\b(?! (?:years|people|\w+s\b))/gi, (m, x, y) => /^(ten|five)$/i.test(y) && !/^(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/i.test(x) ? m : CLOCK_W[x.toLowerCase()] + ':' + CLOCK_W[y.toLowerCase()]);
  s = s.replace(/\bthe one(s?) (?=who\b)/gi, (m, x) => x ? 'the people ' : 'the person ').replace(/\bso (\w+) that (?=(?:the|it|he|she|they|we|I|you|my|his|her|our|their|nobody)\b)/gi, (m, x) => /^(much|many|say|think|know|i|you|he|she|we|they)$/i.test(x) ? m : 'very ' + x + ', so ');
  // tea in the morning and coffee in the afternoon: say the verb again
  s = s.replace(/^(\s*(?:I|you|he|she|we|they) (?:(?:always|usually|often|never) )?\w+) (.+? (?:in the (?:morning|afternoon|evening)|at night|yesterday|today)),? and (\w+ (?:in the (?:morning|afternoon|evening)|at night|yesterday|today|tomorrow))(?=\s*$)/i, (m, x, y, z) => cand({ w: z.split(' ')[0].toLowerCase(), o: z.split(' ')[0], ...classify({ w: z.split(' ')[0].toLowerCase(), o: z.split(' ')[0] }) }, 'n') ? `${x} ${y} and ${x.trim()} ${z}` : m);
  { const N = 'one two three four five six seven eight nine ten eleven twelve'.split(' '), h = x => /^\d+$/.test(x) ? +x : N.indexOf(x.toLowerCase()) + 1, H = '(' + N.join('|') + '|1[0-2]|[1-9])', M = { quarter: 15, half: 30, five: 5, ten: 10, twenty: 20, 'twenty-five': 25 };
    s = s.replace(new RegExp('\\b(?:a )?(half|quarter|twenty-five|five|ten|twenty)(?: minutes)? past ' + H + '\\b', 'gi'), (m, x, y) => h(y) + ':' + String(M[x.toLowerCase()]).padStart(2, '0'));
    s = s.replace(new RegExp('\\b(?:a )?(quarter) to ' + H + '\\b', 'gi'), (m, x, y) => ((h(y) + 10) % 12 + 1) + ':45'); }
  s = s.replace(/\b(my|your|his|her|our|their)\s+(\w+)\s+(hurts?)\b(?! (?:my|your|his|her|our|their|me|him|them|us|the|a)\b)/gi, (m, x, y, z) => `${x} ${y} ${z === 'hurts' ? 'is' : /(s|feet|teeth)$/i.test(y) ? 'are' : 'was'} sick`);
  s = s.replace(/\b(writ\w+|wrote) (it|this|that|them) down\b/gi, '$1 $2');
  s = s.replace(/\b((?:air)?planes?|flights?|helicopters?|rockets?)((?: \w+)?(?: \w+)?) (takes?|took|taking|taken) off\b/gi, (m, x, y, z) => `${x}${y} ${{ take: 'leave', takes: 'leaves', took: 'left', taking: 'leaving', taken: 'left' }[z.toLowerCase()]}`);
  s = s.replace(/\bnext to\b/gi, 'near').replace(/^(.*\bthere (?:is|are|was|were)(?:n't| not)? .+) left(\s*)$/i, '$1$2').replace(/^(\s*(?:is|are|was|were)(?:n't)? there .+) left(\s*)$/i, '$1$2');
  s = s.replace(/\bhow far is it (?:from here )?to ([^?,.]+)/gi, 'how far is $1');
  s = s.replace(/\bin order to\b|\bso as to\b/gi, 'to').replace(/\bof (mine|yours|hers|ours|theirs)\b/gi, (m, x) => 'of ' + { mine: 'me', yours: 'you', hers: 'her', ours: 'us', theirs: 'them' }[x.toLowerCase()]);
  s = ' ' + s.replace(/[’‘`]/g, "'").replace(/[“”"«»()\[\]]/g, ' ').replace(/\s[–—-]+\s|—/g, ' , ') + ' ';
  const sub = (re, to) => { s = s.replace(re, to); };
  sub(/\bwon't\b/gi, 'will not'); sub(/\bcan't\b|\bcannot\b/gi, 'can not'); sub(/\bshan't\b/gi, 'shall not'); sub(/\bain't\b/gi, 'is not');
  sub(/\b(let)'s\b/gi, 'lets'); sub(/n't\b/gi, ' not'); sub(/\bI'm\b/gi, 'I am'); sub(/\bI'ma\b/gi, 'I will');
  sub(/'re\b/gi, ' are'); sub(/'ll\b/gi, ' will'); sub(/'ve\b/gi, ' have'); sub(/'d better\b/gi, ' should'); sub(/'d\b/gi, ' would');
  sub(/\b(it|he|she|that|this|what|where|who|there|here|how|when|why|everyone|everybody|nobody|something|everything)'s (been|got|gone|eaten|seen|done|had|come|made|taken|given|forgotten|broken|lost|bought|left)\b/gi, '$1 has $2');
  sub(/\b(it|he|she|that|this|what|where|who|there|here|how|when|why|everyone|everybody|nobody|something|everything)'s\b/gi, '$1 is');
  sub(/s'(?=\s)/g, "s 's"); sub(/'s\b/g, " 's"); sub(/\bgonna\b/gi, 'going to'); sub(/\bwanna\b/gi, 'want to'); sub(/\bgotta\b/gi, 'have to'); sub(/\bkinda\b|\bsort of\b|\bkind of (?=[a-z]+ed\b)/gi, '');
  sub(/\bno one\b/gi, 'nobody'); sub(/\bevery one\b/gi, 'everyone'); sub(/\blet us\b/gi, 'lets'); sub(/\b(\d+)(am|pm|th|st|nd|rd)\b/gi, '$1 $2'); sub(/o'clock/gi, 'oclock');
  const raw = s.match(/'s|[\p{L}]+(?:['-][\p{L}]+)*|\d+(?::\d\d)?|[,;:]/gu) || [];
  const plain = w => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const toks = raw.map(o => ({ o, w: plain(o.toLowerCase()), cap: /^\p{Lu}/u.test(o) && o !== 'I' && !/^I'/.test(o) }));
  if (toks[0]) toks[0].first = true;
  toks.forEach((t, k) => { if (t.o === 'May' && k && ['in', 'of', 'since', 'last', 'next', 'until', 'on'].includes(toks[k - 1].w)) t.month = true; });
  toks.forEach(t => { if (t.w === ';' || t.w === ':') t.w = ','; });
  return toks;
}
// What can one English word be? Adds t.c = candidates [{r, p, base, infl, rank}]
function classify(t) {
  if (t.c) return t;
  t.c = [];
  for (const [base, infl] of lemmas(t.w)) {
    for (const x of enLookup(base)) {
      if (['int', 'interj', 'conj', 'pron', 'prep', 'num', 'gram'].includes(x.p)) continue;
      const verbal = infl === 'past' || infl === 'part' || infl === 'ing' || infl === '3s';
      if (verbal && x.p !== 'v' || infl === 'pl' && x.p !== 'n' && x.p !== 'det' || (infl === 'comp' || infl === 'sup') && x.p !== 'adj') continue;
      t.c.push({ r: x.r, p: x.p, base, infl, near: x.near, rank: x.rank + (infl ? 0.4 : 0) });
    }
  }
  // slowly = slow, used before the verb
  const ly = t.w.match(/^(.{3,})ly$/);
  if (ly && !t.c.length) for (const b of [ly[1], ly[1] + 'e', ly[1] + 'le', ly[1].replace(/i$/, 'y')]) {
    const a = enLookup(b).find(x => x.p === 'adj'); if (a) { t.c.push({ r: a.r, p: 'adv', base: b, infl: '', rank: 0 }); break; }
  }
  if (!t.c.some(x => x.p === 'adj' || x.p === 'v' || x.p === 'adv') && (!t.c.some(x => x.p === 'n') || REL_EN[t.w])) {
    const d = enRelAdj(t.w);
    if (d) t.c.push({ r: d.r, p: 'adj', base: t.w, infl: '', rank: 5, rel: d.noun });
  }
  t.c.sort((a, b) => a.rank - b.rank);
  return t;
}
const cand = (t, p) => t ? classify(t).c.find(x => x.p === p) || null : null;
const verbForm = (t, ...infl) => { if (!t) return null; const c = classify(t).c.filter(x => x.p === 'v' && (!infl.length || infl.includes(x.infl))); return c[0] || null; };
// "it rains" is "rain falls" in Ringa (Regen su fare)
function weather(toks) {
  const k = toks.findIndex(t => /^(rain|snow|hail)(s|ed|ing)?$/.test(t.w)), it = toks.map(t => t.w).lastIndexOf('it', k);
  if (k < 1 || it < 0 || k - it > 6 || toks.slice(it + 1, k).some(t => !isAux(t) && !EN.neg.has(t.w) && !['going', 'about', 'to', 'ever', 'still', 'often', 'always', 'never', 'just', 'start', 'starts', 'started', 'begin', 'began', 'begins', 'stop', 'stopped', 'stops'].includes(t.w))) return toks;
  const [, noun, end] = toks[k].w.match(/^(rain|snow|hail)(s|ed|ing)?$/), out = toks.slice();
  const fall = { undefined: 'fall', s: 'falls', ed: 'fell', ing: 'falling' }[end];
  if (end === 'ing' && /^(start|stop|beg[ia]n)/.test(toks[k - 1].w)) { /* started raining */ }
  if (it > 0 && toks[it - 1].w === 'that') { out[it - 1] = { ...toks[it - 1], w: 'that', o: 'that', link: true }; }
  out[it] = { ...toks[it], w: noun, o: noun, c: null }; out[k] = { w: fall, o: fall, cap: false };
  return weather(out);
}
// Join words that are one unit: "looked for" -> soka (past), "mobile phones" -> ju + mobiru
function mergePhrases(toks) {
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    let done = false;
    for (const [base, infl] of lemmas(toks[i].w)) {
      for (const [rest, c] of LEAD[base] || []) {
        const span = toks.slice(i + 1, i + 1 + rest.length);
        if (span.length < rest.length) continue;
        let last = '';
        const ok = rest.every((w, k) => span[k].w === w || (c.p === 'n' && k === rest.length - 1 && lemmas(span[k].w).some(([b, f]) => b === w && f === 'pl' && (last = 'pl'))));
        if (!ok || (infl && c.p !== 'v') || toks[i].w === 'like') continue;
        // "go in the house", "put it on the table": a preposition with its own noun is not part of the verb
        const after = toks[i + 1 + rest.length], lastW = rest[rest.length - 1];
        if (c.p === 'v' && ['in', 'on', 'up', 'down', 'off', 'out'].includes(lastW) && after && lastW !== 'up' && !/^(out|off)$/.test(lastW) && (startsNP(after) || numberOf(after) !== null || lastW === 'in' && cand(after, 'n')) && !['put'].includes(base) && !(base === 'get')) continue;
        out.push({ o: [toks[i], ...span].map(t => t.o).join(' '), w: [toks[i], ...span].map(t => t.w).join(' '), cap: false, merged: true, c: [{ base: [base, ...rest].join(' '), infl: last || infl, rank: 0, ...c, ...(c.infl ? { infl: c.infl } : {}) }] });
        i += rest.length; done = true; break;
      }
      if (done) break;
    }
    if (!done) out.push(toks[i]);
  }
  return out;
}
const startsNP = t => !!t && (['the', 'a', 'an', 'this', 'that', 'these', 'those', 'some', 'any', 'every', 'each', 'all'].includes(t.w) || !!EN.poss[t.w] || !!EN.pron[t.w]);

function numberOf(t) {
  if (!t) return null;
  if (/^\d+$/.test(t.w)) return +t.w;
  const W = { eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, million: 1000000, dozen: 12 };
  const k = NUM_EN.indexOf(t.w); if (k >= 0) return k;
  if (W[t.w]) return W[t.w];
  const m = t.w.match(/^(\w+)-(\w+)$/);
  if (m && W[m[1]] && NUM_EN.indexOf(m[2]) > 0) return W[m[1]] + NUM_EN.indexOf(m[2]);
  return null;
}
const ORD_EN = { second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
function ringaNumber(n) {
  if (n === 0) return has('nuro') ? 'nuro' : '0';
  if (n < 0 || n > 9999999) return String(n);
  const parts = [], put = (k, unit) => { if (k) parts.push(k > 1 ? (k < 10 ? NUM_R[k] : ringaNumber(k)) + '-' + unit : unit); };
  const mil = Math.floor(n / 1000000); if (mil) put(mil, 'miriyon'); n %= 1000000;
  put(Math.floor(n / 1000), 'kiro'); put(Math.floor(n / 100) % 10, 'sento'); put(Math.floor(n / 10) % 10, 'deka');
  if (n % 10) parts.push(NUM_R[n % 10]);
  return parts.join('-');
}

// ---- the parser. P = { t: tokens, i: position, notes, unknown }
const at = (P, k = 0) => P.t[P.i + k];
const isW = (P, k, ...ws) => { const t = at(P, k); return !!t && ws.includes(t.w); };
const isAux = t => !!t && !t.month && isAux0(t);
const isAux0 = t => !!t && !t.merged && Object.hasOwn(EN.aux, t.w);
const isWordClass = t => !t.merged && (isAux(t) || EN.neg.has(t.w) || t.w === ',' || t.w === "'s" || Object.hasOwn(EN.pron, t.w) || Object.hasOwn(EN.poss, t.w) || Object.hasOwn(EN.possPron, t.w) || Object.hasOwn(EN.dem, t.w) || Object.hasOwn(EN.prep, t.w) || Object.hasOwn(EN.wh, t.w) || Object.hasOwn(EN.sub, t.w) ||
  EN.skip.has(t.w) || ['and', 'or', 'but', 'so', 'than', 'there', 'here', 'please', 'also', 'too', 'only', 'very', 'lets', 'more', 'most', 'less', 'least', 'though', 'although', 'both', 'every', 'each', 'all', 'no', 'much', 'many', 'yet', 'never'].includes(t.w));
const isUnknown = t => !!t && !isWordClass(t) && !classify(t).c.length && numberOf(t) === null && !ORD_EN[t.w];
const notName = (P, t) => t.first && at(P) === t && (!at(P, 1) && !P.q ? false : PARTICLES.has((at(P, 1) || {}).w) || startsNP(at(P, 1)));
const nameSays = (P, t) => { const k = P.t.indexOf(t); return k > 1 && (['is', 'called', 'am'].includes(P.t[k - 1].w) && P.t.slice(0, k).some(x => x.w === 'name') || P.t[k - 1].w === 'called'); };   // my name is Blue
const isNameTok = (P, t) => !!t && t.cap && !t.first && !t.merged && nameSays(P, t) || !!t && t.cap && !notName(P, t) && !P.title && !isWordClass(t) && (!classify(t).c.length ? !(t.first && /(s|ed|ing|ly|er|est)$/.test(t.w) && t.w.length > 5) : false);
function nounish(P, t) {
  if (!t || isWordClass(t)) return false;
  return !!(cand(t, 'n') || cand(t, 'adj') || cand(t, 'det') || numberOf(t) !== null || ORD_EN[t.w] || isUnknown(t) || verbForm(t, 'ing', 'part'));
}
// A finite verb that can follow a subject (not only a noun): sleeps, saw, is, will
const finite = t => !!t && (isAux(t) || !!verbForm(t, '', '3s', 'past'));
const clearVerb = t => !!t && (isAux(t) || !!verbForm(t, '', '3s', 'past') && !cand(t, 'n') && !cand(t, 'adj'));
function degreeOf(P) {                 // "very", "too", "so" before an adjective or adverb
  const t = at(P); if (!t || t.merged) return null;
  const nx = at(P, 1);
  const nextDesc = nx && (cand(nx, 'adj') || cand(nx, 'adv') || ['much', 'many', 'few', 'little'].includes(nx.w) || isUnknown(nx));
  if (!nextDesc) return null;
  if (['very', 'so', 'too', 'really', 'quite', 'pretty', 'extremely', 'rather', 'such', 'super', 'much'].includes(t.w)) { if (t.w === 'too') return 'TOO'; return 'sere'; }
  const c = cand(t, 'adv');
  return c && DEGREE.has(c.r) ? c.r : null;
}
// one adjective with what stands before it: very big, more expensive, bigger, as big as
function parseAdj(P) {
  const save = P.i, a = { deg: [] };
  for (;;) {
    const t = at(P); if (!t) break;
    if (t.w === 'as' && at(P, 1) && cand(at(P, 1), 'adj')) { a.as = true; P.i++; continue; }
    if (t.w === 'how' && cand(at(P, 1), 'adj')) { a.deg.push('hu'); P.i++; continue; }
    if ((t.w === 'more' || t.w === 'most' || t.w === 'less' || t.w === 'least') && at(P, 1) && (cand(at(P, 1), 'adj') || isUnknown(at(P, 1)) || cand(at(P, 1), 'adv'))) {
      if (/^l/.test(t.w) && !has('minda')) break;
      a.deg.push({ more: 'mera', most: 'masima', less: 'minda', least: 'masima minda' }[t.w]); P.i++; continue;
    }
    const d = degreeOf(P); if (d) { if (d === 'TOO') a.too = true; else a.deg.push(d); P.i++; continue; }
    const c = cand(t, 'adj');
    if (c && !isWordClass(t)) {
      if (c.infl === 'comp') a.deg.push('mera'); if (c.infl === 'sup') a.deg.push('masima');
      if (c.near) nearNote(P, t.w, c.r);
      a.r = c.r; P.i++;
      if (a.deg.includes('masima') && a.r === 'purima') a.deg = [];
      if (isW(P, 0, 'enough')) { a.deg.push('genu'); P.i++; }
      return a;
    }
    if (a.too && ['late', 'early', 'far'].includes(t.w) && cand(t, 'adv')) { a.r = cand(t, 'adv').r; P.i++; return a; }
    if ((a.deg.length || a.too) && isUnknown(t) && !t.cap && (!at(P, 1) || [',', 'and', 'but', 'to', 'for', 'in', 'today'].includes(at(P, 1).w))) { P.unknown.add(t.w); a.r = '«' + t.w + '»'; P.i++; return a; }
    if (ORD_EN[t.w] && !t.merged) { a.r = NUM_R[ORD_EN[t.w]] + 'esu'; P.i++; return a; }
    break;
  }
  P.i = save; return null;
}
const nearNote = (P, w, r) => P.notes.add(`Ringa has no word for “${w}” yet, so the closest one is used: ${r} (${gloss1(r)}).`);
function gloss1(r) {                   // the first English sense of a Ringa word
  if (FUNC[r]) return FUNC[r].g;
  const e = byRinga[r]; if (!e) return null;
  return e[0].p === 'num' ? NUM_WORD(+e[0].m) : senses(e[0].m)[0] || e[0].m;
}

// One noun phrase, or null. o.subj: a verb must still follow; o.stopAnimate: "gave my sister flowers" is two phrases
function parseNP(P, o = {}) {
  const save = P.i, n = { adjs: [] };
  let t = at(P);
  if (!t || t.w === ',') return null;
  if (isW(P, 0, 'only', 'just') && at(P, 1) && !cand(at(P, 1), 'v')) { n.only = true; P.i++; }
  if (isW(P, 0, 'both') && !isW(P, 1, 'of')) P.i++;
  { const k = t.merged ? 0 : isW(P, 1, 'of') ? 1 : 0, nm = numberOf(t), q = { both: 'du', all: 'aro', many: 'manige', none: 'niman', one: 'un', some: 'manige', few: 'venigu', most: 'manige' }[t.w] || (nm !== null ? ringaNumber(nm) : null);
    if (k && q && at(P, 2) && ['us', 'them', 'you', 'it'].includes(at(P, 2).w)) { const p = EN.pron[at(P, 2).w]; P.i += 3; return { raw: q, adjs: [], poss: { pron: p, adjs: [] }, many: true }; } }
  const done = () => finishNP(P, n, o);
  if (isW(P, 1, "'s") && TIME_ADV.has((cand(t, 'adv') || {}).r)) { const own = cand(t, 'adv').r; P.i += 2; const x = parseNP(P, o); if (x) { x.poss = { raw: own, adjs: [] }; return x; } P.i = save; }
  for (;;) {
    t = at(P); if (!t) break;
    const nx = at(P, 1), w = t.merged ? '\0' : t.w;
    if (EN.skip.has(w) && w !== 'even' && w !== 'else') { if (w === 'the') n.the = true; if (w === 'a' || w === 'an') n.sing = true; P.i++; continue; }
    if (w === 'no' && nounish(P, nx)) { n.no = true; P.i++; continue; }
    if (w === 'each' && isW(P, 1, 'other')) { P.i += 2; n.raw = 'un anda'; return n; }
    if (Object.hasOwn(EN.poss, w) && w !== 'whose' && !(w === 'her' && (!nounish(P, nx) || o.gives && nounish(P, nx) && !cand(nx, 'n') && false))) { n.poss = { pron: EN.poss[w] }; P.i++; if (isW(P, 0, 'own')) { n.poss = { pron: 'sebi' }; P.i++; } continue; }
    if (w === 'whose') { n.poss = { pron: 'wi' }; P.i++; continue; }
    if (Object.hasOwn(EN.possPron, w)) { P.i++; n.noun = 'dingu'; n.poss = { pron: EN.possPron[w] }; return n; }
    if (Object.hasOwn(EN.dem, w) && !t.link) {
      if (nounish(P, nx) && !(finite(nx) && !cand(nx, 'n') && !cand(nx, 'adj')) && !(o.subj && clearVerb(nx))) { n.dem = EN.dem[w]; if (w === 'these' || w === 'those') n.pl = true; P.i++; if (isW(P, 0, 'one', 'ones') && !nounish(P, at(P, 1))) { P.i++; n.pron = n.dem; n.dem = null; return done(); } continue; }
      if (n.adjs.length || n.poss) break;
      n.pron = EN.dem[w]; if ((w === 'these' || w === 'those')) n.pl = true; P.i++; return done();
    }
    if (Object.hasOwn(EN.pron, w) && !n.adjs.length && !n.poss) {
      const r = EN.pron[w]; P.i++;
      if (r.includes(' ')) n.raw = r; else n.pron = r;
      if (w === 'they' || w === 'them') P.notes.add('they → juonu (several people). For one person, use onu.');
      // something good, someone new
      if (/^(some|any|no|every)/.test(w)) { const a = parseAdj(P); if (a) n.adjs.push(a); if (isW(P, 0, 'else')) { P.i++; n.adjs.push({ r: 'anda', deg: [] }); } }
      return done();
    }
    if (w === 'how' && nx && ['many', 'much'].includes(nx.w)) { n.det = 'hu manige'; n.wh = true; P.i += 2; if (!nounish(P, at(P)) || isAux(at(P))) { n.raw = 'hu manige'; return n; } continue; }
    if ((w === 'what' || w === 'which') && o.wh && nounish(P, nx) && !isAux(nx)) { n.det = 'wato'; n.wh = true; P.i++; continue; }
    if (w === 'all' || w === 'every' || w === 'each') { n.det = 'aro'; if (w !== 'all') n.each = true; P.i++; if (isW(P, 0, 'of')) P.i++; continue; }
    if (w === 'as' && nx && ['many', 'much', 'few', 'little'].includes(nx.w)) { n.det = 'samu ' + (/^m/.test(nx.w) ? 'manige' : 'venigu'); n.asMany = true; P.i += 2; if (!nounish(P, at(P))) { n.raw = n.det; n.det = null; n.adjs = []; return done(); } continue; }
    if (w === 'most' && nx && (nounish(P, nx) && !cand(nx, 'adj') || nx.w === 'of')) { n.det = 'manige'; P.notes.add('“most” before a noun has no Ringa word yet; manige (many) is used.'); P.i++; if (isW(P, 0, 'of')) P.i++; continue; }
    if (w === 'many' || w === 'much' || w === 'several') { n.det = 'manige'; P.i++; if (isW(P, 0, 'of')) P.i++; if (!nounish(P, at(P))) { n.raw = 'manige'; return done(); } continue; }
    const dg = (d => d === 'TOO' ? 'mera' : d)(degreeOf(P));
    if (dg && w === 'too' && nx && ['many', 'much'].includes(nx.w)) { n.det = 'mera'; n.too = true; P.i += 2; if (!nounish(P, at(P))) { n.raw = 'mera'; return done(); } continue; }
    if (dg && nx && ['many', 'much', 'few', 'little'].includes(nx.w)) { n.det = dg + ' ' + (/^m/.test(nx.w) ? 'manige' : 'venigu'); P.i += 2; continue; }
    if (['lots', 'plenty', 'loads'].includes(w) && isW(P, 1, 'of')) { n.det = 'manige'; P.i += 2; continue; }
    if (w === 'few' || w === 'little' && nx && cand(nx, 'n') && !isWordClass(nx) && MASS.has(cand(nx, 'n').base)) { n.det = 'venigu'; P.i++; if (isW(P, 0, 'of')) P.i++; continue; }
    if (w === 'little' && nx && cand(nx, 'n') && !isWordClass(nx)) { n.adjs.push({ r: 'piti', deg: [] }); P.i++; continue; }
    const det = cand(t, 'det');
    if (det && (nounish(P, nx) || isW(P, 1, 'of') || t.merged || det.infl === 'pl')) { n.det = det.r; P.i++; if (isW(P, 0, 'of')) P.i++; if (det.infl === 'pl' && !nounish(P, at(P))) { n.noun = 'peso'; n.pl = true; return done(); } continue; }
    if (det && w === 'another') { n.det = det.r; P.i++; if (isW(P, 0, 'one')) P.i++; if (!nounish(P, at(P))) { n.raw = det.r; return done(); } continue; }
    if ((w === 'more' || w === 'less') && nounish(P, nx) && !cand(nx, 'adj')) { n.det = w === 'more' ? 'mera' : has('minda') ? 'minda' : 'mera venigu'; n.cmp = true; P.i++; continue; }
    if (w === 'enough' && !n.det && !n.num && nounish(P, nx)) { n.det = 'genu'; P.i++; continue; }
    if (w === 'half' && has('harufu')) { n.num = 'harufu'; P.i++; if (isW(P, 0, 'of')) P.i++; continue; }
    if (/^\d+:\d\d$/.test(w)) { const [h, m] = w.split(':').map(Number); P.i++; if (isW(P, 0, 'oclock', 'am', 'pm')) P.i++; n.noun = 'ora'; n.after = ringaNumber(h) + (m ? ' e ' + (m === 30 && has('harufu') ? 'harufu' : ringaNumber(m) + ' minuta') : ''); n.clock = true; return n; }
    const num = t.merged ? null : numberOf(t);
    if (num !== null && !(w === 'one' && (n.adjs.length || n.det || n.dem))) {
      let v0 = num; P.i++;
      // three hundred and forty two
      { const big = ['hundred', 'thousand', 'million']; let total = 0, cur = v0;
        for (;;) {
          const x = at(P), y = isW(P, 0, 'and') ? at(P, 1) : x, k = numberOf(y); if (!x || !y || k === null || y.merged) break;
          if (big.includes(y.w) && y === x) { if (k === 100) cur *= 100; else { total += cur * k; cur = 0; } P.i++; continue; }
          if (/^\d/.test(y.w) || k >= 100 || cur % 100 && !(cur % 10 === 0 && cur % 100 >= 20 && k < 10) || !cur && !total || cur < 20 && cur > 0) break;
          if (y !== x && !(cur >= 100 || total && !cur)) break;
          cur += k; P.i += y === x ? 1 : 2;
        }
        v0 = total + cur; }
      n.num = ringaNumber(v0); n.numV = v0; if (v0 !== 1) n.many = true;
      if (isW(P, 0, 'of')) { P.i++; if (at(P)) continue; }
      if (isW(P, 0, 'oclock', 'am', 'pm')) { P.i++; n.noun = 'ora'; n.after = n.num; n.num = null; if (isW(P, 0, 'in') && isW(P, 1, 'the')) P.i += 2, P.i++; return n; }
      if (!nounish(P, at(P)) && !(isW(P, 0, 'more'))) { n.raw = n.num; n.num = null; return done(); }
      continue;
    }
    if (w === 'what' && !n.adjs.length && startsClause({ ...P, i: P.i + 1 })) { P.i++; const c = parseClause(P, { rel: true }); if (c) { n.noun = 'dingu'; n.rel = c; return done(); } }
    if (n.adjs.length && w === ',' && nx && cand(nx, 'adj')) { P.i++; continue; }
    if (n.adjs.length && w === 'and' && nx && cand(nx, 'adj') && nounish(P, at(P, 2))) { P.i++; continue; }
    if (w === 'one' || w === 'ones') { if (!n.adjs.length && !n.dem && !n.det) break; n.noun = 'dingu'; n.pl = w === 'ones'; P.i++; return done(); }
    // adjective, or a verb form used as one: the sleeping cat, a broken window
    if (t.cap && !t.first && nameSays(P, t)) { n.noun = t.o; n.name = true; P.i++; return done(); }
    const noun = isWordClass(t) ? null : cand(t, 'n');
    const adjC = cand(t, 'adj') || ORD_EN[w] || degreeOf(P) || ['more', 'most', 'less', 'least', 'as'].includes(w) || (['how'].includes(w) && o.wh);
    if (adjC) {
      const s2 = P.i, a = parseAdj(P);
      if (a) {
        const follows = nounish(P, at(P)) && !(o.subj && clearVerb(at(P)));
        if (follows || !noun || n.adjs.length && !noun) { n.adjs.push(a); if (!follows && !isW(P, 0, 'one', 'ones', ',', 'and')) return done(); if (!follows && isW(P, 0, 'and', ',') && !(cand(at(P, 1), 'adj') && nounish(P, at(P, 2)))) return done(); continue; }
        P.i = s2;
      }
    }
    const part = !t.merged && !noun && !cand(t, 'adj') ? verbForm(t, 'ing') || (n.the || n.det || n.sing || save < P.i ? verbForm(t, 'part', 'past') : null) : null;
    if (part && save < P.i && nx && cand(nx, 'n') && !isWordClass(nx)) { n.rel = { verbs: [part.r], tense: part.infl === 'ing' ? '' : 'zo', adv: [], pps: [], goals: [], times: [] }; P.i++; continue; }
    const asNoun = !noun && !t.merged && !isWordClass(t) && (n.poss || n.sing || n.the || n.det || n.dem && !nx || o.objPos && !(nx && (startsNP(nx) || Object.hasOwn(EN.pron, nx.w)))) ? verbForm(t, '') : null;    // it's your turn
    if (asNoun && !(nx && nounish(P, nx) && !isWordClass(nx))) { n.noun = asNoun.r; P.i++; return done(); }
    if (isNameTok(P, t)) {
      const nm = []; while (isNameTok(P, at(P))) { nm.push(at(P).o); P.i++; }
      n.noun = nm.join(' '); n.name = true; return done();
    }
    if (noun) { takeNoun(P, n, t, noun, o); return done(); }
    if (isUnknown(t)) {
      P.unknown.add(t.w); P.i++; n.noun = '«' + t.o + '»'; n.unk = true;
      if (at(P) && cand(at(P), 'n') && !isWordClass(at(P)) && !finite(at(P))) { n.adjs.push({ r: n.noun, deg: [] }); n.noun = null; n.unk = false; continue; }
      return done();
    }
    break;
  }
  if (n.adjs.length || n.det || n.num) return done();
  P.i = save; return null;
}
function takeNoun(P, n, t, c, o) {
  if (c.base === 'time' && has('kere') && (n.num || n.det === 'aro' || n.det === 'manige' || n.det === 'hu manige' || c.infl === 'pl')) c = { ...c, r: 'kere', infl: '' };
  if (c.near) nearNote(P, t.w, c.r);
  if (t.o === 'Ringa') { n.noun = 'Ringa'; n.name = true; P.i++; return; }
  n.noun = c.r; n.base = c.base; n.pl = n.pl || c.infl === 'pl'; P.i++;
  if (c.adjs) c.adjs.forEach(r => n.adjs.push({ r, deg: [] })); if (c.det) n.det = c.det;
  // noun + noun: a fish soup = sopa fisuji (grammar §6.2)
  while (at(P) && !isWordClass(at(P)) && !n.pl) {
    const t2 = at(P), c2 = cand(t2, 'n');
    if (!c2 || (o.stopAnimate && isAnimate(n.noun)) || TIME_N.has(c2.r) && c2.r !== n.noun && !TIME_N.has(n.noun)) break;
    if (o.subj && finite(t2) && !finite(at(P, 1)) ) break;
    if (!o.subj && finite(t2) && (verbForm(t2, '3s') || cand(t2, 'adv')) ) break;
    if (c2.near) nearNote(P, t2.w, c2.r);
    n.adjs.push({ r: n.noun + 'ji', deg: [] }); n.noun = c2.r; n.base = c2.base; n.pl = c2.infl === 'pl'; P.i++;
  }
  const k = at(P);                                   // room 3, page twelve
  if (k && !k.merged && numberOf(k) !== null && !n.num && !nounish(P, at(P, 1))) { n.after = ringaNumber(numberOf(k)); P.i++; }
}
// what can follow the noun: 's, of ..., who/that ..., and ...
function finishNP(P, n, o) {
  if (isW(P, 0, "'s")) {
    P.i++; const r = parseNP(P, { ...o, noPossOf: true });
    if (r) { let q = r; q.poss = n; return q; }
    return { noun: 'dingu', poss: n, adjs: [] };
  }
  if (isW(P, 0, 'of') && !o.noPossOf) {
    const s = P.i; P.i++; const r = parseNP(P, { ...o, noConj: true });
    if (r) { if (r.pron && r.pron.length && n.raw) n.of = r; else n.poss = r; } else P.i = s;
  }
  if (isW(P, 0, 'to') && ['kave', 'anto', 'doa', 'birete'].includes(n.noun) && !n.poss && !verbForm(at(P, 1), '') && !o.noPossOf) {
    const s = P.i; P.i++; const r = parseNP(P, { ...o, noConj: true }); if (r) n.poss = r; else P.i = s;
  }
  // "the cat in the garden is black": a place inside the subject is a small clause (grammar §13)
  if ((o.subj || o.tail) && !n.pron && !n.rel && at(P) && !at(P).merged && ['in', 'on', 'under', 'behind', 'near', 'by', 'at', 'with', 'from'].includes(at(P).w)) {
    const s = P.i, p = at(P).w; P.i++;
    const r = parseNP(P, { ...o, noConj: true });
    if (r && (finite(at(P)) || o.tail && !at(P))) {
      if (p === 'with') n.rel = { verbs: ['habe'], obj: r, tense: '', adv: [], pps: [], goals: [], times: [] };
      else if (p === 'from') n.rel = { verbs: ['komen'], pps: [{ p: 'fon', np: r }], tense: '', adv: [], goals: [], times: [] };
      else n.rel = { verbs: ['esuta'], pps: [{ p: p === 'by' ? 'nahe' : EN.prep[p], np: r }], tense: '', adv: [], goals: [], times: [] };
    } else P.i = s;
  }
  if (o.subj && !o.noRel && !n.pron && !n.rel && n.noun && at(P) && !at(P).merged && verbForm(at(P), 'ing') && !cand(at(P), 'n')) {
    const s = P.i, c = newClause(), m = verbForm(at(P), 'ing'); c.gap = 'subj';
    const stop = P.t.findIndex((x, i) => i > P.i && isAux(x));
    if (stop > 0) { const Q = { ...P, t: P.t.slice(0, stop) }; mainVerb(Q, c, m, 'prog'); if (Q.i === stop) { P.i = stop; n.rel = finishClause(c); } else P.i = s; } else P.i = s;
  }
  // relative clause: the cat that I saw, the woman who sings, the book I read
  if (!o.noRel && !n.rel && !n.isPoss) {
    const t = at(P), s = P.i, nx = at(P, 1);
    const relW = t && !t.merged && ['who', 'that', 'which', 'whom', 'where'].includes(t.w) && !(t.w === 'where' && n.pron) && !(n.pron && t.w === 'that');
    const zero = t && !t.merged && !n.pron && !n.poss0 && ['i', 'you', 'he', 'she', 'we', 'they'].includes(t.w) && nx && (finite(nx) || cand(nx, 'adv') || nx.w === 'never') && !o.inSub;
    if (t && !t.merged && t.w === 'whose' && !n.pron) {           // the person whose cat died: kato de onu su zomori dato peso
      const c = parseClause(P, { rel: false, embedded: true });
      if (c && c.subj && c.subj.poss) { c.subj.poss = { pron: 'onu', adjs: [] }; n.rel = c; } else P.i = s;
    } else if (relW || zero) {
      if (relW) P.i++;
      const c = parseClause(P, { rel: true, noComp: !!o.subj });
      if (c && (c.verbs.length || c.pred)) { n.rel = c; n.zeroRel = !relW; } else P.i = s;
    }
  }
  if (!o.noConj) parseConj(P, n, o);
  return n;
}
function parseConj(P, n, o) {
  const s = P.i;
  const list = [n]; let op = null;
  for (;;) {
    const t = at(P); if (!t) break;
    const s1 = P.i;
    if (t.w === ',' && !op && !(o.noComma && list.length === 1)) { P.i++; if (isW(P, 0, 'and', 'or')) { op = at(P).w; P.i++; } }
    else if ((t.w === 'and' || t.w === 'or') && !op) { op = t.w; P.i++; }
    else break;
    const a0 = P.i, saw = verbForm(at(P), 'past') && startsNP(at(P, 1)), bad = !at(P) || saw || (!op && (Object.hasOwn(EN.pron, at(P).w) || Object.hasOwn(EN.sub, at(P).w))) || ['i', 'he', 'she', 'we', 'they'].includes(at(P).w) && !o.subj || (cand(at(P), 'adj') || verbForm(at(P), '', 'past', '3s') && !cand(at(P), 'n')) && !nounish(P, at(P, 1)) && !cand(at(P), 'n');
    const r = bad ? null : parseNP(P, { ...o, noConj: true, noRel: o.noRel || !op });
    // the new phrase starts its own clause: "I eat bread and the cat sleeps"
    if (!r || (r.adjs.length && !r.noun && !r.raw && !r.pron) || (!o.subj && P.i > a0 && finite(at(P)) && !cand(at(P), 'n'))) { P.i = s1; break; }
    list.push(r);
    if (op) break;
  }
  if (list.length > 1 && op) n.conj = { op: op === 'and' ? 'e' : 'o', list: list.slice(1) };
  else P.i = s;
}

const newClause = () => ({ mood: 'stmt', subj: null, obj: null, goals: [], pps: [], times: [], adv: [], verbs: [], ser: [], tense: '', neg: false, pred: null, wh: null });
// adverbs and time words that can stand almost anywhere
function takeAdverb(P, c) {
  const t = at(P); if (!t) return false;
  const w = t.merged ? '\0' : t.w;
  if (w === 'enough' && nounish(P, at(P, 1))) return false;
  if (w === 'please') { c.please = true; P.i++; return true; }
  if (w === 'never') { c.adv.push('nimere'); P.i++; return true; }
  if (w === 'also' || w === 'too' && !degreeOf(P) || w === 'either') { c.also = true; P.i++; return true; }
  if (w === 'here' || w === 'there') { if (cand(t, 'adv')) c.adv.push(cand(t, 'adv').r); else c.here = w === 'here' ? 'dito' : 'dato'; P.i++; return true; }
  if (w === 'outside' && !startsNP(at(P, 1))) { c.adv.push('ausu'); P.i++; return true; }
  if (w === 'inside' && !startsNP(at(P, 1)) && !isW(P, 1, 'of')) { const k = cand(t, 'adv'); if (!k) P.unknown.add(w); c.adv.push(k ? k.r : '«' + w + '»'); P.i++; return true; }   // no word for it without a noun
  if (w === 'only' && !startsNP(at(P, 1)) || w === 'alone') { if (w === 'only' && !c.verbs.length) c.onlyV = true; else c.adv.push('aren'); P.i++; return true; }
  if (w === 'yet') { c.adv.push('noku'); P.i++; return true; }
  if (w === 'ever' || w === 'just' || w === 'even') { if (w === 'just' && verbForm(at(P, 1), 'past', 'part')) c.adv.push('gerade'); P.i++; return true; }
  if (w === 'tonight') { c.times.push({ raw: 'hoite nota' }); P.i++; return true; }
  if (w === 'anymore' || w === 'really' && !cand(at(P, 1), 'adj')) { if (w === 'really') c.adv.push('virukin'); P.i++; return true; }
  if (['once', 'twice'].includes(w) && !has('kere')) { P.unknown.add(w); c.adv.push('«' + w + '»'); P.i++; return true; }
  if (['once', 'twice'].includes(w)) { c.times.push({ raw: (w === 'once' ? 'un' : 'du') + ' kere' }); P.i++; return true; }
  if (['much', 'many', 'few', 'little', 'more', 'less'].includes((at(P, 1) || {}).w) && nounish(P, at(P, 2)) && degreeOf(P)) return false;
  if (['more', 'less'].includes(w) && at(P, 1) && /ly$/.test(at(P, 1).w) && cand(at(P, 1), 'adv') && (w === 'more' || has('minda')) && c.verbs.length) { c.adv.push((w === 'more' ? 'mera ' : 'minda ') + cand(at(P, 1), 'adv').r); P.i += 2; return true; }
  const d = (x => x === 'TOO' ? 'sere' : x)(degreeOf(P)), k = d ? 1 : 0, a = cand(at(P, k), 'adv');
  // "home": to the house or in the house
  if (w === 'home' && !['the', 'a', 'an', 'this', 'that', 'every', 'each'].includes((at(P, -1) || {}).w) && !Object.hasOwn(EN.poss, (at(P, -1) || {}).w || '')) { c.home = true; P.i++; return true; }
  if (a && !isWordClass(at(P, k)) && !(w === 'back' || w === 'right' && nounish(P, at(P, 1)))) {
    P.i += k + 1;
    if (a.near) nearNote(P, t.w, a.r);
    if (a.r === 'anka') c.also = true;
    else if (TIME_ADV.has(a.r.split(' ')[0]) || /dagu/.test(a.r)) c.times.push({ raw: a.r });
    else if (a.r.startsWith('in-')) c.pps.unshift({ p: 'in', np: { noun: a.r.slice(3), adjs: [] } });
    else c.adv.push((d ? d + ' ' : '') + a.r);
    return true;
  }
  if (['quick', 'fast', 'slow', 'hard', 'loud', 'early', 'well', 'straight', 'long'].includes(at(P, k) && at(P, k).w) && cand(at(P, k), 'adj') && c.verbs.length) { c.adv.push((d ? d + ' ' : '') + cand(at(P, k), 'adj').r); P.i += k + 1; return true; }
  return false;
}
// a time phrase without a preposition: every day, last week, two days ago
function takeTime(P, c) {
  const s = P.i, t = at(P); if (!t || t.merged) return false;
  const rel = ['last', 'next'].includes(t.w) ? t.w : null;
  if (!rel && !['every', 'all', 'this', 'one', 'each', 'the', 'that'].includes(t.w) && numberOf(t) === null && !(t.w === 'a' || t.w === 'an' || t.w === 'many')) return false;
  if (rel) P.i++;
  const n = parseNP(P, { noRel: true, noConj: true });
  if (n && n.noun && TIME_N.has(n.noun) && !n.adjs.length && !isW(P, 0, 'old')) {
    if (n.sing && !n.num && c.times.some(x => /kere$/.test(x.raw || '') || x.noun === 'kere')) { n.det = 'aro'; c.times.unshift(n); return true; }   // once a week
    if (isW(P, 0, 'ago')) { P.i++; if (!n.num) n.num = 'un'; c.pps.unshift({ p: 'bifo', np: n, time: true }); return true; }
    if (rel) { n.num = 'un'; c.pps.unshift({ p: rel === 'last' ? 'bifo' : 'posu', np: n, time: true }); return true; }
    if (n.num || n.each || n.det === 'aro' || n.dem || n.det) {
      if (!(finite(at(P)) && c.verbs.length === 0 && !c.subj)) { c.times.push(n); return true; }
    }
  }
  P.i = s; return false;
}
function takePP(P, c, o = {}) {
  const t = at(P); if (!t || t.merged || !Object.hasOwn(EN.prep, t.w)) return false;
  const s = P.i, p0 = t.w; let p = EN.prep[p0];
  if (p0 === 'like' && c.verbs.length === 0 && !o.pred) return false;
  if (p0 === 'to' && verbForm(at(P, 1), '') && !cand(at(P, 1), 'n')) return false;
  P.i++;
  if (p0 === 'out' || p0 === 'inside' && isW(P, 0, 'of')) P.i++;
  if (['in', 'for', 'at', 'on', 'with', 'about', 'to', 'from', 'by'].includes(p0) && !at(P)) { P.i = s; return false; }
  // before/after/without + verb: posu eda = after eating
  const ing = verbForm(at(P), 'ing');
  if (ing && !cand(at(P), 'n') && !cand(at(P), 'adj')) { const g = parseGerund(P); if (p === 'de') { p = 'omu'; if (!has('omu')) P.notes.add('“about” has no Ringa word yet, so the topic particle tema is used.'); } c.pps.push({ p, np: g }); return true; }
  if (at(P) && !at(P).merged && !isW(P, 1, "'s") && ['until', 'till', 'since', 'before', 'after', 'by', 'for', 'from'].includes(p0) && TIME_ADV.has((cand(at(P), 'adv') || {}).r)) { const r = cand(at(P), 'adv').r; P.i++; pushPP(c, p, { raw: r, adjs: [] }, P); return true; }
  if (isW(P, 0, 'here', 'there')) { const r = isW(P, 0, 'here') ? 'dito' : 'dato'; P.i++; pushPP(c, p, { pron: r, adjs: [] }, P); return true; }
  const np = parseNP(P, { wh: o.wh, inSub: true, noComma: !!o.noClause });
  if (!np) { P.i = s; return false; }
  if ((p0 === 'before' || p0 === 'after' || p0 === 'until' || p0 === 'since' || p0 === 'till') && finite(at(P)) && !o.noClause) { P.i = s; return false; }
  if (p0 === 'at' && np.raw && np.raw !== 'manige') { np.noun = 'ora'; np.after = np.raw; np.raw = null; }
  if (p0 === 'in' && np.num && TIME_N.has(np.noun)) p = 'posu';
  if (p0 === 'on' && ['sutoran', 'kusuto', 'eiran', 'sutorase', 'ruta', 'farumu', 'fuba'].includes(np.noun)) p = 'in';
  if (p0 === 'on' && np.noun && (TIME_N.has(np.noun) || np.name)) p = 'in';
  if (p0 === 'for' && TIME_N.has(np.noun) && (np.num || np.sing) && !np.poss && !(!at(P) && !c.verbs.length && !c.isBe)) { if (!np.num) np.num = 'un'; c.times.push(np); return true; }
  if (p0 === 'by' && ['fene', 'doa', 'mare', 'riva', 'rako', 'tabu', 'fuya', 'haru'].includes(np.noun) && !c.passive && !c.verbs.some(x => MOTION.has(x))) p = 'nahe';
  if (p0 === 'by' && c.passive && (np.pron || isAnimate(np.noun || '') || np.name)) { c.agent = np; return true; }
  if (p === 'omu' && !has('omu')) P.notes.add('“about” has no Ringa word yet, so the topic particle tema is used.');
  pushPP(c, p, np, P);
  return true;
}
function pushPP(c, p, np, P) {
  if (p === 'samu') { if (np.noun && !np.adjs.length && !np.poss && !np.unk && !np.name && !np.rel && c.verbs.length) { c.adv.push(np.noun + 'ji'); return; } }
  if (p === 'na') { if (np.pron || !c.pred) c.goals.push(np); else c.pps.push({ p: 'na', np }); }
  else if (p === 'de') { if (c.obj && !c.obj.poss) c.obj.poss = np; else c.pps.push({ p: 'omu', np }); }
  else c.pps.push({ p, np });
}
// "learning Ringa", "to learn Ringa" as a thing: apuna de Ringa (grammar §3.2)
function parseGerund(P) {
  const x = verbForm(at(P)); P.i++;
  const n = { noun: x.r, adjs: [], isVerb: true };
  if (x.near) nearNote(P, x.base, x.r);
  const s = P.i, np = at(P) && !isAux(at(P)) ? parseNP(P, { noRel: true }) : null;
  if (np && (np.noun || np.pron || np.raw)) n.poss = np; else P.i = s;
  if (at(P) && !at(P).merged && ['in', 'at', 'with', 'on'].includes(at(P).w)) { const c = newClause(); if (takePP(P, c) && c.pps[0]) n.pp = c.pps[0]; }
  return n;
}
const startsClause = P => {            // does a subject + verb start here?
  const t = at(P); if (!t) return false;
  if (['i', 'he', 'she', 'we', 'they', 'lets'].includes(t.w)) return true;
  if (t.link) return startsClause({ ...P, i: P.i + 1 });
  if (t.w === 'there' && isAux(at(P, 1))) return true;
  const Q = { ...P, notes: new Set(), unknown: new Set() };
  while (at(Q) && at(Q).w !== ',' && (cand(at(Q), 'adv') && !startsNP(at(Q)) && !cand(at(Q), 'n'))) Q.i++;
  const n = parseNP(Q, { subj: true });
  if (!n) return false;
  while (at(Q) && (cand(at(Q), 'adv') && !finite(at(Q)) || ['never', 'also', 'just'].includes(at(Q).w))) Q.i++;
  return finite(at(Q)) && (n.pron || n.raw || n.noun);
};

// Auxiliaries and the verb. st: what the auxiliaries so far ask for ('be', 'have', 'do', 'modal' or null)
function parseVerbGroup(P, c, st) {
  const tense = x => { if (!c.tense) c.tense = x; };
  for (;;) {
    const t = at(P); if (!t) break;
    const w = t.merged ? '\0' : t.w, nx = at(P, 1);
    if (EN.neg.has(w)) { if (c.verbs.length === 1 && c.verbs[0] === 'muse' && !c.haveTo) c.neg2 = true; else c.neg = true; P.i++; continue; }
    if (st === 'be' && (w === 'all' || w === 'both') && c.subj && c.subj.pron) { c.subj = { raw: w === 'all' ? 'aro' : 'du', adjs: [], poss: c.subj, many: true }; P.i++; continue; }
    if (st === 'be' && c.been && w === 'to' && !verbForm(nx, '')) { c.verbs.push('va'); c.base = 'go'; return parseRest(P, c, 'va'); }   // have you been to Japan
    if (st === 'be') {
      if (w === 'going' && isW(P, 1, 'to') && at(P, 2) && (verbForm(at(P, 2), '') || at(P, 2).w === 'be' || at(P, 2).w === 'have')) { c.tense = c.tense === 'zo' ? 'zo' : 'zi'; if (c.tense === 'zo') c.verbs.push('vori'); P.i += 2; st = 'modal'; continue; }
      if (w === 'about' && isW(P, 1, 'to')) { c.tense = 'zi'; c.adv.push('barudu'); P.i += 2; st = 'modal'; continue; }
      if ((w === 'able' || w === 'allowed') && isW(P, 1, 'to')) { c.verbs.push('kan'); P.i += 2; st = 'modal'; continue; }
      if (w === 'supposed' && isW(P, 1, 'to')) { c.verbs.push('muse'); P.i += 2; st = 'modal'; continue; }
      if (w === 'been' || w === 'being') { if (w === 'been') c.been = true; P.i++; continue; }
      if (takeAdverbMid(P, c)) continue;
      const ing = verbForm(t, 'ing');
      if (ing && !cand(t, 'adj') && !(cand(t, 'n') && !cand(t, 'n').base)) return mainVerb(P, c, ing, 'prog');
      const sv = !t.merged && !cand(t, 'adj') && STATIVE[w];
      if (sv && has(sv[0]) && !(w === 'over' && at(P, 1))) { P.i++; if (sv[1] !== 'keep') c.tense = c.tense === 'zi' ? 'zi' : sv[1] || c.tense; c.verbs.push(sv[0]); return parseRest(P, c, sv[0]); }
      if (isUnknown(t) && /ing$/.test(t.w) && !unkAdj(t.w) && !t.cap && !(nx && nounish(P, nx) && !isWordClass(nx))) { P.unknown.add(t.w); P.i++; c.verbs.push('«' + stemOf(t.w) + '»'); return parseRest(P, c, '?'); }
      const pp = verbForm(t, 'part', 'past');
      if (pp && !cand(t, 'adj')) { c.passive = true; return mainVerb(P, c, pp, 'pass'); }
      return parsePredicate(P, c);
    }
    if ((w === 'all' || w === 'both') && c.subj && !c.subj.det && !c.obj && (c.subj.pron || c.subj.noun) && !(nx && startsNP(nx))) { c.subj = c.subj.pron ? { raw: w === 'all' ? 'aro' : 'du', adjs: [], poss: c.subj, many: true } : { ...c.subj, det: w === 'all' ? 'aro' : c.subj.det, num: w === 'both' ? 'du' : c.subj.num }; P.i++; continue; }
    if (st !== 'be' && takeAdverbMid(P, c)) continue;
    if (isAux(t)) {
      const a = EN.aux[w];
      if (a === 'be') { if (w === 'was' || w === 'were' || w === 'been' && !c.tense) tense('zo'); if (w === 'been') c.been = true; st = 'be'; P.i++; continue; }
      if (a === 'do') {
        const k = nx && (EN.neg.has(nx.w) || cand(nx, 'adv') || nx.w === 'never') ? 2 : 1;
        if (!st && (EN.neg.has((nx || {}).w) || verbForm(at(P, k), '') && !cand(at(P, k), 'n'))) { if (w === 'did') tense('zo'); st = 'do'; P.i++; continue; }
      }
      if (a === 'have') {
        if (isW(P, 1, 'to') && !(at(P, 2) && startsNP(at(P, 2)))) { if (w === 'had') tense('zo'); c.verbs.push('muse'); c.haveTo = true; P.i += 2; st = 'modal'; continue; }
        let k = 1; while (at(P, k) && (EN.neg.has(at(P, k).w) || ['never', 'just', 'ever', 'also'].includes(at(P, k).w) || cand(at(P, k), 'adv') && !verbForm(at(P, k), 'part', 'past'))) k++;
        const p = at(P, k);
        if (p && (verbForm(p, 'part', 'past') || ['been', 'had', 'done'].includes(p.w) || PART2BASE[p.w] || lemmas(p.w).some(([b, f]) => f === 'past') && isUnknown(p))) { if (st !== 'modal') tense('zo'); else c.tense = 'zo'; st = 'have'; P.i++; continue; }
      }
      if (a === 'will') { c.tense = 'zi'; st = 'modal'; P.i++; continue; }
      if (a === 'would') { if (isW(P, 1, 'rather')) { c.adv.push('ribe'); c.verbs.push('vori'); P.i += 2; st = 'modal'; continue; } c.tense = 'zi'; c.would = true; st = 'modal'; P.i++; continue; }
      if (a === 'can') { if (w === 'could') { if (!c.polite) c.tense = c.inIf ? 'zi' : 'zo'; } c.verbs.push('kan'); st = 'modal'; P.i++; continue; }
      if (a === 'may') { if (c.mood === 'q') c.verbs.push('kan'); else c.adv.push('mogu'); st = 'modal'; P.i++; continue; }
      if (a === 'must') { c.verbs.push('muse'); st = 'modal'; P.i++; continue; }
    }
    if (w === 'used' && isW(P, 1, 'to')) { tense('zo'); P.notes.add('Ringa has no “used to”: the plain past (zo-) covers it.'); P.i += 2; st = 'modal'; continue; }
    if (w === 'ought' && isW(P, 1, 'to')) { c.verbs.push('muse'); P.i += 2; st = 'modal'; continue; }
    const m = st === 'have' ? verbForm(t, 'part', 'past') || verbForm(t) : st ? verbForm(t, '') || verbForm(t) : verbForm(t);
    const hv = !m && w === 'had' ? { r: 'habe', infl: 'past', base: 'have' } : null;
    if (m || hv) return mainVerb(P, c, m || hv, st);
    // an unknown word in the verb's place: keep it, marked, as the verb
    if (isUnknown(t) && !t.cap) {
      P.unknown.add(t.w); P.i++;
      if (!st && /ed$/.test(t.w)) tense('zo');
      const guess = stemOf(t.w);
      const b = guess && (st !== 'do' && st !== 'modal') ? guess : !st || st === 'have' || st === 'be' ? (lemmas(t.w).filter(([, f]) => ['3s', 'past', 'ing'].includes(f)).pop() || [t.w])[0] : t.w;
      c.verbs.push('«' + b + '»'); return parseRest(P, c, '?');
    }
    if (!t.merged && !isWordClass(t) && !t.cap && st !== 'be' && c.subj && (st === 'modal' || st === 'do' || !st && startsNP(nx) && (cand(t, 'adj') || cand(t, 'n')))) { P.unknown.add(t.w); P.i++; c.verbs.push('«' + t.w + '»'); return parseRest(P, c, '?'); }
    break;
  }
  return st === 'be' ? parsePredicate(P, c) : false;
}
// the base form of an unknown verb: knocking -> knock, stopped -> stop
function stemOf(w) {
  const stem = w.replace(/(ed|ing)$/, ''); if (stem === w) return null;
  return /([^aeiou])\1$/.test(stem) && !/(ss|ll|zz|ff)$/.test(stem) ? stem.slice(0, -1) : /[^aeiou][aeiou][^aeiouwxyr]$/.test(stem) && stem.length < 5 || /[aeiou][aeiou]?[vzcg]$|[^aeiou][aeiou]r$|(at|uc|iz|ur)$/.test(stem) && !/(er|or)$/.test(stem) ? stem + 'e' : stem;
}
function takeAdverbMid(P, c) {
  const t = at(P); if (!t) return false;
  if (['also', 'never', 'just', 'ever', 'only', 'even', 'please'].includes(t.w) || t.w === 'really' && !cand(at(P, 1), 'adj')) return takeAdverb(P, c);
  const a = cand(t, 'adv');
  if (a && !t.merged && !degreeOf(P) && ['ime', 'ofute', 'seruten', 'shon', 'noku', 'barudu', 'mogu', 'virukin', 'fasuto', 'nun', 'dane', 'gantsu'].includes(a.r) || a && /ly$/.test(t.w) && !degreeOf(P)) return takeAdverb(P, c);
  return false;
}
function mainVerb(P, c, m, st) {
  const t = at(P); P.i++;
  if (!st && m.infl === '' && ['put', 'cut', 'hit', 'set', 'let', 'shut', 'read', 'spread', 'quit', 'hurt', 'beat', 'cost'].includes(m.base) && c.mood === 'stmt' && c.subj && !c.subj.pl && !c.subj.conj && !c.subj.many && !['mi', 'tu', 'jumi', 'juonu', 'jutu'].includes(c.subj.pron) && !c.subj.raw) c.tense = c.tense || 'zo';
  if (!st) { if (m.infl === 'past' || m.infl === 'part') c.tense = c.tense || 'zo'; }
  if (m.near) nearNote(P, m.base, m.r);
  if (m.adv) c.adv.push(...m.adv);
  let r = m.r;
  if (c.wouldLike && m.base === 'like') r = 'vori';
  if (r === 'viva' && m.base === 'live' && at(P)) r = 'vone';     // live somewhere = reside
  if (r === 'fare' && m.base === 'fall' && isW(P, 0, 'asleep')) { P.i++; r = 'doma'; }
  // become / get / feel / look + description
  if (['verude', 'kurige', 'fuere', 'guke', 'sumaku', 'geruhu'].includes(r) || m.base === 'turn' || m.base === 'seem') {
    const s = P.i, a = parseAdj(P);
    if (a && !(nounish(P, at(P)) && cand(at(P), 'n'))) {
      if (r === 'verude' || r === 'kurige' || m.base === 'turn') { c.before = a; r = 'verude'; }
      else if (r === 'fuere') { c.pred = { adjs: [a] }; return parseRest(P, c, 'pred'); }
      else c.adv.push(renderAdj(a));
    } else { P.i = s; if (r === 'verude') { const np = parseNP(P); if (np) c.before = np; } }
  }
  if (/^(keep|continue|go on)$/.test(m.base) && at(P) && (verbForm(at(P), 'ing') || isW(P, 0, 'on') || isW(P, 0, 'to') && verbForm(at(P, 1), ''))) {
    if (!verbForm(at(P), 'ing')) P.i++;
    const m2 = verbForm(at(P), 'ing', ''); if (m2) { c.adv.push('noku'); return mainVerb(P, c, m2, 'modal'); }
  }
  if (m.base === 'get' && at(P) && ['home', 'to', 'here', 'there', 'back'].includes(at(P).w) && !at(P).merged) r = 'komen';
  if (m.base === 'leave' && at(P) && !['for', 'at', 'on', 'in', 'from', 'with', 'after', 'before', 'to', 'now', 'early', 'late', 'home', ',', 'and', 'here'].includes(at(P).w)) {
    const s = P.i, x = parseNP(P, { noRel: true, noConj: true }), place = x && (x.name || ['hausu', 'raumu', 'shure', 'sutado', 'nashon', 'aruba', 'shopu', 'dorupu', 'kafe', 'hosupi'].includes(x.noun)); const time = x && TIME_N.has(x.noun); P.i = s;
    if (x && !time && !has('verurate')) { if (place) { P.i = s; const y = parseNP(P, {}); c.verbs.push('va'); c.base = 'leave'; c.pps.push({ p: 'fon', np: y }); return parseRest(P, c, 'va'); } P.unknown.add('leave'); r = '«leave»'; }
    else if (x && !time) r = 'verurate';
  }
  if (['turn', 'switch'].includes(m.base)) {                  // turn on the light, turn the light off
    const k = isW(P, 0, 'on', 'off') ? P.i : P.t.findIndex((x, i) => i > P.i && i < P.i + 4 && ['on', 'off'].includes(x.w) && (!P.t[i + 1] || [',', 'please', 'and', 'when', 'before'].includes(P.t[i + 1].w)));
    if (k >= P.i && startsNP(at(P)) || k === P.i && at(P, 1)) { const w = m.base + '-' + P.t[k].w; P.t.splice(k, 1); P.unknown.add(w); r = '«' + w + '»'; }
  }
  if (m.goal) c.toGoal = true;
  const splitR = String(r).split(' ');
  if (splitR.length > 1) { c.rawObj = splitR.slice(0, -1).join(' '); r = splitR[splitR.length - 1]; }
  c.verbs.push(r); c.base = m.base;
  return parseRest(P, c, r);
}
// is / are ... : description, identity or place
function parsePredicate(P, c) {
  { let k = 0; while (at(P, k) && EN.neg.has(at(P, k).w)) k++; const x = at(P, k); if (x && x.cap && !x.merged && nameSays(P, x)) { if (k) c.neg = true; P.i += k + 1; const nm = [x.o]; while (at(P) && at(P).cap) { nm.push(at(P).o); P.i++; } c.isBe = true; c.pred = { noun: nm.join(' '), name: true, adjs: [] }; return parseRest(P, c, 'pred'); } }
  for (;;) {
    if (at(P) && EN.neg.has(at(P).w)) { c.neg = true; P.i++; continue; }
    if (['the', 'a', 'an'].includes((at(P) || {}).w)) break;
    if (at(P) && at(P).w !== 'only' && !degreeOf(P) && !['here', 'there', 'home', 'outside'].includes(at(P).w) && !cand(at(P), 'adj') && !isW(P, 1, "'s") && takeTime(P, c)) continue;
    if (!isW(P, 1, "'s") && takeAdverbMid(P, c)) continue;
    break;
  }
  const t = at(P);
  c.isBe = true;
  if (!t) return true;
  if (t.w === 'like' && !t.merged) { P.i++; const n = parseNP(P); if (n) c.pred = { samu: n }; return parseRest(P, c, 'pred'); }
  if (Object.hasOwn(EN.prep, t.w) && !t.merged && t.w !== 'to' && !(t.w === 'near' && false)) {
    const x = newClause();
    if (t.w === 'like' ? false : takePP(P, x, { pred: true })) {
      const q = x.pps[0] || (x.times[0] && { p: 'time', np: x.times[0] });
      if (q && q.p === 'fon' && !(q.np && TIME_N.has(q.np.noun))) { c.verbs.push('komen'); c.pps.push(q); }
      else if (q && q.p === 'omu' && !has('omu')) { c.verbs.push('esuta'); c.pps.push(q); }
      else if (q && ['poru', 'omu', 'kontora', 'minu', 'bi', 'time'].includes(q.p) && !(q.p === 'bi')) c.pred = { pp: q };
      else { c.verbs.push('esuta'); if (q) c.pps.push(q); }
      return parseRest(P, c, 'esuta');
    }
  }
  if (Object.hasOwn(EN.prep, t.w) && !t.merged && !at(P, 1) && !['outside', 'inside', 'near'].includes(t.w)) { c.strand = EN.prep[t.w]; c.strandW = t.w; P.i++; return true; }
  if (t.w === 'near' && !t.merged && (!at(P, 1) || at(P, 1).w === ',')) { P.i++; c.pred = { adjs: [{ r: 'nahe', deg: [] }] }; return parseRest(P, c, 'pred'); }
  if (['here', 'there', 'outside', 'home', 'away', 'inside', 'upstairs', 'nearby'].includes(t.w) || t.merged && (cand(t, 'adv') || {}).r === 'in-hausu') {
    takeAdverb(P, c); c.verbs.push('esuta'); if (c.home) { c.home = false; c.pps.push({ p: 'in', np: { noun: 'hausu', adjs: [] } }); } return parseRest(P, c, 'esuta');
  }
  // N years old
  const num = numberOf(t);
  if (num !== null && !t.merged) {
    const n = parseNP(P, { noRel: true });
    if (n && n.noun === 'anyo' && isW(P, 0, 'old')) P.i++;
    else if (n && n.raw && !n.adjs.length && isW(P, 0, 'years')) P.i++;
    c.pred = n; return parseRest(P, c, 'pred');
  }
  if (isW(P, 0, 'the') && isW(P, 1, 'same') && (isW(P, 2, 'as') || !at(P, 2))) P.i++;
  const s = P.i, a = parseAdj(P);
  if (a) {
    const more = [];
    while (isW(P, 0, 'and', 'but', ',') ) { const s2 = P.i; P.i++; if (isW(P, 0, 'and')) P.i++; const neg = isW(P, 0, 'not'); if (neg) P.i++; const b = parseAdj(P); if (b && !(nounish(P, at(P)) && !finite(at(P))) && !neg) more.push(b); else { P.i = s2; break; } }
    if (!(at(P) && cand(at(P), 'n') && !isWordClass(at(P)) && !cand(at(P), 'adv')) || more.length) {
      c.pred = { adjs: [a, ...more], and: more.length > 0 };
      return parseRest(P, c, 'pred');
    }
    P.i = s;
  }
  const n = parseNP(P);
  if (n) { c.pred = n; return parseRest(P, c, 'pred'); }
  const adv0 = cand(t, 'adv'); if (adv0) { P.i++; c.pred = { adjs: [{ r: adv0.r, deg: [] }] }; return parseRest(P, c, 'pred'); }
  return true;
}
// Everything after the verb (or after the description)
function parseRest(P, c, r) {
  const pred = r === 'pred';
  const last = () => c.verbs[c.verbs.length - 1];
  let guard = 0;
  while (at(P) && guard++ < 60) {
    const t = at(P), w = t.merged ? '\0' : t.w, nx = at(P, 1);
    if (w === ',') {
      if (nx && ['too', 'please', 'right', 'also'].includes(nx.w) && !at(P, 2)) { P.i++; if (nx.w === 'right') { c.tag = true; P.i++; } continue; }
      if (isTag(P)) { c.tag = true; P.i = P.t.length; continue; }
      if (nx && takeTimeAfterComma(P, c)) continue;
      break;
    }
    if (EN.neg.has(w) && !c.obj && !c.pred && c.verbs.length) {     // not coffee but tea
      const s = P.i; P.i++; const x = parseNP(P, { noRel: true, noConj: true });
      if (x && isW(P, 0, 'but')) { P.i++; const y = parseNP(P); if (y) { c.obj = { ...y, not: x }; continue; } }
      P.i = s;
    }
    if (EN.neg.has(w)) { if (nx && nx.w === 'to' || !pred && !nx) { c.neg = true; P.i++; continue; } break; }
    if (Object.hasOwn(EN.sub, w) && w !== 'as' && !(w === 'when' && ['kena', 'sage', 'furaga', 'fageta', 'finde', 'apuna'].includes(last()) && c.base !== 'talk' && c.tense !== 'prog') && !(w === 'if' && (SAYING.has(last()) && !c.obj || c.base === 'ask'))) break;
    if (['but', 'so', 'although', 'though'].includes(w) && !(w === 'so' && degreeOf(P)) || w === 'even' && isW(P, 1, 'if', 'though')) break;
    if (w === 'as' && c.pred && c.pred.adjs && c.pred.adjs[0] && c.pred.adjs[0].r === 'samu') { P.i++; c.samuNP = parseNP(P); continue; }
    if ((w === 'from' || w === 'than') && c.pred && c.pred.adjs && c.pred.adjs[0] && c.pred.adjs[0].r === 'varia' && c.isBe) { P.i++; c.fromNP = parseNP(P); continue; }
    if (['more', 'less', 'most'].includes(w) && c.verbs.length && !nounish(P, nx) && !(nx && cand(nx, 'adv')) && (w !== 'less' || has('minda'))) { c.adv.push({ more: 'mera', less: 'minda', most: 'masima' }[w]); P.i++; continue; }
    if (w === 'as' && nx && ['many', 'much', 'few', 'little'].includes(nx.w) && !c.obj) { const np = parseNP(P); if (np) { if (np.raw) c.adv.push(np.raw); else c.obj = np; continue; } }
    if (w === 'as' && c.obj && c.obj.asMany) { P.i++; c.obj.than = parseNP(P, { noConj: true }); if (isAux(at(P))) P.i++; continue; }
    if (w === 'as') {                      // as big as me
      if (c.pred && c.pred.adjs && c.pred.adjs[0] && c.pred.adjs[0].as) { P.i++; c.asThan = parseNP(P, { noConj: true }); if (isAux(at(P))) P.i++; continue; }
      break;
    }
    if (w === 'than') { P.i++; c.than = parseNP(P, { noRel: true }); if (isAux(at(P)) || verbForm(at(P)) && !at(P, 1)) P.i++; continue; }
    if (w === 'and' && nx && c.adv.length && cand(nx, 'adv') && !verbForm(nx) && !cand(nx, 'n')) { P.i++; const k0 = c.adv.length; if (takeAdverb(P, c) && c.adv.length > k0) { const y = c.adv.pop(); c.adv.push(c.adv.pop() + ' e ' + y); } continue; }
    if (w === 'and' || w === 'or') {
      const v2 = nx && !isAux(nx) && !startsNP(nx) ? verbForm(nx, c.tense === 'zo' ? 'past' : '', '', '3s', 'ing', 'part', 'past') : null;
      const thing = v2 && cand(nx, 'n') && cand(nx, 'n').rank < v2.rank;
      if (v2 && !thing && c.verbs.length && !P.noSerial) {
        // serial verb: "drink coffee and go". With words of its own it becomes the next clause.
        const s = P.i; P.i += 2;
        if (!at(P) || Object.hasOwn(EN.sub, at(P).w) || at(P).w === ',' || at(P).w === 'and' || !c.obj && ['in', 'on', 'at'].includes(at(P).w) && P.t.length - P.i < 5 && INTRANS.has(v2.r)) { c.ser.push([w === 'and' ? 'e' : 'o', v2.r]); continue; }
        P.i = s; c.more = true; break;
      }
      if (nx && isAux(nx)) { c.more = true; }
      break;
    }
    // infinitive: helper verb, purpose, or "it is easy to ..."
    const toV = w === 'to' && nx && (verbForm(nx, '') && !(cand(nx, 'n') && !cand(nx, 'n').near && at(P, 2) && false) || isW(P, 1, 'be', 'have', 'do')) || w === 'to' && isW(P, 1, 'not');
    const ingV = !t.merged && verbForm(t, 'ing');
    if (toV || ingV && c.verbs.length && !c.obj && (HELPER.has(last()) || last() === 'va')) {
      const k = toV ? (P.i++, 1) : 0;
      if (isW(P, 0, 'not')) { P.i++; c.neg = true; }
      if (c.verbs.length && HELPER.has(last()) && !c.obj && !c.pred) {
        if (isW(P, 0, 'be')) { P.i++; c.verbs.push('verude'); const a = parseAdj(P) || parseNP(P); if (a) c.before = a; continue; }
        return parseVerbGroup(P, c, 'modal');
      }
      if (c.obj && c.verbs.length && ['vori', 'furaga', 'sage', 'eraube', 'nodi', 'mage', 'herupu', 'dosa'].includes(last()) && last() !== 'herupu' && last() !== 'nodi') {   // I want you to come
        const sub = newClause(); sub.subj = c.obj; c.obj = null; parseVerbGroup(P, sub, 'modal'); c.comp = sub; continue;
      }
      if (c.obj && last() === 'nodi') { const sub = newClause(); parseVerbGroup(P, sub, 'modal'); c.purpose = sub; continue; }
      if (c.pred && c.expl) { c.subj = parseInf(P); c.expl = false; continue; }   // it is easy to learn Ringa
      const sub = newClause(); parseVerbGroup(P, sub, 'modal'); c.purpose = sub; continue;
    }
    // a sentence as the object: I think (that) he is right, I know where he lives
    if (c.verbs.length && !c.comp && SAYING.has(last()) && !(c.noComp && startsNP(t) && !Object.hasOwn(EN.pron, w) && w !== 'that') && !(c.obj && !['sage', 'erukare', 'dosa', 'varune', 'furaga', 'vise'].includes(last())) || pred && !c.comp && c.pred && c.pred.adjs && !c.pred.noun && (w === 'that' || startsClause(P))) {
      const s = P.i;
      if (w === 'that' && (t.link || !nounOnly(P, 1))) P.i++;
      if (isW(P, 0, 'what') && last() === 'kapi') { c.obj = parseNP(P); if (c.obj) continue; }
      const link = isW(P, 0, 'if', 'whether') ? 'if' : at(P) && Object.hasOwn(EN.wh, at(P).w) && !at(P).merged ? 'wh' : null;
      if (link === 'if') P.i++;
      if (link === 'wh') {                                       // what to do, where to go = what I must do
        const k = isW(P, 1, 'to') ? 1 : isW(P, 2, 'to') && !isAux(at(P, 1)) ? 2 : 0;
        if (k && verbForm(at(P, k + 1), '') || k && isW(P, k + 1, 'do', 'be', 'have')) { const who = c.obj && c.obj.pron || c.subj && c.subj.pron || 'mi'; const word = Object.keys(EN.pron).find(x => EN.pron[x] === who) || 'i'; P.t.splice(P.i + k, 1, { w: word, o: word, cap: false }, { w: 'must', o: 'must', cap: false }); }
      }
      if (link || startsClause(P)) {
        const sub = parseClause(P, { embedded: true, wh: link === 'wh' });
        if (sub && (sub.verbs.length || sub.pred || sub.isBe)) {
          if (link) sub.askd = true;
          if (c.obj) { c.goals.push(c.obj); c.obj = null; }
          if (pred) { if (c.expl) { c.expl = false; c.subjClause = sub; } else c.kauza = sub; } else c.comp = sub;
          continue;
        }
      }
      P.i = s;
    }
    if (c.obj && last() === 'maka' && c.base === 'make' && cand(t, 'adj') && !(nounish(P, nx) && !Object.hasOwn(EN.prep, (nx || {}).w || ''))) { const x = parseAdj(P); if (x) { const sub = newClause(); sub.subj = c.obj; sub.pred = { adjs: [x] }; sub.isBe = true; c.obj = null; c.comp = sub; continue; } }
    // let me see, see him run, make her laugh
    if (c.obj && ['eraube', 'veda', 'hore', 'maka'].includes(last()) && (verbForm(t, '', 'ing') || w === 'be')) {
      const sub = newClause(); sub.subj = c.obj; c.obj = null; parseVerbGroup(P, sub, 'modal'); c.comp = sub; continue;
    }
    if (c.obj && t && PARTICLES.has(w) && c.base && !(Object.hasOwn(EN.prep, w) && nx && nx.w !== ',' && !Object.hasOwn(EN.sub, nx.w))) {            // wake him up, give it back
      const full = LEAD[c.base.split(' ')[0]] && LEAD[c.base.split(' ')[0]].find(([rest, x]) => rest.length === 1 && rest[0] === w && x.p === 'v');
      if (full) { c.verbs[c.verbs.length - 1] = full[1].r; if (full[1].adv) c.adv.push(...full[1].adv); P.i++; continue; }
    }
    if (PARTICLES.has(w) && !classify(t).c.length && !Object.hasOwn(EN.prep, w)) { P.unknown.add(w); c.adv.push('«' + w + '»'); P.i++; continue; }
    if (w === 'instead' && isW(P, 1, 'of')) { P.i += 2; const x = parseNP(P); if (x && c.obj) c.obj.not = x; else if (x) c.pps.push({ p: 'minu', np: x }); continue; }
    if (w === 'back' && c.verbs.length) { c.adv.push('vide'); P.i++; continue; }
    if (w === 'enough' && !nounish(P, nx)) { c.adv.push('genu'); P.i++; continue; }
    if (['tomorrow', 'today', 'yesterday', 'now', 'tonight'].includes(w) && takeAdverb(P, c)) continue;
    if (takeTime(P, c)) continue;
    if (w === 'home' && takeAdverb(P, c)) continue;
    if (!(cand(t, 'n') && (cand(t, 'n').rank <= (cand(t, 'adv') || { rank: 9 }).rank) && !['here', 'there'].includes(w)) && takeAdverb(P, c)) continue;
    if (w === 'by' && at(P, 1) && c.passive && takePP(P, c)) continue;
    if (Object.hasOwn(EN.prep, w) && !t.merged) {
      // before I eat, after he came: handled as its own small sentence
      if (['before', 'after', 'until', 'till', 'since', 'while'].includes(w)) { const s = P.i; P.i++; if (startsClause(P)) { const sub = parseClause(P, { embedded: true }); if (sub) { c.pps.push({ p: EN.prep[w], clause: sub }); continue; } } P.i = s; }
      if (['on', 'off', 'up', 'down', 'in', 'out', 'over'].includes(w) && !nx) { if (w === 'in' || w === 'on') { P.i++; continue; } }
      if (takePP(P, c)) continue;
      if (!nx || nx.w === ',' || c.wh) { c.strand = EN.prep[w]; c.strandW = w; P.i++; continue; }
    }
    if (c.passive && w === 'to') { P.i++; continue; }
    if (finite(t) && (c.obj || pred || c.pred) && !cand(t, 'n') && !isUnknown(t)) break;
    if (Object.hasOwn(EN.wh, w) && !t.merged && !(o_wh(P))) break;
    if (pred && t && !startsNP(t) && !Object.hasOwn(EN.prep, w)) { if (w === 'all' && !nx) { P.i++; continue; } break; }
    if (/^(north|south|east|west)$/.test(w) && MOTION.has(last()) && cand(t, 'n')) { c.goals.push({ noun: cand(t, 'n').r, adjs: [] }); P.i++; continue; }
    // objects
    if (!c.obj || c.verbs.length) {
      const give = GIVING.has(last()) || MAKING.has(last());
      const np = parseNP(P, { stopAnimate: give && !c.obj, wh: true, inSub: P.inSub, objPos: c.verbs.length > 0 && !c.obj });
      if (np && (np.noun || np.pron || np.raw || np.adjs.length || np.num)) {
        if (!c.obj && !c.toGoal) c.obj = np;
        else if (c.toGoal && !c.goals.length && !c.obj) c.goals.push(np);
        else if (c.obj && MAKING.has(last()) && !c.second) { c.pps.push({ p: 'poru', np: c.obj }); c.obj = np; c.second = true; }
        else if (c.obj && !c.second) { c.goals.push(c.obj); c.obj = np; c.second = true; }
        else (c.extra = c.extra || []).push(np);
        if (np.adjs.length && !np.noun && !np.pron && !np.raw && c.obj === np && c.verbs.length && !np.det && !np.num) { c.adv.push(np.adjs.map(renderAdj).join(' ')); c.obj = null; if (c.second) c.obj = c.goals.pop(); }
        continue;
      }
    }
    break;
  }
  return true;
}
const nounOnly = (P, k) => { const t = at(P, k); return !!t && nounish(P, t) && !isWordClass(t) && !!cand(t, 'n') && !(at(P, k + 1) && finite(at(P, k + 1)) && cand(t, 'n').infl === 'pl'); };
const o_wh = P => isW(P, 0, 'how', 'what', 'which', 'whose');
function takeTimeAfterComma(P, c) { return false; }
const isTag = P => { const a = at(P, 1), b = at(P, 2); return !!a && isAux(a) && !!b && (EN.neg.has(b.w) || !!EN.pron[b.w]) && P.t.length - P.i <= 5; };
function parseInf(P) {                  // the infinitive as a thing: "to learn Ringa" -> apuna de Ringa
  if (isAux(at(P)) && at(P).w === 'be') { P.i++; const a = parseAdj(P); return { noun: 'verude', adjs: [], isVerb: true, lead: a }; }
  return verbForm(at(P)) ? parseGerund(P) : null;
}

// One clause. o.rel: inside "who/that ..."; o.embedded: after "think that"
function parseClause(P, o = {}) {
  if (isW(P, 0, 'neither') && !at(P).merged) {                // neither A nor B sings = A and B do not sing
    const k = P.t.findIndex((x, i) => i > P.i && x.w === 'nor');
    if (k > 0) { P.t[k] = { ...P.t[k], w: 'and', o: 'and' }; P.t.splice(P.i, 1); const m = parseClause(P, o); if (m) m.neg = true; return m; }
  }
  const c = newClause(), start = P.i;
  if (o.inIf) c.inIf = true;
  if (o.noComp) c.noComp = true;
  let st = null, inverted = false;
  // what comes before the subject
  for (;;) {
    const t = at(P); if (!t) break;
    if (t.w === ',') { P.i++; if (at(P) && !at(P).merged && ['when', 'if', 'because'].includes(at(P).w) && !P.q && c.times.length && !P.pending) { P.pending = c; return { ...newClause(), hold: true }; } continue; }
    if (o.rel) break;
    if (t.w === 'to' && !t.merged && verbForm(at(P, 1), '') && P.t.slice(P.i).some(x => x.w === ',')) { P.i++; const sub = newClause(); parseVerbGroup(P, sub, 'modal'); if (isW(P, 0, ',')) { P.i++; const m = parseClause(P, o); if (m) { m.purpose = finishClause(sub); m.purposeFirst = true; return m; } } return finishClause(sub); }
    if (t.w === 'as' && isW(P, 1, 'for') && !t.merged) { P.i += 2; const x = parseNP(P); if (x) { if (isW(P, 0, ',')) P.i++; const m = parseClause(P, o); if (m) { m.topic = x; if (m.obj && ['eto', 'ono', 'ona', 'juonu'].includes(m.obj.pron)) m.obj = null; else if (m.subj && ['eto', 'ono', 'ona', 'juonu', x.pron].includes(m.subj.pron)) m.subj = null; return m; } } }
    if (t.w === 'instead' && isW(P, 1, 'of')) { P.i += 2; const x = parseNP(P); if (x) { if (isW(P, 0, ',')) P.i++; const m = parseClause(P, o); if (m) { if (m.obj) m.obj.not = x; return m; } } continue; }
    if (t.w === 'please') { c.please = true; P.i++; continue; }
    if (t.w === 'then' && !t.merged) { c.adv.push('dane'); P.i++; continue; }
    if (t.w === 'there' && isAux(at(P, 1)) || t.w === 'here' && isW(P, 1, 'is', 'are')) break;
    if (!Object.hasOwn(EN.wh, t.w) && takeTime(P, c)) continue;
    if (Object.hasOwn(EN.prep, t.w) && !t.merged && t.w !== 'like') {
      if (['before', 'after', 'until', 'since'].includes(t.w)) { const s = P.i; P.i++; if (startsClause(P)) { const sub = parseClause(P, { embedded: true }); if (sub) { c.pps.push({ p: EN.prep[t.w], clause: sub }); continue; } } P.i = s; }
      if (takePP(P, c, { wh: true, noClause: true })) continue;
    }
    if (isAux(at(P, 1)) && EN.aux[at(P, 1).w] === 'be' && TIME_ADV.has((cand(t, 'adv') || {}).r) && !(at(P, 2) && (isW(P, 2, 'the') && false))) { c.subj = { raw: cand(t, 'adv').r, adjs: [] }; P.i++; break; }
    if (!(cand(t, 'n') || verbForm(t, '')) || TIME_ADV.has((cand(t, 'adv') || {}).r)) { if (takeAdverb(P, c)) continue; }
    break;
  }
  const first = at(P);
  if (!first) { if (c.times.length || c.adv.length || c.pps.length || c.goals.length) return c; return null; }
  // question words
  let wh = null;
  const freeWhat = first.w === 'what' && !P.q && startsClause({ ...P, i: P.i + 1 });      // what you said is true
  if (Object.hasOwn(EN.wh, first.w) && !first.merged && !o.rel && !(freeWhat && !o.embedded)) {
    const w = first.w, nx = at(P, 1);
    if ((w === 'what' || w === 'which' || w === 'whose') && nx && nounish(P, nx) && !isAux(nx) && !(w === 'what' && isUnknown(nx) && /ed$|ens$/.test(nx.w)) || w === 'how' && nx && ['many', 'much'].includes(nx.w)) wh = { np: parseNP(P, { wh: true, subj: true, noRel: true }) };
    else if (w === 'which' && isW(P, 1, 'of') || w === 'which' && isW(P, 1, 'one') && isW(P, 2, 'of')) { P.i += isW(P, 1, 'of') ? 2 : 3; const x = parseNP(P, { noRel: true, noConj: true }); wh = { np: { noun: 'dingu', det: 'wato', wh: true, poss: x, adjs: [] } }; }
    else if (w === 'how' && nx && (cand(nx, 'adj') || cand(nx, 'adv')) && !isAux(nx)) { const a = parseAdj(P); if (a) wh = { adj: a }; else { P.i += 2; wh = { advq: 'hu ' + cand(nx, 'adv').r }; } if (w === 'how' && isW(P, 0, 'does', 'do', 'did', 'can', 'will') && wh.adj) wh = { advq: 'hu ' + wh.adj.r }; }
    else { P.i++; wh = { r: EN.wh[w] }; if (w === 'what' || w === 'who' || w === 'which' || w === 'whom') wh.np = { pron: EN.wh[w], adjs: [] }; if (w === 'what' && isW(P, 0, 'else')) { P.i++; wh.np = { raw: 'wato anda', adjs: [] }; } }
    c.mood = o.embedded ? 'stmt' : 'q'; c.wh = wh;
    if (wh.r === 'wa' && isW(P, 0, 'not') && !isAux(at(P, 1))) { P.i++; c.neg = true; }
  }
  if (isW(P, 0, 'lets')) { P.i++; c.subj = { pron: 'jumi', adjs: [] }; c.lets = true; parseVerbGroup(P, c, 'modal'); return finishClause(c); }
  // there is / here is
  if (isW(P, 0, 'there') && isAux(at(P, 1))) { P.i++; c.there = true; return parseThere(P, c); }
  if (isW(P, 0, 'here') && isW(P, 1, 'is', 'are')) { P.i += 2; c.subj = { pron: 'dito', adjs: [] }; c.pred = parseNP(P); return finishClause(c); }
  const aux = at(P);
  const whSubj = wh && wh.np && !o.embeddedInv;
  if (isAux(aux) && !(o.rel) && !(o.embedded && wh && !whSubj)) {
    const a = EN.aux[aux.w], nx = at(P, 1);
    // imperative with do/have/be: "Be quiet!", "Don't go!"
    if (!wh && ['do', 'be', 'have'].includes(aux.w) && !(nx && (Object.hasOwn(EN.pron, nx.w) || aux.w === 'do' && EN.neg.has(nx.w) && at(P, 2) && (Object.hasOwn(EN.pron, at(P, 2).w) || startsNP(at(P, 2))) || startsNP(nx) && (aux.w === 'do' || nx.w !== 'a' && nx.w !== 'an' && nx.w !== 'some') || aux.w === 'have' && at(P, 2) && (verbForm(at(P, 2), 'part', 'past') || verbForm(at(P, 3), 'part', 'past'))))) {
      c.mood = 'imp';
      if (aux.w === 'do' && EN.neg.has((nx || {}).w)) { P.i += 2; c.neg = true; if (isW(P, 0, 'be')) { P.i++; parseBeImp(P, c); } else parseVerbGroup(P, c, 'modal'); }
      else if (aux.w === 'be') { P.i++; parseBeImp(P, c); }
      else mainVerb(P, c, verbForm(aux, '') || { r: aux.w === 'do' ? 'maka' : 'habe', base: aux.w, infl: '' }, 'modal');
      return finishClause(c);
    }
    // is the question word the subject? "Who sees the cat?" / "What is this?"
    let k = 1; while (at(P, k) && (EN.neg.has(at(P, k).w) || ['also', 'please'].includes(at(P, k).w))) k++;
    const bareAdj = at(P, k) && cand(at(P, k), 'adj') && !cand(at(P, k), 'n') && !nounish(P, at(P, k + 1)) && aux && EN.aux[aux.w] === 'be' && wh && wh.np;
    const subjNext = at(P, k) && !bareAdj && (nounish(P, at(P, k)) && !verbForm(at(P, k), 'ing') || startsNP(at(P, k)) || at(P, k).w === 'there' || Object.hasOwn(EN.poss, at(P, k).w) || isNameTok(P, at(P, k)));
    if (whSubj && !subjNext) { c.subj = wh.np; c.wh = null; c.whSubj = true; }
    else {
      inverted = true; if (!o.embedded) c.mood = 'q';
      P.i++;
      if (a === 'be') { st = 'be'; if (aux.w === 'was' || aux.w === 'were') c.tense = 'zo'; }
      else if (a === 'do') { st = 'do'; if (aux.w === 'did') c.tense = 'zo'; }
      else if (a === 'will') { st = 'modal'; if (!(aux.w === 'shall' && nx && nx.w === 'we')) c.tense = 'zi'; }
      else if (a === 'would') { st = 'modal'; if (P.t.slice(P.i, P.i + 5).some(x => x.w === 'like')) c.wouldLike = true; else c.tense = 'zi'; }
      else if (a === 'can') { st = 'modal'; c.verbs.push('kan'); if (aux.w === 'could' && !isW(P, 0, 'you') && !(isW(P, 0, 'i', 'we') && !wh)) c.tense = 'zo'; else if (aux.w === 'could') c.please = true; }
      else if (a === 'may') { st = 'modal'; c.verbs.push('kan'); }
      else if (a === 'must') { st = 'modal'; c.verbs.push('muse'); }
      else if (a === 'have') { st = 'have'; c.tense = 'zo'; }
      while (at(P) && EN.neg.has(at(P).w)) { c.neg = true; P.i++; }
      if (isW(P, 0, 'there')) { P.i++; c.there = true; return parseThere(P, c, true); }
    }
  }
  if (o.rel && (finite(first) || takeAdverbMidPeek(P)) && !startsNP(first) && !(cand(first, 'n') && finite(at(P, 1)))) { c.gap = 'subj'; parseVerbGroup(P, c, null); return finishClause(c); }
  // imperative: a bare verb first
  const cap0 = at(P);
  if (!inverted && !wh && !o.rel && !o.embedded && !c.subj && verbForm(cap0, '') && !isWordClass(cap0)) {
    const nx = at(P, 1), n = cand(cap0, 'n'), a = cand(cap0, 'adj');
    const verbFirst = (!n || /^(cook|rest|work|wait|walk|sleep|talk|help|dance|drink|start|stop|answer|call|smile|laugh|fly|swim|run|play)$/.test(cap0.w) && nx && Object.hasOwn(EN.prep, nx.w) && nx.w !== 'of' || nx && (cand(nx, 'adv') || ['here', 'there', 'now', 'home'].includes(nx.w)) || cap0.merged || startsNP(nx) || (nx && Object.hasOwn(EN.prep, nx.w)) && !n || !nx && !n) && !(a && nounish(P, nx) && !startsNP(nx)) && !finite(nx) || !nx && n && n.r === (verbForm(cap0, '') || {}).r;
    if (verbFirst && !(nx && isAux(nx))) { c.mood = 'imp'; mainVerb(P, c, verbForm(cap0, ''), 'modal'); return finishClause(c); }
  }
  // "In a small house lived Nora": place, verb, subject
  if (!c.subj && !wh && !inverted && !o.rel && c.pps.length && at(P, 1) && !cand(at(P), 'n') && !isAux(at(P)) && (startsNP(at(P, 1)) || at(P, 1).cap)) {
    const m = verbForm(at(P), 'past', '3s');
    if (m && ['vone', 'viva', 'sitsu', 'sutan', 'rige', 'doma', 'furusu', 'hangu', 'komen', 'buribe', 'fare'].includes(m.r)) { P.i++; const n = parseNP(P); if (n) { c.subj = n; c.verbs.push(m.r === 'viva' ? 'vone' : m.r); c.base = m.base; if (m.infl === 'past') c.tense = 'zo'; parseRest(P, c, m.r); return finishClause(c); } P.i--; }
  }
  // the subject
  if (!c.subj) {
    const ing = verbForm(at(P), 'ing');
    if (ing && !cand(at(P), 'n') && !cand(at(P), 'adj') && !wh) c.subj = parseGerund(P);
    else if (wh && wh.np && !inverted && !(o.embedded && startsClause(P))) { c.subj = wh.np; c.wh = null; c.whSubj = true; }
    else if (isW(P, 0, 'to') && verbForm(at(P, 1), '')) { P.i++; c.subj = parseInf(P); }
    else c.subj = parseNP(P, { subj: !inverted || st !== 'be', noRel: inverted && !(wh && wh.np && st === 'be'), noConj: false, inSub: o.inSub, tail: !!(wh && wh.np && ['wi', 'wato'].includes(wh.np.pron) && st === 'be') });
    if (c.subj && c.subj.noun === 'tenpo' && c.subj.rel && isW(P, 0, ',') && !c.verbs.length) { c.times.push(c.subj); c.subj = null; P.i++; const m = parseClause(P, o); if (m) { m.times.unshift(...c.times); return m; } }
    if (c.subj && c.subj.pron === 'eto' && !c.subj.rel) c.expl = true;
  }
  if (!c.subj && !c.verbs.length && !finite(at(P))) { P.i = start; return null; }
  if (c.subj && o.rel) c.gap = 'obj';
  const s0 = P.i;
  { let k = 1; if (isAux(at(P))) { if (EN.neg.has((at(P, 1) || {}).w)) k = 2; if (!at(P, k) || at(P, k).w === ',') c.endAux = EN.aux[at(P).w]; if (c.endAux && ['do', 'have', 'will', 'would'].includes(c.endAux) && !inverted) { if (k === 2) c.neg = true; if (at(P).w === 'did' || at(P).w === 'had') c.tense = 'zo'; P.i += k; return finishClause(c); } } }
  const ok = parseVerbGroup(P, c, st);
  if (!ok && P.i === s0 && !inverted && !at(P) && !o.rel && !o.embedded && c.subj && c.subj.zeroRel && !c.subj.the && !c.subj.sing && !c.subj.det) {   // Coffee I don't like = as for coffee, ...
    const m = c.subj.rel; c.subj.rel = null; m.gap = null; m.topic = c.subj; return m;
  }
  if (!ok && P.i === s0 && !inverted) { c.fragment = true; while (at(P) && ['too', 'also', 'please', 'again', 'tomorrow', 'today', 'now'].includes(at(P).w) && takeAdverb(P, c)); }
  if (st === 'be' && !c.verbs.length && !c.pred) c.isBe = true;
  return finishClause(c);
}
const takeAdverbMidPeek = P => { const t = at(P); return !!t && (cand(t, 'adv') || ['never', 'also'].includes(t.w)) && finite(at(P, 1)); };
function parseBeImp(P, c) {              // Be quiet! = Sira verude!
  const a = parseAdj(P) || parseNP(P); if (a) c.pred = a.r ? { adjs: [a] } : a; parseRest(P, c, 'pred');
}
function parseThere(P, c, inv) {
  for (;;) {
    const t = at(P); if (!t) break;
    if (isAux(t)) { if (['was', 'were', 'had'].includes(t.w)) c.tense = 'zo'; if (EN.aux[t.w] === 'will') c.tense = 'zi'; if (t.w === 'can' || t.w === 'could') c.verbs.push('kan'); if (EN.aux[t.w] === 'must') c.verbs.push('muse'); P.i++; continue; }
    if (EN.neg.has(t.w)) { c.neg = true; P.i++; continue; }
    if (!startsNP(t) && !nounish(P, t) && takeAdverbMid(P, c)) continue;
    break;
  }
  c.subj = parseNP(P, {}); c.verbs.push('esuta');
  // there is a man waiting
  const ing = verbForm(at(P), 'ing'); if (ing) { c.verbs.pop(); return mainVerb(P, c, ing, 'prog'), finishClause(c); }
  parseRest(P, c, 'esuta');
  return finishClause(c);
}
// Put question words and leftovers in the slot where they belong
function finishClause(c) {
  if (c.base === 'tell' && c.obj && !c.goals.length && !c.passive && (c.obj.pron && c.obj.pron !== 'eto' || c.obj.name || isAnimate(c.obj.noun || ''))) { c.goals.push(c.obj); c.obj = null; }
  if (c.gap === 'obj' && c.obj && c.obj.pron && !['eto', 'dito', 'dato'].includes(c.obj.pron) && !c.goals.length && !c.strand && GIVING.has(c.verbs[c.verbs.length - 1])) { c.goals.push(c.obj); c.obj = null; }
  if (c.wh && c.wh.np && c.wh.np.raw === 'hu manige' && c.verbs[0] === 'kosute' && c.verbs.length === 1) { c.verbs = []; c.wh = null; c.pred = { adjs: [{ r: 'dure', deg: ['hu'] }] }; }
  if (c.wh && c.wh.np && c.wh.np.raw === 'hu manige' && c.isBe && !c.verbs.length) { c.wh = null; c.pred = { adjs: [{ r: 'dure', deg: ['hu'] }] }; }
  const vb = c.verbs[c.verbs.length - 1];
  if (c.pred && c.subj && c.subj.pron === 'eto' && (c.pred.adjs || []).some(x => x.r === 'feren')) { const k = c.pps.findIndex(x => x.p === 'na'); if (k >= 0) { c.subj = c.pps[k].np; c.pps.splice(k, 1); } else if (c.goals.length) c.subj = c.goals.pop(); }
  if (c.onlyV) { if (c.obj) c.obj.only = true; else c.adv.push('aren'); c.onlyV = false; }
  if (c.strand && !c.wh && !c.gap) { c.adv.push('«' + c.strandW + '»'); c.strand = null; }
  if (c.pred && c.pred.clock && c.subj && c.subj.pron === 'eto') { c.subj = null; }
  if (c.subj && c.subj.no) { c.subj.no = false; c.neg = true; }
  for (const k of ['obj']) if (c[k] && c[k].no) { c[k].no = false; c.neg = true; }
  if (c.pred && c.pred.no) { c.pred.no = false; c.neg = true; }
  // one negative only: nobody / nothing / never already say "not"
  const negWord = x => x && ['niman', 'nihitsu'].includes(x.pron);
  if (c.neg && c.obj && c.obj.pron === 'etova') { c.obj.pron = 'nihitsu'; c.neg = false; }
  if (c.neg && c.obj && c.obj.pron === 'eman') { c.obj.pron = 'niman'; c.neg = false; }
  if (c.neg && (negWord(c.subj) || c.adv.includes('nimere'))) c.neg = false;
  if (c.verbs.includes('viva') && (c.wh && c.wh.r === 'wara' || c.pps.length || c.here || c.gap === 'obj')) c.verbs = c.verbs.map(x => x === 'viva' ? 'vone' : x);
  const w = c.wh;
  if (w && !c.whDone) {
    c.whDone = true;
    if (c.strand && w.np) { if (c.strand === 'na') c.goals.push(w.np); else if (c.strand === 'fon' && c.isBe && !c.verbs.length) { c.verbs.push('komen'); c.pps.push({ p: 'fon', np: w.np }); } else c.pps.push({ p: c.strand, np: w.np }); c.wh = null; }
    else if (c.strand && w.r === 'wara') { c.verbs.push('komen'); c.pred = null; c.pps.push({ p: c.strand, np: { raw: 'wara', adjs: [] } }); c.wh = null; }
    else if (w.adj) { if (c.verbs.length) c.adv.push(renderAdj(w.adj)); else { c.pred = { adjs: [w.adj] }; } c.wh = null; }
    else if (w.np && !c.whSubj) {
      const inner = c.comp || (c.purpose && !c.obj ? c.purpose : null);
      if (c.isBe && c.pred && c.pred.pp && !c.verbs.length) { c.pps.push(c.pred.pp); c.pred = null; }
      if (c.isBe && !c.pred && !c.verbs.length) c.pred = w.np;
      else if (inner && !inner.obj && !['sage', 'furaga'].includes(vb)) inner.obj = w.np;
      else if (c.toGoal && !c.goals.length) c.goals.push(w.np);
      else if (vb === 'esuta' && !c.subj) c.subj = w.np;
      else if (vb === 'esuta' && c.isBe && c.verbs.length === 1) { c.verbs = []; c.pred = w.np; }
      else if (!c.obj && vb !== 'esuta') c.obj = w.np;
      else if (c.obj && !c.goals.length && GIVING.has(vb)) c.goals.push(w.np);
      else if (c.isBe) c.pred = w.np;
      else c.times.push(w.np);
      c.wh = null;
    }
  }
  if (c.wh && c.wh.r === 'wara' && !c.verbs.length) { c.verbs.push('esuta'); }
  // passive: the doer becomes the subject; unknown doer = eman (grammar: no passive)
  if (c.passive) {
    if (c.gap === 'subj') { c.subj = c.agent || { pron: 'eman', adjs: [] }; c.gap = 'obj'; }
    else if (c.subj) { if (c.obj && !c.goals.length) c.goals.push(c.subj); else c.obj = c.subj; c.subj = c.agent || { pron: 'eman', adjs: [] }; }
    c.passive = false; c.wasPassive = !c.agent;
  }
  // home and here depend on the verb: motion = hausu na, otherwise in-hausu
  const moving = c.verbs.some(r => MOTION.has(r)) || c.verbs.some(r => ['buringe', 'senda', 'torage', 'taku', 'raite'].includes(r));
  if (c.home) { const n = { noun: 'hausu', adjs: [] }; if (moving) c.goals.push(n); else c.pps.push({ p: 'in', np: n }); c.home = false; }
  if (c.here) { const n = { pron: c.here, adjs: [] }; if (moving) c.goals.push(n); else c.pps.push({ p: 'in', np: n }); c.here = null; }
  return c;
}

// ================================================================== 4. writing Ringa
const MASS_R = new Set(['vata', 'kafe', 'cha', 'meruku', 'sapu', 'pan', 'rizu', 'meso', 'suka', 'sara', 'vina', 'arukoru', 'muzika', 'mone', 'eretiri', 'regen', 'sunegu', 'ribu', 'hara']);
function renderAdj(a) {
  const deg = a.as ? ['samu', ...a.deg] : a.deg;
  return [...(a.too ? ['mera'] : []), ...deg, a.r].join(' ') + (a.too ? ' dan genu' : '');
}
const isHeavy = n => !!n && (!!n.rel || n.conj && n.conj.list.some(isHeavy) || n.poss && isHeavy(n.poss));
function npR(n) {
  if (!n) return '';
  let s;
  const adjs = (n.adjs || []).map(renderAdj);
  if (n.raw) s = [n.raw, ...adjs].join(' ');
  else if (n.samu) s = 'samu ' + npR(n.samu);
  else if (n.pp) s = n.pp.p === 'time' ? npR(n.pp.np) : n.pp.p === 'omu' && !has('omu') ? npR(n.pp.np) : n.pp.p + ' ' + npR(n.pp.np);
  else if (n.pron) s = n.isPoss ? 'dato' : [n.pron, ...adjs].join(' ');
  else {
    const ju = n.pl && !n.num && !n.det && !n.name && !n.unk && !MASS_R.has(n.noun) && n.noun && !n.isVerb;
    const words = [n.dem, n.det, n.num];
    if (n.noun) words.push((ju ? 'ju' : '') + n.noun);
    words.push(...adjs);
    if (n.after) words.push(n.after);
    s = words.filter(Boolean).join(' ');
    if (n.lead) s = renderAdj(n.lead) + ' ' + s;
    if (n.pp && n.isVerb) s = s;
  }
  if (n.too) s += ' dan genu';
  if (n.than) s += ' dan ' + npR(n.than);
  if (n.poss) s += ' de ' + npR(n.poss);
  if (n.rel) s = clauseR(n.rel, { rel: true }) + ' dato ' + s;
  if (n.not) s = NESTED ? 'nyu' + npR(n.not) + ' aba ' + s : npR(n.not) + ' aba, ' + s;
  if (n.only) s += ' aren';
  if (n.conj) s = [s, ...n.conj.list.map(npR)].join(' ' + n.conj.op + ' ');
  return s;
}
const isPlaceR = p => p === 'in' || PLACE_ADV[p] || isPrepR(p);
function ppR({ p, np, clause }) {
  if (clause) {
    if (NESTED) return p + ' ' + factR(clause) + ' tema';
    if (p === 'poru' && !clause.subj && clause.verbs.length === 1 && !clause.neg && !clause.goals.length && !clause.pps.length) return p + ' ' + npR({ noun: clause.verbs[0], adjs: [], isVerb: true, poss: clause.obj });   // to learn Ringa = for learning of Ringa
    return p + ' ' + factR(clause);
  }
  const pr = np.isVerb && np.pp ? ppR(np.pp) + ' ' : '';
  if (p === 'in') { const s = npR(np); return np.rel ? s.replace(/ dato (\S+)$|^/, (m, a) => a ? ' dato in-' + a : m) : 'in-' + s; }
  if (p === 'bi') return pr + npR(np) + ' bi';
  if (p === 'na') return npR(np) + ' na';
  if (p === 'omu' && !has('omu')) return npR(np) + ' tema';
  return p + ' ' + pr + npR(np);
}
// A clause as Ringa words. Order: time, place, object, subject, goal, means, how, verb.
// a sentence used as a noun: "(that) he will come" (see NESTED above)
const ASIDE = [];
function factR(c, ask) {
  const s = clauseR(c, { embedded: true }) + (ask ? ' kue' : '');
  if (NESTED) return s + ' dato';
  ASIDE.push(cap(s) + (ask ? '?' : '.')); return 'dato';
}
function clauseR(c, o = {}) {
  if (c.fragment && c.subj && !c.verbs.length && !c.pred && !c.isBe) c = { ...c, subj: null, pred: c.subj, fragAlso: c.also };
  const lead = [], mid = [], tail = [];
  if (c.purpose && (c.purposeFirst || !MOTION.has(c.verbs[c.verbs.length - 1]))) {     // I work to eat = Poru eda, mi su roba
    const q = c.purpose, bare = q.verbs.length === 1 && !q.obj && !q.goals.length && !q.pps.length && !q.neg;
    c = { ...c, purpose: null, pps: [{ p: 'poru', ...(bare ? { np: { noun: q.verbs[0], adjs: [], isVerb: true } } : { clause: q }) }, ...(c.pps || [])] };
  }
  for (const t of c.times || []) { const s = npR(t); lead.push(s + (!t.raw && !t.num && !t.dem && !t.det && !o.rel ? ' tema,' : !o.rel && (c.pps || []).some(x => x.p !== 'bi' && x.p !== 'na') ? ',' : '')); }
  if (c.wh && c.wh.r && c.wh.r !== 'wara' && c.wh.r !== 'hu') lead.push(c.wh.r);
  if (c.purpose) mid.push(clauseR(c.purpose, { purpose: true }) + ' na' + ((c.obj || c.goals.length) ? ',' : ''));
  const hasMore = c.subj || c.obj;
  // "the cat is in the house" says where a known thing is; "there is a cat in the house" starts with the place (grammar §1.4)
  const known = c.isBe && !c.there && !o.rel && c.subj && c.verbs.length === 1 && c.verbs[0] === 'esuta' && !c.wh;
  const near = [];
  for (const x of c.pps || []) if (known && !x.time && !x.clause) near.push(ppR(x)); else if (x.p !== 'bi' && x.p !== 'na' || x.p === 'bi' && isHeavy(x.np)) lead.push(ppR(x) + (hasMore && !o.rel ? ',' : ''));
  const P1 = [], subj = c.subj ? npR(c.subj) : '';
  const role = (n, mark) => { const s = npR(n); return n.also ? s + ' anka' : s + ' ' + mark; };
  if (c.also && c.subj && !c.subj.rel) c.subj.also = true;
  let obj = '';
  if (c.rawObj) obj = c.rawObj + ' obu';
  else if (c.comp) obj = factR(c.comp, c.comp.askd) + ' obu';
  else if (c.obj) obj = role(c.obj, 'obu');
  let sbj = c.subjClause ? factR(c.subjClause) + ' su' : c.subj ? role(c.subj, 'su') : '';
  // a long subject goes first, so its own words are not mistaken for the sentence's
  const parts = c.subj && isHeavy(c.subj) && obj ? [sbj, obj] : [obj, sbj];
  if (c.kauza) lead.unshift(clauseR(c.kauza, { embedded: true }) + ' kauza,');
  const put = parts.filter(Boolean);
  const purposeInside = c.purpose && !(c.obj || c.goals.length || c.comp);
  if (purposeInside) {        // Kafe obu mi su dirinka na va
    const q = c.purpose, qo = q.obj ? npR(q.obj) + ' obu' : '';
    const x = clauseR({ ...q, obj: null }, { purpose: true });
    P1.push(qo, ...put, x + ' na');
  } else P1.push(...mid, ...put);
  for (const g of c.goals || []) P1.push(npR(g) + ' na');
  for (const x of c.pps || []) if (x.p === 'bi') isHeavy(x.np) || P1.push(ppR(x)); else if (x.p === 'na') P1.push(ppR(x));
  if (c.also && !(c.subj && c.subj.also)) { if (obj) { const k = P1.indexOf(obj); if (k >= 0) P1[k] = obj.replace(/ obu$/, ' anka'); } else tail.push('anka'); }
  if (c.wh && c.wh.r === 'wara') P1.push(c.verbs.some(r => MOTION.has(r)) ? 'wara na' : 'wara');
  if (c.wh && c.wh.r === 'hu') P1.push('hu');
  if (c.wh && c.wh.advq) P1.push(c.wh.advq);
  const prefix = (c.neg ? 'nyu' : '') + (o.purpose ? '' : c.tense);
  const pre = s => { const u = s.match(/^«/); return u ? (prefix ? prefix + s : s) : prefix + s; };
  const adv = (c.adv || []).slice();
  const front = adv.filter(a => a === 'mogu' || a === 'dane'), manner = adv.filter(a => a !== 'mogu' && a !== 'dane');
  if (c.verbs && c.verbs.length) {
    P1.push(...near, ...manner);
    const chain = c.verbs.slice(); chain[0] = pre(chain[0]); if (c.neg2 && chain.length > 1) chain[1] = 'nyu' + chain[1];
    if (c.before) chain.splice(chain.length - 1, 0, c.before.r ? renderAdj(c.before) : npR(c.before));
    P1.push(chain.join(' '));
    for (const [op, r] of c.ser || []) P1.push(op + ' ' + r);
  } else if (c.pred) {
    P1.push(...manner);
    let p = c.pred.adjs && !c.pred.noun && !c.pred.pron && !c.pred.raw ? c.pred.adjs.map(renderAdj).join(' e ') : npR(c.pred);
    const than = c.than || c.asThan;
    if (than) p += ' dan ' + npR(than);
    if (c.samuNP) p = 'samu ' + npR(c.samuNP);
    if (c.fromNP) p += ' fon ' + npR(c.fromNP);
    // grammar §5.1: a description takes NEG-TENSE on its first word (Kato su nyuguroto)
    if (prefix && c.pred.rel) { const s = clauseR(c.pred.rel, { rel: true }) + ' dato '; p = s + prefix + p.slice(s.length); } else if (prefix) p = prefix + p;
    P1.push(p);
  } else P1.push(...manner);
  if (c.than && !c.pred) P1.push('dan ' + npR(c.than));
  if (c.please && !o.embedded && !o.rel) tail.push('po');
  if (c.topic) front.unshift(npR(c.topic) + ' tema,');
  return [...front, ...lead, ...P1, ...tail].filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/,$/, '').trim();
}

// ---- sentences
const SETS = {      // whole phrases with their own Ringa form
  'good morning': 'mogen gudo', 'good night': 'nota gudo', 'good evening': 'aben gudo', 'good day': 'dagu gudo', 'good afternoon': 'dagu gudo', 'see you': 'chao', 'see you later': 'chao', 'see you soon': 'chao', 'see you tomorrow': 'imogen ya',
  'please': 'po', 'thank you': 'gurashi', 'thank you very much': 'sere gurashi', 'thanks a lot': 'sere gurashi', 'you are welcome': 'verukon', 'me too': 'mi anka', 'me neither': 'mi anka', 'you too': 'tu anka', 'excuse me': 'padon', 'how is it done': 'hu maka kue', 'how is it made': 'hu maka kue', 'i am sorry': 'padon', 'all right': 'oke',
  'how are you': 'tu su hu kue', 'how are you doing': 'tu su hu kue', 'how is it going': 'tu su hu kue', 'how do you do': 'tu su hu kue', 'what is up': 'tu su hu kue', 'what time is it': 'ora su wato kue', 'what is the time': 'ora su wato kue',
  'nice to meet you': 'mi su gurado', 'pleased to meet you': 'mi su gurado', 'never mind': 'nyusorugu', 'no problem': 'oke', 'happy birthday': 'dagu gurado', 'congratulations': 'buravo', 'well done': 'buravo', 'i do not know': 'mi su nyukena', 'of course': 'ya', 'help': 'herupu po', 'good luck': 'guruku gudo', 'happy new year': 'anyo nova gurado', 'shut up': 'sira', 'be quiet': 'sira', 'have a nice day': 'dagu gudo', 'cheers': null, 'be careful': 'gefaru obu guke', 'watch out': 'gefaru obu guke', 'sleep well': 'gudo doma',
};
function enToRinga(text) {
  const notes = new Set(), unknown = new Set();
  const tr = (s, said) => { const x = enToRinga(s); if (said) { if (!/ (su|tema) (?:\S+ )*\S+[.!?]?$/.test(x.ringa) || / obu /.test(x.ringa)) return ''; x.ringa = 'obu ' + (s.match(/^[A-Z]/) && !/^(The|A|An|My|Your|His|Her|Our|Their|He|She|They|I|We) /.test(s) ? x.ringa : uncap(x.ringa)); } x.notes.forEach(n => notes.add(n)); x.unknown.forEach(n => unknown.add(n)); return x.ringa; };
  const quoted = withQuotes(String(text), tr) ?? withColon(String(text), tr);
  if (quoted !== null) return { ringa: quoted, notes: [...notes], unknown: [...unknown] };
  const ringa = String(text).split(/\n/).map(line => {
    const words = line.match(/\b\p{L}{4,}/gu) || [];
    const title = words.length > 2 && words.filter(w => /^\p{Lu}/u.test(w)).length / words.length > 0.7;   // every word capitalized: not names
    line = line.replace(/\b(Mr|Mrs|Ms|Dr)\./g, '$1').replace(/\.{2,}|…/g, '.');
    return (line.match(/(?:[^.!?]|[.!?](?=\S)(?![.!?"”'’]))+[.!?]*["”'’)]*/g) || []).map(s => s.trim()).filter(s => /[\p{L}\d]/u.test(s)).map(s => {
      const m = s.match(/[.!?]+["”'’)]*$/);
      const end = m ? (m[0].includes('?') ? '?' : m[0][0]) : '';
      return sentenceR(enTokens(m ? s.slice(0, -m[0].length) : s), end, { notes, unknown, title });
    }).filter(Boolean).join(' ');
  }).join('\n').trim();
  for (const m of ringa.matchAll(/«([^»]+)»/g)) if (![...unknown].some(u => u.toLowerCase() === m[1].toLowerCase()) && !unknown.size) unknown.add(m[1]);
  return { ringa, notes: [...notes], unknown: [...unknown] };
}
const joinW = toks => toks.map(t => t.w).join(' ');
function sentenceR(toks, end, env) {
  const pre = [];
  // interjections at the start stand alone: "Hello!", "Yes, ..."
  while (toks.length) {
    const w = toks[0].w;
    if (w === ',') { toks.shift(); continue; }
    if (w === 'thank' && toks[1] && toks[1].w === 'you') { const much = toks[2] && toks[2].w === 'very' && toks[3] && toks[3].w === 'much'; pre.push(much ? 'sere gurashi' : 'gurashi'); toks.splice(0, much ? 4 : 2); continue; }
    if (w === 'good' && toks[1] && SETS[w + ' ' + toks[1].w] && toks.length > 2) { pre.push(SETS[w + ' ' + toks[1].w]); toks.splice(0, 2); continue; }
    if (w === 'welcome' && toks[1] && toks[1].w === 'to' && toks.length > 2) { const P = { t: mergePhrases(toks.slice(2)), i: 0, ...env }, n = parseNP(P); if (n) { pre.push(npR(n) + ' na verukon'); toks = P.t.slice(P.i); continue; } }
    if (Object.hasOwn(EN.interj, w) && !(w === 'no' && toks[1] && toks[1].w !== ',') && !(w === 'welcome' && toks[1] && toks[1].w === 'to' && false)) { pre.push(EN.interj[w]); toks.shift(); continue; }
    if (w === 'well' && toks[1] && toks[1].w === ',') { toks.splice(0, 2); continue; }
    break;
  }
  let body = '', aside = '';
  // "Excuse me, where ...", "I'm sorry, I don't ...": the set phrase stands alone
  const comma = toks.findIndex(t => t.w === ',');
  if (comma > 0 && toks.length > comma + 1) { const k = joinW(toks.slice(0, comma)); if (Object.hasOwn(SETS, k) && SETS[k] && !/kue$/.test(SETS[k])) { pre.push(SETS[k]); toks.splice(0, comma + 1); } }
  const yesNo = pre.length && /^(ya|nei)$/.test(pre[pre.length - 1]);
  if (yesNo && joinW(toks) === 'please') { pre.push(pre.pop() + ' po'); toks = []; }
  if (yesNo && toks.length <= 3 && toks.length > 1 && Object.hasOwn(EN.pron, toks[0].w) && toks.slice(1).every(t => isAux(t) || EN.neg.has(t.w))) toks = [];      // Yes, I do.
  if (pre.length && toks.length > 1 && toks[0].w === 'for' && /gurashi$/.test(pre[pre.length - 1])) {                        // thank you for ...
    const P = { t: mergePhrases(toks.slice(1)), i: 0, ...env }, ing = verbForm(at(P), 'ing') && !cand(at(P), 'n'), n = ing ? parseGerund(P) : parseNP(P);
    if (n) { pre.push(pre.pop() + ' poru ' + npR(n)); toks = P.t.slice(P.i); }
  }
  if (toks[0] && toks[0].w === 'what' && toks[1] && ['a', 'an'].includes(toks[1].w) && end !== '?') toks.shift();            // What a day!
  if (toks[0] && toks[0].w === 'how' && toks.length === 2 && end !== '?' && cand(toks[1], 'adj')) toks[0] = { w: 'very', o: 'very' };
  let tag = false, please = false;
  for (;;) {                                                  // "..., right?"  "..., please"
    const n = toks.length, z = toks[n - 1], y = toks[n - 2];
    if (n > 2 && y.w === ',' && ['right', 'correct', 'yes', 'no', 'eh', 'huh'].includes(z.w) && end === '?') { tag = true; toks.splice(n - 2); continue; }
    if (n > 1 && z.w === 'please') { please = true; toks.splice(y.w === ',' ? n - 2 : n - 1); continue; }
    break;
  }
  let post = '';                                             // I'm fine, thank you.
  { const k = toks.length - 2; if (k > 1 && toks[k].w === 'thank' && toks[k + 1].w === 'you' && toks[k - 1].w === ',') { post = 'gurashi'; toks.splice(k - 1); } else if (k > 0 && toks[k + 1].w === 'thanks' && toks[k].w === ',') { post = 'gurashi'; toks.splice(k); } }
  if (toks.length === 0 && post) { pre.push(post); post = ''; }
  const all = joinW(toks);
  if (Object.hasOwn(SETS, all) && SETS[all]) body = SETS[all];
  else if (toks.length) {
    const P = { t: mergePhrases(weather(toks)), i: 0, ...env, q: end === '?' };
    ASIDE.length = 0;
    body = joinClausesR(P, end === '?');
    if (please && body && !/\bpo$/.test(body)) body += ' po';
    if (tag && body && !/\bya$/.test(body)) body += ' ya';
    if (ASIDE.length) { env.notes.add('Ringa has no rule yet for a sentence inside a sentence. The inner one comes first, and dato (that) points back to it.'); aside = ASIDE.join(' ') + ' '; ASIDE.length = 0; }
    if (P.lets && end !== '?') end = '!';
  }
  const parts = [];
  const q = end === '?';
  if (pre.length) parts.push(cap(pre.join(', ')) + (body ? ',' : end || (pre.length ? '!' : '')));
  if (body) {
    const tagged = /\b(kue|ya)$/.test(body);
    parts.push(aside + (pre.length && !aside ? body : capBody(body)) + (q && !tagged ? ' kue' : '') + (end || '.'));
  }
  if (post) parts.push('Gurashi!');
  return parts.join(' ');
}
const capBody = s => cap(s);
const uncap = s => /^«/.test(s) ? s : s.replace(/^[A-Z](?=[a-z])/, m => m.toLowerCase());
// A sentence is one or more clauses: because, if, when, but, so, and
function joinClausesR(P, isQ) {
  const out = [];        // [{ s: words, link }]
  let prevSubj = null, guard = 0, result = '';
  const add = (s, how) => { if (!s) return; result = !result ? s : how === 'dot' ? result + '. ' + cap(s) : result + ' ' + s; };
  while (at(P) && guard++ < 30) {
    const t = at(P), w = t.merged ? '\0' : t.w;
    if (w === ',') { P.i++; continue; }
    if (w === 'and' && result) { P.i++; if (isW(P, 0, 'then')) { P.i++; P.then = true; } continue; }
    if (w === 'and') { P.i++; if (P.i === 1 && P.t.length > 2) { const c0 = nextClause(P, prevSubj); if (c0) { result = 'e ' + clauseR(c0); prevSubj = c0.subj; } } continue; }
    if (w === 'so' && !result && P.i === 0 && !degreeOf(P) && !isW(P, 1, 'that') && P.t.length > 2 && has('darumu')) { P.i++; const c0 = nextClause(P, prevSubj); if (c0) { result = 'darumu ' + clauseR(c0); prevSubj = c0.subj; } continue; }
    if (w === 'then' && result) { P.i++; P.then = true; continue; }
    // the more you work, the more you learn = if you work more, you learn more
    if (w === 'the' && !result && theMore(P, 0)) {
      const cut = P.t.findIndex((x, k) => k > P.i && x.w === ',' && theMore(P, k + 1 - P.i));
      if (cut > 0) { const half = (f, t) => { const X = P.t.slice(f, t), adj = parseAdj({ ...P, t: X, i: 1 }); const c = parseClause({ ...P, t: X.slice(2), i: 0 }); if (c) { if (c.isBe && !c.pred) c.pred = { adjs: [adj || { r: 'mera', deg: [] }] }; else c.adv.push(adj ? renderAdj(adj) : 'mera'); } return c; };
        const x = half(P.i, cut), y = half(cut + 1, P.t.length); if (x && y) { P.i = P.t.length; result = clauseR(x) + ' aga, ' + clauseR(y); continue; } }
    }
    if (w === 'or' && result) { P.i++; const c = nextClause(P, prevSubj); if (c) { result += ' o ' + clauseR(c); } continue; }
    if (w === 'but' || w === 'though' || w === 'although') {
      P.i++;
      if (w !== 'but') {                        // although = "also if": clause + aga anka
        const sub = parseClause(P, { inSub: true, embedded: true }); if (!sub) continue;
        const even = w === 'although' && P.even; P.even = false;
        if (!NESTED && !even) { const m = result ? null : nextClause(P, sub.subj); if (result) add('aba ' + clauseR(sub), 'dot'); else { result = clauseR(sub) + (m ? '. Aba ' + clauseR(m) : ''); prevSubj = m && m.subj; } continue; }
        const s = clauseR(sub) + ' aga' + (NESTED ? ' anka' : '');
        if (result) result = s + ', ' + uncap(result);
        else { const m = nextClause(P, sub.subj); result = s + (m ? ', ' + clauseR(m) : ''); prevSubj = m && m.subj; }
        continue;
      }
      const s = shortReply(P); if (s) { add('aba ' + s, 'dot'); continue; }
      const c = nextClause(P, prevSubj); if (c) { add('aba ' + clauseR(c), 'dot'); prevSubj = c.subj || prevSubj; }
      continue;
    }
    if (w === 'so' && isW(P, 1, 'that') && result) { P.i += 2; const c = nextClause(P, null); if (c) result = ppR({ p: 'poru', clause: c }) + ', ' + uncap(result); continue; }
    if (w === 'so' && result && !cand(at(P, 1), 'adj')) { P.i++; if (isW(P, 0, 'that')) P.i++; const c = nextClause(P, prevSubj); if (c) { result += ', darumu ' + clauseR(c); prevSubj = c.subj || prevSubj; } continue; }
    if (w === 'because' && isW(P, 1, 'of')) { P.i += 2; const n = parseNP(P); if (n) { const s = npR(n) + (NESTED ? ' kauza' : ' su esuta kauza'); if (result) result = s + ', ' + uncap(result); else { const m = nextClause(P, null); result = s + (m ? ', ' + clauseR(m) : ''); } } continue; }
    if (w === 'even' && isW(P, 1, 'if', 'though')) { P.i++; P.even = isW(P, 0, 'if'); P.t[P.i] = { ...P.t[P.i], w: 'although' }; continue; }
    if (Object.hasOwn(EN.sub, w) && !(w === 'when' && isQ && !result && isAux(at(P, 1))) && !(w === 'as' && !startsClauseAt(P, 1))) {
      P.i++;
      const sub = parseClause(P, { inSub: true, embedded: w === 'if' ? false : true });
      if (!sub) continue;
      if (sub.would) { sub.tense = ''; }
      if (w === 'unless') sub.neg = !sub.neg;
      const s = clauseR(sub) + ' ' + EN.sub[w];
      if (result) { const k = result.lastIndexOf('. '); const head = k >= 0 ? result.slice(0, k + 2) : '', main = k >= 0 ? result.slice(k + 2) : result; result = head + (head ? cap(s) : s) + ', ' + uncap(main); prevSubj = prevSubj || sub.subj; }
      else { if (isW(P, 0, ',')) P.i++; if (isW(P, 0, 'then')) P.i++; const m = nextClause(P, sub.subj, w === 'if' ? 'if' : 'when'); result = s + (m ? ', ' + clauseR(m) : ''); prevSubj = m ? m.subj || sub.subj : sub.subj; }
      continue;
    }
    const c = nextClause(P, prevSubj);
    if (c && c.hold) continue;
    if (!c) {                                   // a word that fits nowhere is kept, never dropped in silence
      const x = at(P); if (!x) break; P.i++;
      const k = classify(x).c[0];
      if (!k && !['the', 'a', 'an', 'that', 'to', 'of', 'do', 'does'].includes(x.w) && !isUnknown(x)) P.notes.add(`Left out: “${x.o}”.`);
      if (k) add(k.r); else if (EN.wh[x.w]) add(EN.wh[x.w]); else if (EN.pron[x.w]) add(EN.pron[x.w]); else if (isUnknown(x)) { P.unknown.add(x.w); add('«' + x.o + '»'); }
      continue;
    }
    // Not coffee but tea
    let s = clauseR(c);
    if (P.then) { P.then = false; result += ', dane ' + s; prevSubj = c.subj || prevSubj; continue; }
    if (c.tag) s += ' ya';
    if (c.wasPassive) P.notes.add('Ringa has no passive: “it was done” is said as “someone did it”, with eman (someone).');
    add(s, 'dot');
    prevSubj = c.subj || prevSubj;
  }
  return result;
}
const theMore = (P, k) => isW(P, k, 'the') && at(P, k + 1) && (at(P, k + 1).w === 'more' || (cand(at(P, k + 1), 'adj') || {}).infl === 'comp');
const startsClauseAt = (P, k) => startsClause({ ...P, i: P.i + k });
function shortReply(P) {                         // "..., not a teacher" / "but not today"
  return null;
}
// The next clause; "and bought bread" takes the subject of the clause before it
function nextClause(P, prevSubj, afterIf) {
  const s = P.i;
  const cmd = isW(P, 0, 'be') && isW(P, -1, ',') || afterIf && verbForm(at(P), '') && !isAux(at(P)) && !startsNP(at(P)) && !cand(at(P), 'n') || afterIf && verbForm(at(P), '') && startsNP(at(P, 1));
  if (prevSubj && !cmd && at(P) && (verbForm(at(P)) && !startsNP(at(P)) || isAux(at(P))) && !(cand(at(P), 'n') && finite(at(P, 1))) && !(isAux(at(P)) && at(P, 1) && Object.hasOwn(EN.pron, at(P, 1).w))) {
    const c = newClause(); c.subj = again(prevSubj);
    const inf = verbForm(at(P)); if (parseVerbGroup(P, c, null) !== false) { if (inf && inf.infl === '' && P.lastTense) c.tense = c.tense || P.lastTense; return finishClause(c); }
    P.i = s;
  }
  if (isW(P, 0, 'not')) {                        // "he is a doctor, not a teacher"
    P.i++; const c = newClause(); const p = parsePredicate(P, c); c.neg = true; if (p && (c.pred || c.verbs.length)) { c.subj = prevSubj ? again(prevSubj) : null; return finishClause(c); } P.i = s + 1; return null;
  }
  const c = parseClause(P, {});
  if (c && (c.lets || c.mood === 'imp' && !c.verbs.length)) P.lets = true;
  if (c) { P.lastTense = c.tense; if (afterIf === 'if' && c.verbs[0] === 'kan' && c.tense === 'zo') c.tense = 'zi'; }
  if (P.i === s) return null;
  if (c && !c.hold && P.pending) { c.times.unshift(...P.pending.times); c.adv.unshift(...P.pending.adv); P.pending = null; }
  const p0 = P.prevC;                             // "..., but dogs can't": the verb is understood
  if (c && p0 && c.subj && !c.pred && !c.obj && !c.pps.length && (c.fragment || c.endAux) && (!c.verbs.length && !c.isBe || c.verbs.length === 1 && c.verbs[0] === 'kan') && p0.verbs.length) { c.verbs = c.verbs.length ? c.verbs.concat(p0.verbs.filter(x => x !== 'kan')) : p0.verbs.slice(); c.obj = c.obj || (p0.obj ? again(p0.obj) : null); c.goals = p0.goals; c.tense = c.tense || p0.tense; c.fragment = false; }
  if (c && (c.verbs.length || c.pred)) P.prevC = c;
  return c;
}
// Say the subject again: a pronoun stays, a person becomes onu, anything else is repeated
function again(n) {
  if (n.pron && !n.poss || n.raw) return { ...n, rel: null, also: false };
  if (n.conj) return { pron: 'juonu', adjs: [] };
  const sex = { meida: 'ona', fura: 'ona', mama: 'ona', kinda: 'ona', buruda: 'ona', guranda: 'ona', oma: 'ona', yungen: 'ono', man: 'ono', papa: 'ono', kindo: 'ono', burudo: 'ono', gurando: 'ono', opa: 'ono' }[n.noun];
  if (sex) return { pron: (n.pl || n.many ? 'ju' : '') + sex, adjs: [] };
  if (n.noun === 'rudu') return { pron: 'juonu', adjs: [] };
  if (n.name || n.noun && isAnimate(n.noun) && (byRinga[n.noun] || [{}])[0].s !== 'Animals') return { pron: n.pl || n.many ? 'juonu' : 'onu', adjs: [] };
  return { ...n, rel: null, adjs: [], also: false };
}

// ================================================================== 5. reading Ringa
// Split a Ringa word into prefixes, root and dictionary entries.
function analyze(word) {
  const w = word.toLowerCase().replace(/[^a-z'-]/g, '');
  const res = { w: word, root: w, pre: [], suf: '', entries: [], loc: false, func: null, num: null };
  if (!w) return res;
  if (FUNC[w]) { res.func = FUNC[w]; res.entries = byRinga[w] || []; return res; }
  const num = parseRingaNumber(w); if (num !== null && !byRinga[w]?.some(e => e.p !== 'num')) { res.num = num; res.entries = byRinga[w] || []; return res; }
  if (byRinga[w]) { res.entries = byRinga[w]; return res; }
  let rest = w;
  if (/^in-/.test(rest)) {
    res.loc = true; rest = rest.slice(3);
    if (FUNC[rest]) { res.root = rest; res.func = FUNC[rest]; res.entries = byRinga[rest]; return res; }
    const k = parseRingaNumber(rest); if (k !== null) { res.root = rest; res.num = k; return res; }
  }
  if (rest.endsWith('esu') && (parseRingaNumber(rest.slice(0, -3)) !== null)) { res.suf = 'esu'; res.num = parseRingaNumber(rest.slice(0, -3)); res.root = rest; return res; }
  const tryRoot = (r, pres) => {
    if (byRinga[r]) { res.root = r; res.pre = pres; res.entries = byRinga[r]; return true; }
    const k = pres.length ? parseRingaNumber(r) : null;
    if (k !== null) { res.root = r; res.pre = pres; res.num = k; return true; }
    return false;
  };
  const steps = [];
  for (const a of ['', 'nyu']) for (const b of ['', 'zo', 'zi', 'ju']) {
    if ((a + b) && rest.startsWith(a + b)) steps.push([rest.slice((a + b).length), [a, b].filter(Boolean)]);
  }
  if (tryRoot(rest, [])) return res;
  steps.sort((x, y) => x[0].length - y[0].length);
  for (const [r, pres] of steps.reverse()) if (r && tryRoot(r, pres)) return res;
  // NOUN-ji (grammar §6.2), with the description prefixes in front: nyu-natura-ji
  if (rest.length > 2 && rest.endsWith('ji')) {
    const sub = analyze(rest.slice(0, -2));
    const noun = sub.entries.find(e => posList(e.p).some(p => p === 'n' || p === 'v'));
    if (noun && !sub.loc && !sub.pre.includes('ju')) {
      res.root = sub.root; res.pre = sub.pre; res.entries = sub.entries; res.suf = 'ji'; res.noun = noun;
      return res;
    }
  }
  res.root = rest;
  return res;
}
const senseEntry = (a, p) => a.entries.find(x => posList(x.p)[0] === p) || a.entries.find(x => x.p !== 'gram') || a.entries[0];
function relGloss(a, attributive) {    // English for a NOUN-ji word: musical; else "child" before a noun, "child-related" alone
  const n = senses(a.noun.m)[0] || a.noun.m;
  return relEnglish(a.root) || (attributive ? { adjunct: n } : n + '-related');
}
function isKnown(t) { const a = analyze(t); return !!(a.func || a.num !== null || a.entries.length); }
function parseRingaNumber(w) {
  const k = NUM_R.indexOf(w); if (k > 0) return k;
  if (w === 'nuro') return 0; if (w === 'sento') return 100; if (w === 'kiro') return 1000; if (w === 'miriyon') return 1000000;
  if (!/-/.test(w)) return null;
  let total = 0, cur = 0, group = 0;
  for (const p of w.split('-')) {
    const n = NUM_R.indexOf(p);
    if (p === 'deka') { group += (cur || 1) * 10; cur = 0; }
    else if (n > 0) cur = n;
    else if (p === 'sento') { group += (cur || 1) * 100; cur = 0; }
    else if (p === 'kiro' || p === 'miriyon') { total += (group + cur || 1) * (p === 'kiro' ? 1000 : 1000000); cur = 0; group = 0; }
    else return null;
  }
  return total + group + cur;
}
function posOf(a) {
  if (a.clause) return 'that';
  if (a.func) return a.func.p;
  if (a.num !== null && a.num !== undefined) return a.suf === 'esu' ? 'adj' : 'num';
  if (a.suf === 'ji') return 'adj';
  if (a.w && a.w.startsWith('«')) return 'n';
  const e = a.entries.find(x => x.p !== 'gram') || a.entries[0];
  return e ? posList(e.p)[0] : '?';
}
const canBeVerb = a => !a.comma && !a.func && a.suf !== 'ji' && a.entries.some(e => posList(e.p)[0] === 'v');
const ROLE = { su: 'subj', obu: 'obj', tema: 'topic', na: 'goal', bi: 'goal', anka: 'also' };
const PRON_EN = { mi: ['I', 'me', 'my', '1s', 'mine'], tu: ['you', 'you', 'your', '2', 'yours'], onu: ['they', 'them', 'their', '3p', 'theirs'],
  ono: ['he', 'him', 'his', '3s', 'his'], ona: ['she', 'her', 'her', '3s', 'hers'], eto: ['it', 'it', 'its', '3s', 'its'], jumi: ['we', 'us', 'our', '1p', 'ours'],
  jutu: ['you', 'you', 'your', '2', 'yours'], juonu: ['they', 'them', 'their', '3p', 'theirs'], juono: ['they', 'them', 'their', '3p', 'theirs'], jueto: ['they', 'them', 'their', '3p', 'theirs'],
  juona: ['they', 'them', 'their', '3p', 'theirs'], dito: ['this', 'this', null, '3s'], dato: ['that', 'that', null, '3s'], jusebi: ['ourselves', 'ourselves', 'our own', '3p'],
  wato: ['what', 'what', null, '3s'], wi: ['who', 'who', 'whose', '3s'], eman: ['someone', 'someone', "someone's", '3s'], niman: ['nobody', 'nobody', "nobody's", '3s'],
  etova: ['something', 'something', null, '3s'], nihitsu: ['nothing', 'nothing', null, '3s'], sebi: ['self', 'self', 'own', '3s'], wara: ['where', 'where', null, '3s'] };
const pronKey = a => { const k = (a.pre.includes('ju') ? 'ju' : '') + a.root; return PRON_EN[k] ? k : PRON_EN[a.root] ? a.root : null; };
const isPronR = a => !a.clause && !a.loc && !!pronKey(a) && !['dito', 'dato', 'wato', 'wara'].includes(a.root) && !a.pre.includes('nyu');
const DEG_R = new Set(['mera', 'masima', 'minda', 'sere', 'genu', 'fasuto', 'gantsu', 'virukin', 'samu', 'hu']);

const readC = () => ({ subj: null, obj: null, topic: null, goals: [], instr: [], pps: [], times: [], wh: [], adv: [], verbs: [], ser: [], pred: null, than: null, purpose: null, also: null, bare: [] });

// Read one clause. toks: analyzed words (see analyze) and { comma: true }.
// Phrases close at their particle; the word with no particle is the verb (grammar §1.2).
function readClause(toks, env) {
  const U = [];                 // the parts found so far: { k: kind, words | verbs | r }
  let cur = [], prep = null;
  const flags = {};
  const push = u => { U.push(u); return u; };
  const mark = (ws, role) => { for (const w of ws) { if (w.clause) continue; w.role = role; } };
  const closePrep = () => {     // a preposition takes the first noun phrase after it
    if (!prep) return false;
    const groups = splitBare(cur);
    if (!groups.length) { if (prep.a) push({ k: 'adv', r: prep.r, a: prep.a }); prep = null; return false; }
    push({ k: 'pp', p: prep.r, words: groups[0] }); mark(groups[0], 'goal'); if (prep.a) prep.a.role = 'goal';
    cur = groups.slice(1).flat(); prep = null; return true;
  };
  const flush = () => {
    closePrep();
    if (cur.length) { push({ k: 'bare', words: cur }); cur = []; }
  };
  const T = toks;
  const adjFirst = () => {      // guroto kato: the adjective follows its noun
    const k = cur.findIndex(x => posOf(x) !== 'adj' && !DEG_R.has(x.root));
    if (k > 0 && posOf(cur[k]) === 'n' && cur.slice(0, k).every(x => !x.pre.length) && !U.some(u => u.k === 'np' || u.k === 'verb') && !isTimeWords([cur[k]]) && !(cur[0].root === 'mera' && k === 1)&& cur.slice(0, k).some(x => posOf(x) === 'adj')) { const A = cur.splice(0, k); cur.splice(1, 0, ...A); env.notes.add(`An adjective follows its noun: ${cur[0].w.toLowerCase()} ${A.map(x => x.w.toLowerCase()).join(' ')}.`); }
  };
  const nextReal = i => { let k = i + 1; while (T[k] && T[k].comma) k++; return T[k]; };
  const isPart = a => !!a && !!a.func && ['su', 'obu', 'tema', 'de', 'bi', 'anka'].includes(a.root) && !a.loc;
  for (let i = 0; i < T.length; i++) {
    const a = T[i], nx = T[i + 1], r = a.root;
    if (a.comma) { if (cur.length || prep) { if (prep) { closePrep(); } if (cur.length) flush(); } if (U.length) U[U.length - 1].comma = true; continue; }
    const plain = a.func && !a.loc && !a.pre.length;
    if (plain && r === 'kue') { flags.q = true; a.role = 'part'; continue; }
    if (plain && r === 'po') { flags.please = true; a.role = 'part'; continue; }
    if (plain && r === 'ya' && !nx) { flags.tag = true; a.role = 'part'; continue; }
    // "that" after a finished clause: [clause] dato NOUN, or [sentence] dato + particle
    if (plain && r === 'dato' && attaches(U, cur, prep, nx, T.slice(i))) {
      flush();
      const wantNoun = nx && !nx.comma && !isPart(nx) && nx.root !== 'na';
      const span = takeSpan(U, wantNoun, nx, T.slice(i + 1));
      const c = assemble(span, { q: flags.q }, env); flags.q = false;
      a.role = 'part';
      cur = [{ clause: c, rel: wantNoun, w: 'dato', root: 'dato', pre: [], entries: [], func: null, num: null }];
      const lp = U[U.length - 1];
      if (lp && lp.k === 'prep') { U.pop(); prep = { r: lp.r, a: lp.a }; }
      continue;
    }
    if (plain && ['su', 'obu', 'tema', 'na', 'bi', 'anka'].includes(r)) {
      a.role = 'part';
      const lastU = U[U.length - 1];
      if ((r === 'na' || r === 'bi') && !cur.length && nx && !nx.comma && lastU && (lastU.k === 'verb' || r === 'bi' && lastU.k === 'np' && lastU.role === 'na') && ['n', 'pron', '?'].includes(posOf(nx)) && !T.slice(i + 1).some(x => !x.comma && (canBeVerb(x) || x.func && ['su', 'obu', 'na'].includes(x.root)))) {
        const g = []; while (T[i + 1] && !T[i + 1].comma && !(T[i + 1].func && T[i + 1].func.p === 'part' && T[i + 1].root !== 'de')) g.push(T[++i]);
        mark(g, 'goal'); push({ k: 'np', role: r, words: g }); env.notes.add(r === 'na' ? 'na follows its noun: “to school” is shure na.' : 'bi follows its noun: “by bus” is otobu bi.'); continue;
      }
      if (r === 'na' && !cur.length && lastU && lastU.k === 'verb') { lastU.purpose = true; continue; }
      if (r === 'na' && !cur.length && lastU && lastU.k === 'wh' && lastU.r === 'wara') { lastU.r = 'wara na'; continue; }
      if (r === 'anka' && !cur.length && !prep) { flags.also = flags.also || (lastU && lastU.k === 'np' ? lastU : true); if (lastU && lastU.k === 'np') lastU.also = true; continue; }
      if (prep) {
        if (r === 'tema' || r === 'anka') { closePrep(); if (cur.length) flush(); continue; }
        const groups = splitBare(cur);
        if (groups.length < 2 && prep.r !== 'in') { push({ k: 'prep', r: prep.r, a: prep.a }); if (prep.a) prep.a.role = 'goal'; prep = null; }   // "after [I ate] dato"
        else if (groups.length >= 2) closePrep(); else { closePrep(); continue; }
      }
      if (!cur.length && lastU && lastU.k === 'time' && r === 'su') { U.pop(); cur = lastU.words; markAll(cur, 'subj'); push({ k: 'np', role: 'su', words: cur, timeWord: true }); cur = []; continue; }
      if (!cur.length) continue;
      adjFirst();
      // a time phrase standing before the noun phrase: "gesuta nota mi su", "tiri kere mi su"
      const groups = splitBare(cur);
      while (groups.length > 1 && isTimeWords(groups[0])) { const g = groups.shift(); mark(g, 'other'); push({ k: 'time', words: g }); }
      if (groups.length > 1 && (r === 'su' || r === 'na' || r === 'bi')) { let rest = groups.slice(0, -1); const own = rest[rest.length - 1];
        if (r === 'su' && own.length === 1 && isPronR(own[0]) && ['n'].includes(posOf(groups[groups.length - 1][0])) && !T.slice(i).some(x => !x.comma && canBeVerb(x))) { rest = rest.slice(0, -1); groups[groups.length - 1].push({ w: 'de', root: 'de', pre: [], entries: [], func: FUNC.de, num: null }, own[0]); own[0].role = 'subj'; env.notes.add('The owner follows its noun with de: “my name” is noma de mi.'); }
        rest.forEach(g => push({ k: 'bare', words: g })); cur = groups[groups.length - 1]; } else cur = groups.flat();
      const k = r === 'tema' && isTimeWords(cur) ? 'time' : 'np';
      mark(cur, k === 'time' ? 'topic' : ROLE[r]);
      push({ k, role: r, words: cur }); cur = [];
      continue;
    }
    // prepositions, and place words in front of a noun (grammar §7)
    const startsNoun = !!nx && !nx.comma && (['n', 'num', 'det', 'dem', 'pron', '?', 'int'].includes(posOf(nx)) || canBeVerb(nx) && !!FUNC[r]) && !(nx.func && nx.func.p === 'part') && !nx.pre.some(p => p !== 'ju');
    if (!a.pre.length && isPrepR(r) || PLACE_ADV[r] && !a.pre.length && startsNoun && !canBeVerb(nx)) {
      if (cur.length && !prep && nx && !nx.comma && canBeVerb(nx) && r !== 'posu' && r !== 'bifo' && !cur.some(x => x.clause)) {      // hausu fon komen: said the wrong way round
        const g = splitBare(cur), w = g.pop(); g.forEach(x => push({ k: 'bare', words: x })); cur = [];
        push({ k: 'pp', p: r, words: w }); mark(w, 'goal'); a.role = 'goal'; env.notes.add(`${r} stands before its noun: ${r} ${w.map(x => x.orig || x.w).join(' ').toLowerCase()}.`); continue;
      }
      flush();
      if (['bifo', 'posu'].includes(r) && !startsNoun && nx && !nx.comma && !(nx.func)) { /* before eating */ }
      prep = { r, a }; a.role = 'goal'; continue;
    }
    if (isPrepR(r) || PLACE_ADV[r] && startsNoun && !canBeVerb(nx)) { flush(); prep = { r, a, pre: a.pre }; flags.prepPre = a.pre; continue; }
    if (a.loc) { flush(); prep = { r: 'in', a: null }; cur.push(a); a.role = 'goal'; continue; }
    // question words
    if (plain === undefined || !a.func) {
      if (['wen', 'wa', 'wara', 'hu'].includes(r) && !a.pre.length) {
        const p2 = nx && !nx.comma ? posOf(nx) : '';
        if (r === 'hu' && nx && (p2 === 'adj' || p2 === 'det' || p2 === 'adv' && nx.root !== 'nun')) { cur.push(a); continue; }
        if (r === 'wara' && prep) { cur.push(a); a.role = 'goal'; continue; }
        flush(); push({ k: 'wh', r }); a.role = 'other'; continue;
      }
    }
    const p = posOf(a);
    if (plain && (r === 'e' || r === 'o')) {
      const lastU = U[U.length - 1];
      if (!cur.length && lastU && lastU.k === 'verb' && nx && canBeVerb(nx)) { lastU.join = r; a.role = 'verb'; continue; }
      if (cur.length) { cur.push(a); continue; }
      continue;
    }
    if (p === 'adv' && !(a.func && ['mera', 'masima'].includes(r)) || a.func && ['mera', 'masima'].includes(r) || r === 'samu' && nx && !nx.comma && ['adj', 'adv'].includes(posOf(nx))) {
      const p2 = nx && !nx.comma ? posOf(nx) : '';
      const describes = DEG_R.has(r) && nx && (p2 === 'adj' || p2 === 'det' || p2 === 'adv' && !TIME_ADV.has(nx.root) || ((r === 'mera' || r === 'minda') && ['n', 'v'].includes(p2) && !(canBeVerb(nx) && !isPart(T[i + 2]))));
      if (describes) { cur.push(a); continue; }
      if (cur.length && (cur[cur.length - 1].root === 'dan' || DEG_R.has(cur[cur.length - 1].root))) { cur.push(a); continue; }
      if (r === 'aren' && cur.length && isPart(nx)) { a.only = true; cur.push(a); continue; }
      if (TIME_ADV.has(r) && cur.length && cur[cur.length - 1].func && cur[cur.length - 1].root === 'de') { cur.push(a); continue; }
      if (TIME_ADV.has(r) && nx && !nx.comma && TIME_N.has(nx.root) && !nx.pre.length) { flush(); push({ k: 'time', words: [a, nx] }); a.role = nx.role = 'other'; i++; if (T[i + 1] && T[i + 1].root === 'tema') { T[i + 1].role = 'part'; i++; } continue; }
      // after "su" with nothing more to come, an adverb is the description itself
      if (cur.length && prep) { flush(); }
      else if (cur.length && !(U.length && U[U.length - 1].k === 'np' && U[U.length - 1].role === 'su')) flush();
      if (TIME_ADV.has(r) && !a.pre.length) { if (nx && nx.root === 'tema') { nx.role = 'part'; i++; } push({ k: 'time', words: [a] }); a.role = 'other'; continue; }
      if (cur.length && !nx) { cur.push(a); continue; }
      push({ k: 'adv', r, a }); a.role = 'other'; continue;
    }
    // the verb, unless a particle makes it a noun (grammar §3.2)
    const nounHere = canBeVerb(a) && !a.pre.length && nx && !nx.comma && posOf(nx) === 'adj' && !nx.pre.length && (() => { let k = i + 1; while (T[k] && !T[k].comma && (posOf(T[k]) === 'adj' || DEG_R.has(T[k].root))) k++; return isPart(T[k]) || !!T[k] && T[k].root === 'na'; })();
    if (nounHere) { cur.push(a); continue; }
    if (canBeVerb(a) && !(cur.length && ['de', 'e', 'o'].includes(cur[cur.length - 1].root) && cur[cur.length - 1].func) && !isPart(nx) && !(prep && !cur.length && (!nx || nx.comma || ['n', 'pron'].includes(posOf(nx)) || true) && !a.pre.length)
      && !(a.entries.some(e => posList(e.p)[0] === 'n') && cur.length && ['num', 'det', 'dem'].includes(posOf(cur[cur.length - 1])) && !nx)) {
      flush();
      const lastU = U[U.length - 1];
      a.role = 'verb';
      if (lastU && lastU.k === 'verb' && !lastU.purpose && !lastU.comma) { if (lastU.join) { (lastU.ser = lastU.ser || []).push([lastU.join, a]); lastU.join = null; } else lastU.verbs.push(a); }
      else push({ k: 'verb', verbs: [a] });
      continue;
    }
    if (!a.func && a.num === null && !a.entries.length && !(a.w || '').startsWith('«')) env.unknown.add(a.w);
    cur.push(a);
  }
  flush();
  return assemble(U, flags, env);
}
// Is this "dato" the one that closes a clause? (Otherwise it is "that" before a noun, or a pronoun.)
function attaches(U, cur, prep, nx, rest) {
  if (!nx) return false;
  let k = U.length - 1;
  if (cur.length) while (k > 0 && ['adv', 'time', 'wh', 'pp'].includes(U[k].k)) k--;
  const last = U[k];
  if (prep && cur.length && !U.length) return false;
  if (!cur.length) {
    if (prep) return false;
    return !!last && (last.k === 'verb' && !last.purpose && !last.comma || last.k === 'adv' && U.some(u => u.k === 'np') && false);
  }
  // a description: "ono su rihuti dato obu ...", "nyuguroto dato kato"
  const lastW = cur[cur.length - 1];
  if (last && last.k === 'np' && last.role === 'su' && !isPronR(lastW) || last && last.k === 'np' && last.role === 'su' && nx.func) return true;
  return !U.length && !prep && cur.every(a => posOf(a) === 'adj' || DEG_R.has(a.root)) && ['n', '?'].includes(posOf(nx));
}
// How far back does the clause before "dato" reach? One subject, one object, one verb; a clause that
// describes a noun leaves a gap for it, so it cannot have both subject and object (places and times can).
function takeSpan(U, rel, head) {
  const placeHead = head && (TIME_N.has(head.root) || (head.entries[0] || {}).s === 'Town & travel' || (head.entries[0] || {}).s === 'Home & things' && ['hausu', 'raumu', 'kuhina', 'garuten'].includes(head.root));
  const seen = {}; let i = U.length, verb = false;
  while (i > 0) {
    const u = U[i - 1];
    if (u.k === 'prep') break;
    if (u.k === 'verb') { if (verb && !u.purpose) break; verb = true; }
    else if (u.k === 'np') {
      const r = u.role === 'anka' ? 'su' : u.role;
      if (r === 'su' || r === 'obu' || r === 'tema') { if (seen[r]) break; if (rel && !placeHead && (r === 'su' && seen.obu || r === 'obu' && seen.su)) break; if (r === 'tema') break; seen[r] = 1; }
    }
    if (u.comma && rel && i < U.length) break;
    if (u.comma && u.k !== 'pp' && u.k !== 'time' && i < U.length) break;
    i--;
  }
  return U.splice(i);
}
const hasWh = c => c.wh.length > 0 || [c.obj && c.obj.words, c.subj && c.subj.words, c.pred, c.manner, ...c.goals, ...c.instr, ...c.times, ...c.pps.map(u => u.words)].some(ws => ws && ws.some(a => ['wi', 'wato', 'hu', 'wara'].includes(a.root) && !a.clause));
const isTimeWords = ws => ws.length > 1 && !!ws[0].clause && ws[0].rel && ws[1].root === 'tenpo' || ws.length > 0 && !ws.some(a => a.clause) && TIME_N.has(ws.filter(a => posOf(a) === 'n').map(a => a.root)[0]) && !ws.some(a => a.root === 'de') || ws.length === 1 && TIME_ADV.has(ws[0].root);
function assemble(U, flags, env) {
  const c = { ...readC(), ...flags };
  const lastB = U[U.length - 1];
  { const pv = U[U.length - 2];                       // muse «smoke»: an unknown verb after a helper
    if (lastB && lastB.k === 'bare' && lastB.words.length === 1 && isNameR(lastB.words[0]) && !lastB.words[0].name && pv && pv.k === 'verb' && HELPER.has(pv.verbs[pv.verbs.length - 1].root)) { pv.verbs.push(lastB.words[0]); lastB.words[0].role = 'verb'; U.pop(); } }
  if (lastB && lastB.k === 'bare' && lastB.words.length === 1 && isNameR(lastB.words[0]) && !lastB.words[0].name && !U.some(u => u.k === 'verb') && U.some(u => u.k === 'np' && u.role === 'obu')) { lastB.k = 'verb'; lastB.verbs = lastB.words; lastB.words[0].role = 'verb'; }
  const verbs = U.filter(u => u.k === 'verb'); c.timeFirst = !!U[0] && (U[0].k === 'time' || U[0].k === 'bare' && isTimeWords(U[0].words)) && U.length > 1;
  const si = U.findIndex(u => u.k === 'np' && u.role === 'su'), pi = U.findIndex(u => u.k === 'pp'); c.placeLast = si >= 0 && (pi > si || U.some((u, k) => k > si && u.k === 'adv' && PLACE_ADV[u.r]));
  const main = verbs.filter(u => !u.purpose).pop() || null;
  const purp = verbs.find(u => u.purpose);
  U.forEach((u, k) => {
    if (u.k === 'np') {
      if (u.role === 'su') c.subj = u; else if (u.role === 'obu') { if (c.obj && !c.obj2) c.obj2 = u; else c.obj = u; } else if (u.role === 'tema') c.topic = u;
      else if (u.role === 'na') c.goals.push(u.words); else if (u.role === 'bi') c.instr.push(u.words); else if (u.role === 'anka') { u.also = true; c.alsoNP = u; }
    } else if (u.k === 'pp') c.pps.push(u); else if (u.k === 'time') c.times.push(u.words); else if (u.k === 'wh') c.wh.push(u.r);
    else if (u.k === 'adv') c.adv.push(u.a && u.a.pre.length ? (c.predAdv = u.a, u.r) : u.r);
    else if (u.k === 'bare') { u.after = !!main && k > U.indexOf(main); c.bare.push(u); }
    else if (u.k === 'prep') c.pps.push({ p: u.r, words: [] });
  });
  { const h = verbs.filter(u => !u.purpose); if (h.length > 1 && h[0].verbs.every(a => HELPER.has(a.root))) main.verbs = h[0].verbs.concat(main.verbs);
    else if (h.length > 1 && main.verbs.every(a => HELPER.has(a.root)) && h[0].verbs.every(a => !a.pre.length)) main.verbs = main.verbs.concat(h[0].verbs); }   // eda mi vori
  if (main) { c.verbs = main.verbs; c.ser = main.ser || []; }
  if (purp) {
    c.purpose = { ...readC(), verbs: purp.verbs };
    if (!main) { c.verbs = purp.verbs; c.purpose = null; }
    else if (c.obj2) { c.purpose.obj = c.obj; c.obj = c.obj2; } else { c.purpose.obj = c.obj; c.obj = null; }
  }
  { const b = c.bare.length === 1 && !c.verbs.length && c.subj ? c.bare[0].words : [];
    if (b.length === 1 && isNameR(b[0]) && !b[0].name && UNK_VERB.has(nameE(b[0].w))) { c.verbs = b; b[0].role = 'verb'; c.bare = []; } }
  { const b = c.bare.length === 1 && !c.verbs.length && c.subj ? c.bare[0].words : []; const z = b[b.length - 1];     // difi «sound»: an unknown verb after how it is done
    if (b.length > 1 && isNameR(z) && !z.name && b.slice(0, -1).every(x => posOf(x) === 'adj' || DEG_R.has(x.root))) { c.verbs = [z]; z.role = 'verb'; c.bare[0].words = b.slice(0, -1); } }
  if (c.purpose && !c.purpose.obj && c.bare.length === 1 && c.subj && !INTRANS.has(c.purpose.verbs[0].root)) { c.purpose.obj = c.bare.pop(); markAll(c.purpose.obj.words, 'obj'); }
  if (c.verbs.length) {
    const free = [];
    for (const u of c.bare) {
      const ws = u.words;
      if (ws[0].root === 'dan') { c.than = ws.slice(1); markAll(ws, 'other'); continue; }
      if (isTimeWords(ws)) { c.times.push(ws); markAll(ws, 'other'); continue; }
      if (c.verbs[0].root === 'verude' && !u.after && c.subj || c.verbs[0].root === 'verude' && ws.every(a => posOf(a) === 'adj' || DEG_R.has(a.root))) { c.before = ws; markAll(ws, 'other'); continue; }
      if (ws.every(a => ['adj', 'adv', 'det'].includes(posOf(a)) || DEG_R.has(a.root) || a.func && a.root === 'e')) { c.manner = ws; markAll(ws, 'other'); continue; }
      const gs = splitBare(ws); while (gs.length > 1 && isTimeWords(gs[0])) { const g = gs.shift(); c.times.push(g); markAll(g, 'other'); }
      free.push(...gs);
    }
    // casual speech (grammar §1.5): su/obu dropped. Bare noun phrases before the verb take
    // the missing roles in OSV order: object first, then subject.
    const alsoN = c.alsoNP; const taken = x => !!x;
    if (free.length) {
      const N = ws => ({ words: ws });
      if (!c.subj && !c.obj && !c.topic && !alsoN && c.bare.length === 2 && free.length === 2 && !c.bare[0].after && c.bare[1].after) {
        c.subj = N(free[0]); c.obj = N(free[1]); free.length = 0;
        env.notes.add('Without su and obu only the order object, subject, verb is safe: Tu mi ribu, “I love you”. This was read as subject, verb, object.');
      } else if (!c.subj && !c.obj && !c.topic && !alsoN && free.length >= 2) {
        c.obj = N(free.length === 2 ? free[0] : free.slice(0, -1).flat()); c.subj = N(free[free.length - 1]); free.length = 0;
        env.notes.add('Casual Ringa without su/obu: read in OSV order, so the first noun is the object and the second is the subject.');
      } else if (c.topic && !c.subj && !c.obj) { const w = free.pop(); if (isPronR(w[0])) c.subj = N(w); else c.obj = N(w); }
      else if (alsoN && !c.subj && !c.obj) { const w = free.pop(); if (isPronR(w[0])) c.subj = N(w); else c.obj = N(w); }
      else if (!c.subj) c.subj = N(free.pop()); else if (!c.obj && !(c.topic)) c.obj = N(free.pop());
      if (free.length && !c.obj && free[0].length) c.obj = N(free.shift());
      if (c.subj && !c.subj.role) markAll(c.subj.words, 'subj'); if (c.obj && !c.obj.role) markAll(c.obj.words, 'obj');
      for (const ws of free) c.times.push(ws);
    }
    if (alsoN) { if (!c.subj && (c.obj || isPronR(alsoN.words[0]) || !isTransitive(c) || c.verbs.some(a => a.pre.length))) c.subj = alsoN; else if (!c.obj) c.obj = alsoN; else c.also = true; }
  } else {
    // no verb: the last bare words describe the subject
    const b = c.bare;
    if (!c.subj && !c.obj && !c.topic && !c.alsoNP && b[0] && !c.verbs.length) {
      const ws = b[0].words, k = ws[0], rest = ws.slice(1);
      const pr = isPronR(k) && rest.length && !(rest[0].func && ['de', 'e', 'o', 'dan'].includes(rest[0].root)) || ['dito', 'dato'].includes(k.root) && !k.clause && rest.length === 1 && ['wato', 'wi'].includes(rest[0].root);
      if (pr) { c.subj = { words: [k] }; b[0].words = rest; markAll([k], 'subj'); env.notes.add('A description keeps its su, also in casual speech: Mi su gurado, “I am happy” (grammar §1.5).'); }
      else if (isPronR(k) && ws.length === 1 && c.adv.length && b.length === 1) { c.subj = { words: [k] }; b.length = 0; markAll([k], 'subj'); }
    }
    // Kato de tu wara kue?  Hu dure dito kue?: the question word is the description
    if (!c.subj && !c.topic && !c.obj && b.length === 1 && c.wh.length) { c.subj = { words: b[0].words }; b.length = 0; markAll(c.subj.words, 'subj'); }
    else if (!c.subj && !c.topic && !c.obj && b.length === 1 && b[0].words.length > 2 && b[0].words[0].root === 'hu' && posOf(b[0].words[1]) === 'adj' && ['n', 'pron', 'dem', '?'].includes(posOf(b[0].words[2]))) { c.subj = { words: b[0].words.slice(2) }; b[0].words = b[0].words.slice(0, 2); markAll(c.subj.words, 'subj'); }
    if (b.length) { c.pred = b.map(u => u.words).flat(); }
    if (c.alsoNP) { if (!c.subj) c.subj = c.alsoNP; else if (!c.obj) c.obj = c.alsoNP; }
    if (!c.pred && c.predAdv) { c.pred = [c.predAdv]; c.adv = c.adv.filter(r => r !== c.predAdv.root); }
    if (!c.pred && c.adv.length && c.subj && !c.pps.length) { c.predAdvWord = c.adv.pop(); }
    if (c.pred && c.pred[0].func && c.pred[0].root === 'de' && c.pred.length > 1) { c.pred = [analyze('dingu'), ...c.pred]; env.notes.add('“Mine” is dingu de mi.'); }
    if (c.pred) markAll(c.pred, 'other');
  }
  { const m = c.verbs[c.verbs.length - 1];
    if (m && ['va', 'komen', 'ankomu'].includes(m.root) && c.obj && c.obj.k !== 'np' && !c.goals.length && c.obj.words.every(a => !a.clause)) { c.goals.push(c.obj.words); markAll(c.obj.words, 'goal'); c.obj = null; env.notes.add('A place you go to takes na: shure na va, “go to school”.'); } }
  // a topic takes the role that is still free (grammar §2.2)
  if (c.topic) {
    if (!c.subj && (c.obj || c.pred || !c.verbs.length || !isTransitive(c))) c.subj = c.topic;
    else if (!c.subj) c.subj = c.topic;
    else if (!c.obj && c.verbs.length && isTransitive(c)) c.obj = c.topic;
    else c.topicLead = c.topic;
  }
  if (c.obj && c.adv.includes('mera') && c.obj.words.map(w => w.root).join(' ') === 'dan genu') {      // mera dan genu = too much
    c.adv = c.adv.filter(r => r !== 'mera'); c.obj = { ...c.obj, words: [analyze('mera'), ...c.obj.words] };
  }
  return c;
}
const INTRANS = new Set(['doma', 'veka', 'viva', 'mori', 'esuta', 'verude', 'va', 'komen', 'ankomu', 'ekuso', 'wanda', 'ran', 'supurin', 'furai', 'suimu', 'baden', 'sutan', 'sitsu', 'rige', 'nere', 'fare', 'sinke', 'buribe', 'reize', 'vone', 'gebore', 'raha', 'pura', 'roba', 'ruhe', 'radia', 'difera', 'niese', 'gape', 'kosute', 'husuten']);
const isTransitive = c => { const v0 = c.verbs[c.verbs.length - 1]; return !!v0 && !INTRANS.has(v0.root); };
const markAll = (ws, role) => { for (const w of ws) if (!w.clause && !w.role) w.role = role; };
// Split a run of words with no particle into noun phrases: a new phrase starts at a
// pronoun, or at a noun / number / quantifier that follows a finished phrase (a noun,
// pronoun or adjective), unless "de" or "e" joins them.
function splitBare(words) {
  const out = [];
  let cur = [], done = false;
  words.forEach((a, i) => {
    const p = posOf(a), isP = isPronR(a);
    const label = (p === 'num' || a.root === 'anda') && done && !(words[i + 1] && ['n', '?'].includes(posOf(words[i + 1])));   // raumu tiri = room 3
    const starts = !label && (isP || p === 'n' || p === 'v' || p === 'num' || p === 'det' || a.clause || (a.root === 'dito' || a.root === 'dato') || a.root === 'wato' || p === '?');
    const names = cur.length && isNameR(a) && (isNameR(cur[cur.length - 1]) || !a.name && !cur[cur.length - 1].name && posOf(cur[cur.length - 1]) === 'n' && unkAdj(nameE(a.w)));
    if (cur.length && done && starts && !names) { out.push(cur); cur = []; done = false; }
    cur.push(a);
    if (a.func && ['de', 'e', 'o', 'dan', 'aba'].includes(a.root)) done = false;
    else if (isP || p === 'n' || p === 'v' || p === 'adj' || p === '?' || label || a.clause && !a.rel) done = true;
    else if ((a.root === 'dito' || a.root === 'dato' || a.root === 'wato') && !(words[i + 1] && ['n', 'num', 'det', '?', 'v'].includes(posOf(words[i + 1])))) done = true;
  });
  if (cur.length) out.push(cur);
  return out;
}
const isNameR = a => !!a.w && a.w.startsWith('«');

// ================================================================== 6. writing English
// verbs whose English needs a small word before the object
const VERB_OBJ = { venta: 'wait for', guke: 'look at', soka: 'look for', furaga: 'ask for', betara: 'pay for', intora: 'enter', sorugu: 'worry about', ankomu: 'reach', rija: 'ride', sutime: 'agree with', raha: 'laugh at', tara: 'speak' };
const WORN = /shoe|sock|shirt|coat|\bhat|\bcap\b|glove|dress|trouser|clothes|scarf|jacket|skirt|sweater|glasses|ring\b/;
const VERB_EN = { esuta: 'be', kan: 'can', nere: 'go down', ran: 'run', rope: 'call', rige: 'lie down', vone: 'live', ruhe: 'rest', sutan: 'stand up', furusu: 'flow', hopu: 'hope', erukare: 'explain', reken: 'calculate', fare: 'fall', raite: 'lead', surage: 'hit', kunupe: 'tie', hebun: 'lift', surufu: 'surf', open: 'open' };
const UNIQUE = new Set(['vindo', 'soru', 'runa', 'himeru', 'weruto', 'intane', 'erude', 'norudu', 'sudo', 'osuto', 'wesuto', 'netse', 'mare', 'fuya']);
const UNIQUE_AT_HOME = new Set(['doa', 'fene', 'rumo', 'tivi', 'muzika', 'radiyo', 'kapo', 'hando', 'baru', 'kato', 'hundo', 'tabu', 'risutu', 'sara', 'pan', 'kuhina']);   // "Open the door!"
const AT_PLACE = { hausu: 'at home', shure: 'at school', hosupi: 'in the hospital', aruba: 'at work', beto: 'in bed', nota: 'at night', midagu: 'at noon', ofisu: 'at the office', kafe: 'at the cafe', fesuta: 'at the party', shopu: 'at the shop', sutashon: 'at the station', tabu: 'at the table', mare: 'at sea' };
const nounGloss = a => { const e = senseEntry(a, 'n'); let g = !e ? a.w : (posList(e.p)[0] === 'v' && nounSenses(e)[0]) || senses(e.m)[0] || e.m; if (e && posList(e.p)[0] === 'v' && !nounSenses(e).length && !['ribu', 'herupu', 'doma', 'viva', 'aruba'].includes(a.root)) g = enIng(g); if (a.root === 'viva') g = 'life'; return { terefon: 'phone', kafe: 'coffee' }[a.root] || g; };
const ADJ_EN = { faruse: 'wrong', gudo: 'good' };
const adjGloss = a => ADJ_EN[a.root] && a.suf !== 'ji' ? ADJ_EN[a.root] : a.tall ? 'tall' : a.easy ? 'easy' : a.num !== null && a.suf === 'esu' ? ordinal(a.num) : senses((senseEntry(a, 'adj') || { m: a.w }).m)[0] || a.w;
const headFood = a => (a.entries[0] || {}).s !== undefined && /food|drink/i.test(a.entries[0].s) && posOf(a) === 'n';
const KIN = { mama: 'Mom', papa: 'Dad', oma: 'Grandma', opa: 'Grandpa' };
const DET_EN = { aro: ['all', 'every'], manige: ['many', 'much'], venigu: ['few', 'little'], anda: ['other', 'another'] };
const countable = g => !MASS.has(g);
const nameE = w => w.replace(/[«»]/g, '');

// degree words + adjective -> "very big", "bigger", "as big"
function adjE(words) {
  const out = []; let deg = [], too = false;
  const di = words.findIndex(a => a.root === 'dan' && a.func), gen = di >= 0 && words[di + 1] && words[di + 1].root === 'genu';
  let than = null;
  if (gen) { too = true; words = words.slice(0, di).concat(words.slice(di + 2)); } else if (di >= 0) { than = words.slice(di + 1); words = words.slice(0, di); }
  for (const a of words) {
    if (a.func && (a.root === 'e' || a.root === 'o')) { out.push(a.root === 'e' ? 'and' : 'or'); continue; }
    if (DEG_R.has(a.root) && !(posOf(a) === 'adj' && a === words[words.length - 1] && a.root === 'samu')) { deg.push(a.root); continue; }
    let g = a.suf === 'ji' ? relGloss(a) : posOf(a) === 'adj' ? adjGloss(a) : posOf(a) === 'det' ? DET_EN[a.root] ? DET_EN[a.root][0] : adjGloss(a) : posOf(a) === 'n' ? nounGloss(a) : gloss1(a.root) || a.w;
    if (too && deg.includes('mera')) { g = 'too ' + g; deg = deg.filter(d => d !== 'mera'); too = false; }
    else if (deg.includes('mera')) g = (posOf(a) === 'adj' ? enCompare(g, false) : 'more ' + g);
    else if (deg.includes('masima')) g = enCompare(g, true);
    else if (deg.includes('minda')) g = 'less ' + g;
    else if (deg.includes('samu')) g = 'as ' + g;
    if (deg.includes('genu')) g += ' enough';
    if (deg.includes('hu') && a.root === 'dure') { out.push('how much'); deg = []; continue; }
    const w = { sere: deg.includes('mera') ? 'much' : 'very', fasuto: 'almost', gantsu: 'completely', virukin: 'really', hu: 'how' };
    for (const d of deg.reverse()) if (w[d]) g = w[d] + ' ' + g;
    deg = []; out.push(g);
  }
  if (too && deg.length === 1 && deg[0] === 'mera' && !out.length) { out.push('too much'); deg = []; }
  if (deg.length) out.push(deg.map(d => ({ mera: 'more', masima: 'most', minda: 'less', sere: 'very much', genu: 'enough', hu: 'how', samu: 'the same' })[d] || gloss1(d)).join(' '));
  let text = out.join(' ');
  if (/^as /.test(text) && than) return { text: text + ' as', than, as: true };
  return { text, than };
}
// Ringa noun phrase (list of analyzed words) -> { text, person, plural, pron }
function npE(words, role, env) {
  if (!words || !words.length) return null;
  words = words.filter(Boolean); if (!words.length) return null;
  // not X but Y: nyukafe aba cha
  const ab = words.findIndex(a => a.func && a.root === 'aba');
  if (ab > 0) { const x = npE(words.slice(0, ab).map(a => ({ ...a, pre: a.pre.filter(p => p !== 'nyu') })), role, env), y = npE(words.slice(ab + 1), role, env); if (x && y) return { ...y, text: `not ${x.text} but ${y.text}` }; }
  const only = words.some(a => a.only); if (only) { const r = npE(words.filter(a => !a.only), role, env); return r && { ...r, text: 'only ' + r.text }; }
  const dn = words.findIndex(a => a.func && a.root === 'dan');
  if (dn === 1 && words.length === 3 && words[2].root === 'genu' && words[0].root === 'mera') return { ...npE([words[0]], role, env), text: 'too much' };
  if (dn > 0 && words[dn + 1] && words[dn + 1].root === 'genu' && words[0].root === 'mera' && words.slice(0, dn).some(a => ['n', '?', 'v'].includes(posOf(a)))) { const r = npE(words.slice(0, dn), role, env); return { ...r, text: r.text.replace(/^more /, r.plural ? 'too many ' : 'too much ') }; }
  if (dn > 0 && words[0].root === 'samu' && words[1] && ['manige', 'venigu'].includes(words[1].root)) { const x = npE(words.slice(1, dn), role, env), y = npE(words.slice(dn + 1), 'obj', env); if (x && y) return { ...x, text: 'as ' + x.text.replace(/^a lot of/, 'much').replace(/^a (few|little)/, '$1') + ' as ' + y.text }; }
  if (dn > 0 && !(words[dn + 1] && words[dn + 1].root === 'genu') && (words.length > dn + 2 || words.slice(dn + 1).some(a => a.func && ['de', 'e', 'o'].includes(a.root)))) { const x = npE(words.slice(0, dn), role, env), y = npE(words.slice(dn + 1), 'obj', env); if (x && y) return { ...x, text: x.text + (/^as /.test(x.text) ? ' as ' : ' than ') + y.text }; }
  // a clause made into a noun, or a relative clause in front
  if (words[0].clause) {
    const c = words[0].clause;
    if (!words[0].rel) return { text: (!c.q ? 'that ' : hasWh(c) ? '' : 'whether ') + clauseE(c, { embedded: true, unreal: env.past && hasPre(c, 'zi') ? 'main' : null }, { ...env, past: false }), person: '3s', clause: c };
    let hw = words.slice(1), rest = [];                                   // the clause belongs to the first noun
    const j = hw.findIndex(a => a.func && (a.root === 'e' || a.root === 'o')); if (j > 0) { rest = hw.slice(j); hw = hw.slice(0, j); }
    const head = npE(hw, 'def', env); if (!head) return null;
    if (hw.length === 1 && hw[0].root === 'dingu' && !hw[0].pre.length && c.subj && !c.obj) return { text: 'what ' + clauseE(c, { embedded: true }, env), person: '3s', pron: true };
    const animate = head.pron || isAnimate((hw.find(a => ['n', '?'].includes(posOf(a))) || { root: '' }).root) && (byRinga[hw.find(a => posOf(a) === 'n').root] || [{}])[0].s !== 'Animals';
    const pl = head.person === '3p' && !hw.some(a => a.pre.includes('ju')) ? { ...hw[0], pre: [...hw[0].pre, 'ju'] } : null;
    if (c.verbs.length === 1 && c.verbs[0].root === 'esuta' && !c.verbs[0].pre.length && !c.subj && c.pps.length === 1) return { ...head, text: (/^(the|a|an|this|that|these|those|my|your|his|her|its|our|their|all|every|one|two|three|many) /.test(head.text) || head.name ? '' : 'the ') + head.text + ' ' + ppE(c.pps[0], env) };
    const text = head.text + ' ' + relE(c, animate, pl ? [pl, ...hw.slice(1)] : hw, env);
    if (rest.length) { const b = npE(rest.slice(1), role, env); if (b) return { text: `${text} ${rest[0].root === 'e' ? 'and' : 'or'} ${b.text}`, person: '3p', plural: true }; }
    return { ...head, text };
  }
  { const k = words.findIndex(a => a.func && a.root === 'e'), z = words[words.length - 1];      // ora deka e tiri-deka minuta
    if (k === 2 && words[0].root === 'ora' && words[1].num !== null) { const m = z.root === 'harufu' ? 30 : words[3] && words[3].num; if (m !== null && m !== undefined) return { text: words[1].num + ':' + String(m).padStart(2, '0'), person: '3s', time: true }; } }
  // possessed de possessor
  const di = words.findIndex(a => a.func && a.root === 'de');
  const ei = words.findIndex(a => a.func && (a.root === 'e' || a.root === 'o'));
  if (ei > 0 && ei < words.length - 1) {
    const adjJoin = ['adj'].includes(posOf(words[ei + 1])) && words.slice(0, ei).some(a => posOf(a) === 'adj') && !words.slice(ei).some(a => posOf(a) === 'n');
    if (!adjJoin) {
      const parts = []; let k = 0; words.forEach((a, i) => { if (a.func && (a.root === 'e' || a.root === 'o')) { parts.push(words.slice(k, i)); k = i + 1; } }); parts.push(words.slice(k));
      const xs = parts.map(p => npE(p, role, env)).filter(Boolean), op = words[ei].root === 'e' ? 'and' : 'or';
      const mi = xs.findIndex(x => x.text === 'I' || x.text === 'me'); if (mi >= 0 && op === 'and') xs.push(xs.splice(mi, 1)[0]);
      return { text: xs.length > 2 ? xs.slice(0, -1).map(x => x.text).join(', ') + ' ' + op + ' ' + xs[xs.length - 1].text : xs.map(x => x.text).join(' ' + op + ' '), person: op === 'and' ? (mi >= 0 ? '1p' : '3p') : xs[xs.length - 1].person, plural: true };
    }
  }
  if (di > 0 && !words[di + 1]) return npE(words.slice(0, di), role, env);
  if (di > 0) {
    const owner = words.slice(di + 1), hw = words.slice(0, di);
    if (owner.length === 1 && pronKey(owner[0])) {
      const k = pronKey(owner[0]), P = PRON_EN[k];
      if (hw.length === 1 && hw[0].root === 'dingu' && P[4]) return { text: P[4], person: '3s', pron: true };
      if (P[2]) {
        if (hw.length === 1 && hw[0].root === 'niman') return { text: 'none of ' + P[1], person: '3p', key: 'niman' };
        const own = k === 'sebi' ? (env.selfPoss || 'their') + ' own' : P[2];
        const dem = hw.find(a => a.root === 'dito' || a.root === 'dato');
        const cnt = hw.find(a => a.num !== null && a.suf !== 'esu' || posOf(a) === 'det');
        if (hw.every(a => posOf(a) === 'num' || posOf(a) === 'det')) { const h = npE(hw, 'subj', env); return { ...h, text: h.text.replace(/^a lot$/, 'many') + ' of ' + P[1], person: h.text === 'one' ? '3s' : '3p' }; }
        if (hw[0].root === 'aro' && hw.length > 1) { const h = npE(hw, 'bare', env); return { ...h, text: h.text.replace(/^(all|every) /, (m, x) => (x === 'all' ? 'all ' : 'each of ') + own + ' ') }; }
        const head = npE(hw.filter(a => a !== dem && (!cnt || !dem || a !== cnt)), 'bare', env);
        if (head) return dem || cnt && posOf(cnt) === 'det' ? { ...npE(hw, role, env), text: npE(hw, role, env).text + ' of ' + (P[4] || own) } : { ...head, text: own + ' ' + head.text };
      }
    }
    if (owner.length === 1 && TIME_ADV.has(owner[0].root)) { const h = npE(hw, 'bare', env); return { ...h, text: timeE(owner, env) + "'s " + h.text }; }
    if (owner.length === 1 && !owner[0].pre.length && headFood(owner[0]) && hw.every(a => a.num !== null || posOf(a) === 'adj' || headFood(a) && !['tase', 'guraze', 'sukeru', 'tareri', 'furashe', 'bokusu'].includes(a.root))) { const h = npE(hw, role, env), w = nounGloss(hw.find(headFood)); const out = h.text.replace(new RegExp('\\b' + w), nounGloss(owner[0]) + ' ' + w); return { ...h, text: out }; }
    const o = npE(owner, 'poss', env), headN = hw.filter(a => posOf(a) === 'n' || posOf(a) === 'v')[0], on = owner.filter(a => posOf(a) === 'n')[0];
    const nameLike = isNameR(owner[0]);
    if (o) {
      const ofIt = headN && posOf(headN) === 'v' && !nounSenses(senseEntry(headN, 'v')).length;
      if (ofIt) { const h = npE(hw, 'bare', env); return { text: h.text + ' ' + npE(owner, 'obj', env).text, person: '3s' }; }
      if (nameLike || (on && isAnimate(on.root) && !owner.some(a => a.clause))) { const h = npE(hw, 'bare', env); return { ...h, text: (nameLike ? o.text : o.text.replace(/^(a|an) /, 'the ')) + (/s$/.test(o.text) && o.plural ? "'" : "'s") + ' ' + h.text }; }
      const cont = headN && ['guraze', 'tase', 'furashe', 'gurupe', 'teiru', 'bokusu', 'sukeru', 'tareri', 'risute', 'soruto', 'harufu'].includes(headN.root);
      let h = npE(hw, cont ? role : 'def', env); if (cont && hw.length === 1 && !hw[0].pre.length) h = { ...h, text: aAn('a ' + nounGloss(headN)) };
      const oo = npE(owner, cont ? 'bare' : 'def', env);
      return { ...h, text: h.text + ' of ' + oo.text };
    }
  }
  if (words.length === 1 && words[0].root === 'wara') return { text: 'where', person: '3s' };
  const nums = [], nouns = [], qdet = []; let adjs = [], relMods = [], label = null, plural = false, dem = null, wh = false, pron = null, dq = [], half = false, nounA = null;
  for (let i = 0; i < words.length; i++) {
    const a = words[i], p = posOf(a), nx = words[i + 1];
    if (a.pre.includes('ju')) plural = true;
    if (words.length === 2 && a.root === 'un' && nx && nx.root === 'anda') return { text: 'each other', person: '3p', pron: true };
    if (isPronR(a) && !nouns.length) { pron = pronKey(a); continue; }
    if ((a.root === 'dito' || a.root === 'dato') && !a.clause) { if (!nouns.length) dem = a.root === 'dito' ? 'this' : 'that'; continue; }
    if (a.root === 'wato') { wh = true; continue; }
    if (isNameR(a)) { nouns.push(nameE(a.w)); nounA = a; if (a.name === false && words.length > 1 && i > 0 && posOf(words[i - 1]) === 'n' && nouns.length > 1) { adjs.push({ text: nouns.pop() }); nounA = words[i - 1]; } continue; }
    if (a.root === 'harufu') { half = true; continue; }
    if (a.num !== null && a.suf !== 'esu') { if (nouns.length) label = a.num; else nums.push(a.num); continue; }
    if (DEG_R.has(a.root) && nx && posOf(nx) === 'det') { dq.push(a.root); continue; }
    if (p === 'det') { qdet.push(a.root); continue; }
    if (a.root === 'genu' && !nouns.length && nx && ['n', '?'].includes(posOf(nx))) { qdet.push('genu'); continue; }
    if ((a.root === 'mera' || a.root === 'minda') && !nouns.length && nx && ['n', 'v', '?'].includes(posOf(nx))) { qdet.push(a.root); continue; }
    if (a.root === 'hogu' && nouns.length && isAnimate(nounA.root)) a.tall = true;
    if (a.root === 'purima' && nouns.length && nounA.root !== 'dagu' && !/^(time|day|week|year|hour|month)$/.test(nouns[0]) && isAnimate(nounA.root)) { adjs.push({ text: 'best' }); continue; }
    if (p === 'adj' || DEG_R.has(a.root) || a.root === 'dan' || p === 'adv') {
      if (a.suf === 'ji' && (nouns.length || words.length > 1)) { const rg = relGloss(a, true); if (rg.adjunct) { relMods.push(nounGloss({ ...a, suf: '' })); continue; } }
      let k = i + 1; while (words[k] && (DEG_R.has(words[k - 1].root) || words[k].root === 'dan' || words[k - 1].root === 'dan')) k++;
      const x = adjE(words.slice(i, k)); adjs.push(x); i = k - 1; continue;
    }
    if (a.func && ['e', 'o'].includes(a.root)) { continue; }
    nouns.push(p === '?' ? a.w : nounGloss(a)); nounA = nounA && nouns.length > 1 ? nounA : a; if (nouns.length > 1) nounA = a;
  }
  const isCol = x => /^(black|white|red|blue|green|yellow|brown|grey|gray|orange|pink|purple)$/.test(x.text); if (adjs.length > 1) adjs = adjs.filter(x => !isCol(x)).concat(adjs.filter(isCol));
  const adjT = adjs.map(x => x.text), thanT = adjs.filter(x => x.than).map(x => (x.as ? ' ' : ' than ') + npE(x.than, 'obj', env).text).join('');
  if (pron) {
    const P = PRON_EN[pron];
    let t = role === 'obj' || role === 'def' ? P[1] : role === 'poss' ? P[0] : P[0];
    if (pron === 'sebi') t = env.self || 'themselves';
    if (adjT.length) t += ' ' + adjT.join(' and ');
    return { text: t, person: P[3], pron: true, key: pron };
  }
  if (wh && !nouns.length) return { text: adjT.length ? 'what ' + adjT.join(' ') : 'what', person: '3s', wh: true };
  if (!nouns.length && dem) return { text: plural ? (dem === 'this' ? 'these' : 'those') : dem, person: plural ? '3p' : '3s', pron: true };
  if (!nouns.length && nums.length && !adjs.length) return { text: String(nums[0] <= 10 ? NUM_EN[nums[0]] : nums[0]), person: '3p' };
  if (!nouns.length && qdet.length && !adjs.length) { const q = qdet[0]; return { text: (dq.includes('hu') ? 'how ' : dq.includes('sere') ? 'very ' : '') + ({ aro: 'all', manige: role === 'obj' ? 'a lot' : 'many', venigu: 'a little', anda: 'another' }[q] || gloss1(q)).replace(/^a lot$/, dq.includes('hu') ? 'much' : 'a lot'), person: '3p' }; }
  if (!nouns.length) {
    adjT.push(...relMods.map(n => n + '-related'));
    return { text: adjT.join(' and ') + thanT, person: '3s', adj: true };
  }
  if (nouns.length > 1 && nouns.every((x, k) => isNameR(words.filter(a => isNameR(a))[k] || {}))) nouns.splice(0, nouns.length, nouns.join(' '));
  let head = nouns[nouns.length - 1];
  if (words.length === 1 && role !== 'bare' && !nounA.pre.length && KIN[nounA.root]) return { text: KIN[nounA.root], person: '3s', name: true, root: nounA.root };
  if (nounA && (DAYS.has(nounA.root) || MONTHS.has(nounA.root))) head = cap(head);
  if (nounA && nounA.root === 'ringa' && words.length === 1 && !nounA.pre.length || nounA && nounA.root === 'ringa' && /^Ringa/.test((nounA.w || '').replace(/^in-/i, '')) && !dem && !wh && !adjs.length) return { text: ({ venigu: 'a little ', manige: 'a lot of ' }[qdet[0]] || '') + 'Ringa', person: '3s', name: true, root: 'ringa' };
  if (nounA && isNameR(nounA) && !nounA.name && words.length > 0) {      // a marked word keeps its English form: «dollars», «friendly»
    if (/[^s]s$/.test(head) && !/(us|is|as)$/.test(head)) { plural = true; head = head.replace(/s$/, ''); if (/(ss|sh|ch|x)e$/.test(head)) head = head.slice(0, -1); }
    else if (role === 'pred' && !nums.length && !qdet.length && unkAdj(head)) { adjT.unshift(...[]); return { text: [...adjT, head].join(' ') + thanT, person: '3s', adj: true }; }
  }
  const mods = nouns.slice(0, -1), root = nounA ? nounA.root : '', name = nounA && isNameR(nounA) && nounA.name !== false;
  if (env.place && root === 'kafe') head = 'cafe';
  const n = nums.reduce((s, x) => s + x, 0);
  if (root === 'ora' && label !== null) return { text: label + " o'clock", person: '3s', time: true };
  if (n > 1) plural = true;
  const verbN = nounA && canBeVerb(nounA) && !nounA.entries.some(e => posList(e.p)[0] === 'n') && /ing\b/.test(head) && !nounSenses(senseEntry(nounA, 'v')).length;
  const mass = MASS.has(head) || verbN;
  const q = qdet[0];
  if (q === 'manige' || q === 'venigu') plural = !mass;
  if (['mera', 'minda', 'genu'].includes(q)) plural = !mass;
  if (q === 'aro' && !(head === 'person' || TIME_N.has(root)) && plural !== true) plural = !mass;
  if (q === 'anda' && !n && !plural) { /* another cat */ }
  if (q === 'aro' && head === 'person' && !adjs.length && !dem) return { text: 'everyone', person: '3s', pron: true };
  if (q === 'aro' && head === 'thing' && !adjs.length && !dem) return { text: 'everything', person: '3s', pron: true };
  if (plural && !name) head = enPlural(head);
  if (head === 'people' || PL_IRR[head] === head && !['fish', 'sheep', 'deer', 'news'].includes(head)) plural = true;
  const seen = env.seen && env.seen.has(root), sup = adjT.some(t => /^(most |first|second|third|best)|[^aeiou]est$|th$/.test(t));
  let det = '';
  const noDet = plural || mass || name || /^[A-Z]/.test(head) && head !== 'I' || head === 'home' || /^(spring|summer|autumn|winter|noon|midnight)$/.test(head) && !adjT.length || isNameR(nounA || {}) && /ing$/.test(head);
  if (half) det = 'half' + (noDet ? '' : ' a');
  else if (wh) det = 'which';
  else if (dem) det = (plural && !(PL_IRR[head] === head && !plural) ? (dem === 'this' ? 'these' : 'those') : dem) + (n ? ' ' + (n <= 10 ? NUM_EN[n] : n) : '');
  else if (q) {
    det = q === 'aro' ? (plural || mass ? 'all' : 'every') : q === 'manige' ? (dq.includes('hu') ? 'how ' + (mass ? 'much' : 'many') : (dq.includes('sere') ? 'very ' : '') + (mass ? 'a lot of' : 'many')) : q === 'venigu' ? (mass ? 'a little' : 'a few') : q === 'anda' ? (plural || mass ? 'other' : role === 'def' ? 'the other' : 'another') : q === 'mera' ? 'more' : q === 'minda' ? (mass ? 'less' : 'fewer') : gloss1(q);
  } else if (n) det = n <= 10 ? NUM_EN[n] : String(n);
  else if (role === 'bare' || role === 'poss' && noDet) det = '';
  else if (UNIQUE.has(root) && !adjs.length) det = 'the';
  else if (label !== null) det = '';
  else if (role === 'def') det = noDet && !(plural && false) ? (seen && !name ? 'the' : '') : 'the';
  else if (sup && !name) det = 'the';
  else if (!noDet) det = role === 'obj' || role === 'pred' ? (role === 'obj' && (seen || env.imp && !isAnimate(root) && UNIQUE_AT_HOME.has(root)) ? 'the' : 'a') : 'the';
  else if (seen && !name && role !== 'pred') det = 'the';
  if (env.seen && root && !name && role !== 'pred' && role !== 'poss') env.seen.add(root);
  let text = [det, ...adjT, ...relMods, ...mods, head].filter(Boolean).join(' ');
  if (label !== null) text += ' ' + label;
  text = text.replace(/^a ([aeio]|u(?!ni|se))/, 'an $1') + thanT;
  return { text, person: plural ? '3p' : '3s', plural, name, root };
}
function ordinal(n) { return n === 1 ? 'first' : n === 2 ? 'second' : n === 3 ? 'third' : n === 5 ? 'fifth' : n === 8 ? 'eighth' : n === 9 ? 'ninth' : NUM_WORD(n) + (n <= 10 ? 'th' : n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'); }
// who sings / that I saw / where I live
function relE(c, animate, head, env) {
  const place = head && ['Town & travel', 'Home & things'].includes(((head[0] || {}).entries || [{}])[0]?.s) , vb = c.verbs[c.verbs.length - 1];
  const intr = vb && INTRANS.has(vb.root), hn = (head || []).find(a => posOf(a) === 'n');
  // the missing piece is an owner: kato de onu su zomori dato peso
  if (c.subj && c.subj.words.some(a => a.root === 'onu') && c.subj.words.some(a => a.func && a.root === 'de') && c.subj.words[c.subj.words.length - 1].root === 'onu') {
    const own = c.subj.words.slice(0, -2); const s = npE(own, 'bare', env);
    return 'whose ' + clauseE({ ...c, subj: { words: own } }, { embedded: true, subjText: s.text }, env);
  }
  if (!c.subj) return (animate ? 'who ' : 'that ') + clauseE({ ...c, subj: c.subj }, { rel: true, person: head && (head.some(a => a.pre.includes('ju')) || head.some(a => a.num > 1)) ? '3p' : '3s' }, env);
  const s = clauseE(c, { embedded: true, gap: c.obj ? false : animate ? 'who' : 'that', watch: /film|television|game|movie/.test(((hn || {}).entries || [{}])[0]?.m || '') }, env);
  if (hn && TIME_N.has(hn.root)) return s;
  if (c.obj || intr && !c.goals.length) { const strand = !place && !c.obj && intr ? '' : ''; return (place || c.obj && true ? 'where ' : 'that ') + s + strand; }
  return 'that ' + s;
}
function timeE(ws, env) {
  const r0 = ws[0].root, n = ws.find(a => TIME_N.has(a.root));
  if (ws.length === 1 && TIME_ADV.has(r0)) return { nun: 'now', hoite: 'today', gesuta: 'yesterday', imogen: 'tomorrow' }[r0];
  if (TIME_ADV.has(r0) && n) { const g = nounGloss(n); return r0 === 'gesuta' ? (g === 'night' ? 'last night' : 'yesterday ' + g) : r0 === 'imogen' ? 'tomorrow ' + g : r0 === 'hoite' ? (g === 'night' ? 'tonight' : 'this ' + g) : g; }
  if (n && n.root === 'kere') {
    const k = ws.find(a => a.num !== null && a !== n); if (ws[0].root === 'aro') return 'every time'; if (ws[0].root === 'hu') return 'how many times'; if (ws[0].root === 'manige') return 'many times';
    return k ? (k.num === 1 ? 'once' : k.num === 2 ? 'twice' : (NUM_EN[k.num] || k.num) + ' times') : 'one time';
  }
  if (ws[0].clause && n && n.root === 'tenpo') return npE(ws, 'def', env).text.replace(/^(?!the)/, 'the ').replace(/^the time/, 'the time');
  if (!n) { const x = npE(ws, 'obj', env); return x ? x.text : ''; }
  if (ws.length === 1 && (DAYS.has(n.root) || MONTHS.has(n.root))) return (DAYS.has(n.root) ? 'on ' : 'in ') + cap(nounGloss(n));
  if (ws.length === 1 && !n.pre.length) { const g = nounGloss(n); return ['mogen', 'aben'].includes(n.root) ? 'in the ' + g : n.root === 'nota' ? 'at night' : n.root === 'midagu' ? 'at noon' : ['vesuna', 'soma', 'oton', 'vinta'].includes(n.root) ? 'in ' + g : 'in the ' + g; }
  const x = npE(ws, 'obj', env).text;
  if (ws.length === 2 && n === ws[0] && ws[1].num !== null) return "at " + x;
  if (ws.length === 2 && ws[0].root === 'un' && env.past1 && ['dagu', 'nota', 'mogen', 'aben'].includes(ws[1].root)) return x;
  if (ws.some(a => a.num !== null) && ['dagu', 'ora', 'minuta', 'sekun', 'wiku', 'anyo', 'runa'].includes(n.root)) return 'for ' + x;
  return x;
}
function ppE(u, env, motion) {
  const { p, words } = u;
  if (!words || !words.length) return PREPS[p] || PLACE_ADV[p] || p;
  if (words[0].clause && !words[0].rel) {
    const c = words[0].clause;
    if (p === 'poru') return !c.subj ? 'to ' + clauseE(c, { inf: true }, env) : 'so that ' + clauseE(c, { embedded: true }, env);
    return ({ bifo: 'before', posu: 'after', bisu: 'until', fon: 'since', minu: 'without' }[p] || PREPS[p]) + ' ' + clauseE(c, { embedded: true }, env);
  }
  const n = words.find(a => TIME_N.has(a.root)), num = words.find(a => a.num !== null && a.suf !== 'esu');
  const isVerbN = words.length && canBeVerb(words[0]) && !words[0].entries.some(e => posList(e.p)[0] === 'n') && !nounSenses(senseEntry(words[0], 'v')).length;
  if (p === 'poru' && isVerbN && !words.some(a => a.root === 'de')) return 'to ' + vbase(words[0]);
  if (n && num && words[0] === num && (p === 'bifo' || p === 'posu')) {
    const g = nounGloss(n);
    if (num.num === 1 && ['wiku', 'anyo', 'runa'].includes(n.root)) return (p === 'bifo' ? 'last ' : 'next ') + (n.root === 'runa' ? 'month' : g);
    const x = npE(words, 'obj', env).text; return p === 'bifo' ? x.replace(/^one /, 'a ') + ' ago' : (env.past0 ? 'after ' : 'in ') + x;
  }
  if (p === 'in') {
    const a = words[0];
    if (a.root === 'dito' && words.length === 1) return 'here'; if (a.root === 'dato' && words.length === 1) return 'there'; if (a.root === 'wara') return 'where';
    if (words.length === 1 && AT_PLACE[a.root] && !a.pre.length && !(env.there && a.root === 'hausu')) return AT_PLACE[a.root];
    if (words.length === 1 && (DAYS.has(a.root) || MONTHS.has(a.root))) return (DAYS.has(a.root) ? 'on ' : 'in ') + cap(nounGloss(a)) + (a.pre.includes('ju') ? 's' : '');
    if (words.length === 1 && TIME_N.has(a.root)) return timeE([{ ...a, loc: false }], env);
    if (words.length === 1 && isNameR(a) && /(day|January|February|March|April|May|June|July|August|September|October|November|December)$/i.test(nameE(a.w))) return (/day$/i.test(a.w.replace('»', '')) ? 'on ' : 'in ') + nameE(a.w);
    if (words.length === 1 && ['sutoran', 'kusuto', 'eiran', 'farumu', 'fuba'].includes(a.root)) return 'on ' + npE([{ ...a, loc: false }], 'def', env).text;
    if (words.length === 1 && ['doa', 'fene', 'burike', 'sutashon'].includes(a.root) && !a.pre.length) return 'at the ' + nounGloss(a);
    if (a.num !== null && words.length === 1) return 'in ' + a.num;
    if (a.root === 'ora') return 'at ' + npE(words, 'def', env).text;
    const s = npE(words.map((x, k) => k ? x : { ...x, loc: false }), 'def', { ...env, place: true }); if (n && words.length > 1 && (n.root === 'dagu')) return 'on ' + s.text; return 'in ' + s.text;
  }
  if (isVerbN && words.length === 1) return ({ bifo: 'before', posu: 'after', minu: 'without', poru: 'for' }[p] || PREPS[p] || p) + ' ' + enIng(vbase(words[0]));
  const o = npE(words, p === 'poru' || p === 'minu' ? 'obj' : 'def', env); if (!o) return PREPS[p] || p;
  if (p === 'omu' && env.of) return 'of ' + o.text;
  const word = p === 'supura' && motion ? 'over' : p === 'fon' && (n || TIME_ADV.has(words[0].root)) ? 'since' : p === 'supura' && false ? 'above' : PREPS[p] || PLACE_ADV[p] || p;
  if (words[0].root === 'dito' && words.length === 1) return word + ' here';
  if (words[0].root === 'dato' && words.length === 1 && ['fon', 'nahe', 'feren'].includes(p)) return word + ' there';
  if (TIME_ADV.has(words[0].root)) return word + ' ' + timeE(words, env);
  return word + ' ' + o.text;
}
function vbase(a) {
  if (isNameR(a)) return nameE(a.w);
  if (VERB_EN[a.root]) return VERB_EN[a.root];
  const e = senseEntry(a, 'v');
  if (!e) return a.w;
  return senses(e.m)[0];
}
const ADV_FREQ = { ime: 'always', nimere: 'never', ofute: 'often', seruten: 'rarely', shon: 'already', fasuto: 'almost', virukin: 'really', gerade: 'just', aren: 'only', gantsu: 'completely' };
const ADV_FRONT = { mogu: 'maybe', dane: 'then' };
const ADV_END = { noku: 'still', sere: 'very much', ausu: 'out', upu: 'up', samen: 'together', vide: 'again', barudu: 'soon', supeto: 'late', furoge: 'early', geren: 'gladly', nahe: 'nearby', feren: 'far away', genu: 'enough', mera: 'more', minda: 'less', masima: 'most', hinta: 'at the back', forune: 'in front', rinku: 'to the left', rehitsu: 'to the right', ribe: 'preferably' };
const ADV_ADJ = { light: 'easily', gudo: 'well', rapa: 'fast', harudo: 'hard', maru: 'badly' };
const lyE = g => ADV_ADJ[g] || ({ fast: 'fast', good: 'well', hard: 'hard', high: 'high', long: 'long', loud: 'loudly', bad: 'badly', noisy: 'loudly' }[g]) || (/y$/.test(g) && g.length > 3 ? g.slice(0, -1) + 'ily' : /le$/.test(g) ? g.slice(0, -1) + 'y' : /ic$/.test(g) ? g + 'ally' : g + 'ly');
const CONTRACT = { 'will not': "won't", 'do not': "don't", 'does not': "doesn't", 'did not': "didn't", 'cannot': "can't", 'could not': "couldn't", 'must not': "mustn't", 'will not be able to': "won't be able to", 'will not have to': "won't have to", 'did not have to': "didn't have to", 'have not': "haven't", 'has not': "hasn't", 'would not': "wouldn't", 'is not': "isn't", 'are not': "aren't", 'was not': "wasn't", 'were not': "weren't" };
const beForm = (person, tense) => tense === 'fut' ? 'will be' : tense === 'past' ? (person === '3s' || person === '1s' ? 'was' : 'were') : person === '1s' ? 'am' : person === '3s' ? 'is' : 'are';

const BE_IT = new Set(['sira', 'miri', 'rapa', 'kuroku', 'sutarukku', 'furi', 'gurado']);   // "Be quiet!", but "Beautiful!"
// One clause -> English. o.embedded: inside a bigger sentence; o.rel: the subject is the noun before "who";
// o.inf: "to ..."; o.unreal: the main half of "if I were ..."
function clauseE(c, o, env) {
  env = { ...env };
  if (c.q && !c.verbs.length && c.pred && c.pred.length === 1 && isPronR(c.pred[0]) && !['wi'].includes(c.pred[0].root) && !c.pred[0].pre.some(p => p !== 'ju') && c.subj && c.subj.words.length === 1 && c.subj.words[0].root === 'wi') c = { ...c, subj: { words: c.pred }, pred: c.subj.words };   // Wi su tu kue? = who are you
  const verbs = c.verbs.slice(), first = verbs[0];
  const carrier = verbs.find(a => a.pre && a.pre.some(x => x !== 'ju'));
  const pres = carrier ? carrier.pre : c.pred && c.pred.length ? (c.pred.find(a => a.pre && a.pre.some(p => p !== 'ju')) || c.pred[0]).pre || [] : c.prepPre || [];
  const tense = pres.includes('zo') ? 'past' : pres.includes('zi') ? 'fut' : 'pres';
  let neg = pres.includes('nyu');
  const neg2 = verbs.length > 1 && carrier === verbs[1] && first.root === 'muse' && pres.includes('nyu'); if (neg2) neg = false;
  const adv = c.adv.slice(), q = c.q && !o.embedded && !o.rel;
  let subj = c.subj ? npE(c.subj.words, o.subjText ? 'bare' : 'subj', env) : null;
  if (subj && c.subj.timeWord) subj = { text: timeE(c.subj.words, env), person: '3s' };
  if (o.subjText && subj) subj.text = o.subjText;
  const imp = !subj && !o.rel && !o.inf && verbs.length && !q && tense === 'pres' && !['kan', 'muse', 'vori'].includes(first.root);
  const person = o.rel ? o.person : subj ? (subj.key === 'jumi' ? '1p' : subj.person) : verbs.length ? (q ? '2' : 'none') : '3s';
  if (subj && c.subj.words.length === 1 && ['regen', 'sunegu', 'hagere'].includes(subj.root) && verbs.length && verbs[verbs.length - 1].root === 'fare') { subj = { text: 'it', person: '3s', pron: true, key: 'eto', weather: { regen: 'rain', sunegu: 'snow', hagere: 'hail' }[subj.root] }; }
  env.self = subj && subj.key ? { mi: 'myself', tu: 'yourself', ono: 'himself', ona: 'herself', eto: 'itself', jumi: 'ourselves', jutu: 'yourselves' }[subj.key] || 'themselves' : subj && !subj.plural && subj.root && (!isAnimate(subj.root) || (byRinga[subj.root] || [{}])[0].s === 'Animals') ? 'itself' : imp || person === '2' ? 'yourself' : 'themselves';
  env.selfPoss = subj && subj.key ? PRON_EN[subj.key][2] : imp || person === '2' ? 'your' : 'their';
  // hogu is "tall" of people, animals and trees; purima is "best" of friends
  if (c.pred && subj && (subj.pron && subj.key !== 'eto' || subj.name || isAnimate(subj.root || '') || ['tere'].includes(subj.root))) c.pred.forEach(a => { if (a.root === 'hogu') a.tall = true; });
  if (subj && subj.clause && c.pred && !verbs.length && !q && !c.predDone) { return clauseE({ ...c, subj: null, predDone: true }, { ...o, it: true }, env) + ' ' + subj.text; }
  if (c.pred && (!subj || subj.key === 'eto' || subj.clause || ['ringa', 'dito', 'tesuto', 'gerundo'].includes(subj.root) || subj.pron && !['mi', 'tu'].includes(subj.key) || c.subj && canBeVerb(c.subj.words[0]))) c.pred.forEach(a => { if (a.root === 'reti') a.easy = true; });
  const subjText = subj ? subj.text : person === '2' ? 'you' : '';
  const lets = subj && subj.key === 'jumi' && c.excl && !(verbs[0] && verbs[0].root === 'vori') && verbs.length && tense === 'pres' && !q;
  const s3 = person === '3s';
  const obj = c.obj ? npE(c.obj.words, 'obj', { ...env, imp, past: tense === 'past' }) : null;
  const subjWh = subj && /^(who|what|which|whose|how many|how much)\b/.test(subjText) && !o.embedded;
  const isWhNP = ws => ws && ws.some(a => (['wato', 'wi'].includes(a.root) || a.root === 'hu') && !a.clause);
  let lead = '', objText = obj ? obj.text : '';
  const tail = [], mid = [], front = [];
  // --- the small words
  const nun = c.times.some(ws => ws.length === 1 && ws[0].root === 'nun');
  let k0 = 0; const times = []; for (const ws of c.times) { if (isWhNP(ws) || ws[0].root === 'wato') { lead = timeE(ws, env); continue; } times.push(timeE(ws, { ...env, past1: k0++ === 0 && c.timeFirst })); }
  for (const r of adv) {
    if (r === 'vide' && verbs.length && ['komen', 'va', 'gibu'].includes(verbs[verbs.length - 1].root)) tail.unshift('back');
    else if (ADV_FRONT[r]) front.push(ADV_FRONT[r]);
    else if (r === 'noku') (neg ? tail : mid).push(neg ? 'yet' : 'still');
    else if (r === 'aren' && !(c.verbs.length)) tail.push('alone');
    else if (r === 'aren') tail.push('alone');
    else if (r === 'barudu' && tense === 'fut') tail.push('soon');
    else if (r === 'sere' && !objText && verbs.length && !['ribu', 'mage', 'hasa', 'vori', 'nodi'].includes(verbs[verbs.length - 1].root)) tail.push('a lot');
    else if (ADV_FREQ[r]) mid.push(ADV_FREQ[r]);
    else tail.push(ADV_END[r] || gloss1(r) || r);
  }
  if (neg && mid.includes('never')) neg = false;
  const mj = c.manner ? c.manner.findIndex(a => a.func && a.root === 'e') : -1;
  const mannerE = mj > 0 ? lyE(adjE(c.manner.slice(0, mj)).text) + ' and ' + lyE(adjE(c.manner.slice(mj + 1)).text) : '';
  if (mannerE) tail.push(mannerE);
  else if (c.manner) {
    const ws = c.manner, a = ws[ws.length - 1];
    if (posOf(a) === 'adj') {
      const vv = verbs[verbs.length - 1], sense = ['fuere', 'guke', 'sumaku', 'geruhu'].includes(vv.root) && !c.obj && !['sira', 'rangusa', 'rapa', 'ofute'].includes(a.root) || isNameR(vv);
      const base = a.suf === 'ji' ? 'like a ' + (senses(a.noun.m)[0]) : sense ? adjGloss(a) : lyE(adjGloss(a));
      const deg = ws.slice(0, -1).map(d => d.root), dw = deg.map(d => ({ sere: 'very', mera: 'more', minda: 'less', hu: 'how', samu: 'as', genu: '', fasuto: 'almost' })[d] ?? '').filter(Boolean).join(' ');
      const text = deg.includes('mera') && ['fast', 'hard', 'long', 'high'].includes(base) ? enCompare(base, false) : deg.includes('mera') && base === 'well' ? 'better' : (dw ? dw + ' ' : '') + base + (deg.includes('genu') ? ' enough' : '');
      if (deg.includes('hu')) lead = text; else tail.unshift(aAn(text));
    } else { const t = adjE(ws).text; if (/how/.test(t)) lead = t; else tail.push(t.replace(/^many$/, 'a lot').replace(/^few$/, 'a little')); }
  }
  // --- places, goals, means
  const goalV = verbs.length ? verbs[verbs.length - 1].root : '';
  const goals = [], places = []; let inner = '';
  for (const g of c.goals) {
    if (isWhNP(g) || g[0].root === 'wara') { lead = g[0].root === 'wara' ? 'where' : npE(g, 'obj', env).text; if (g[0].root !== 'wara') goals.push('to'); continue; }
    if (g.length === 1 && g[0].root === 'dito') { goals.push('here'); continue; } if (g.length === 1 && g[0].root === 'dato') { goals.push('there'); continue; }
    if (g.length === 1 && g[0].root === 'hausu' && !g[0].pre.length) { goals.push('home'); continue; }
    if (g.length === 1 && g[0].root === 'shure') { goals.push('to school'); continue; }
    const n = npE(g, isAnimate(g[0].root) ? 'subj' : 'def', { ...env, place: true }), t = n.pron ? npE(g, 'obj', env).text : n.text;
    if (goalV === 'furaga' && obj) inner = t; else if ((n.pron || goalV === 'sage') && GIVING.has(goalV) && (c.obj || goalV === 'sage') && !(obj && obj.pron && !obj.clause)) inner = t; else goals.push((goalV === 'intora' ? '' : goalV === 'ankomu' ? 'at ' : 'to ') + t);
  }
  for (const u of c.pps) { if (u.words && u.words[0] && u.words[0].root === 'wara') { lead = 'where'; if (u.p !== 'in') places.push(PREPS[u.p]); continue; } if (isWhNP(u.words) && !(u.words[0] || {}).clause) { lead = npE(u.words, 'obj', env).text; places.push(PREPS[u.p] || u.p); continue; } places.push(ppE(u, { ...env, past0: tense === 'past', there: verbs.length === 1 && first.root === 'esuta' && !c.placeLast, of: !verbs.length && c.pred && c.pred.some(a => ['tima', 'puraudo', 'jarusu'].includes(a.root)) }, verbs.length && ['furai', 'va', 'ran'].includes(verbs[verbs.length - 1].root))); }
  for (const g of c.instr) {
    if (isWhNP(g)) { lead = npE(g, 'obj', env).text; places.push('with'); continue; }
    const x = npE(g, 'obj', env), veh = (g[g.length - 1].entries[0] || {}).s === 'Town & travel' && !isAnimate(g[0].root); places.push((veh ? 'by ' : 'with ') + (veh ? npE(g, 'bare', env).text : x.text));
  }
  if (c.also === true || c.alsoNP || c.subj && c.subj.also || c.obj && c.obj.also) tail.push('too');
  const wh0 = c.wh[0]; if (wh0) lead = { wen: 'when', wa: 'why', hu: 'how', wara: 'where', 'wara na': 'where' }[wh0] || lead;
  const whObj = c.obj && isWhNP(c.obj.words) && !c.obj.words[0].clause; if (whObj) { lead = objText; objText = ''; }
  const whIn = !lead && c.obj && c.obj.words[0].clause && !c.obj.words[0].rel && q;
  // --- the verb
  let clause;
  const place = [...goals, ...tail, ...places, ...times.filter(t => !(t === 'now' && false))];
  if (o.unreal === 'main' && tense === 'fut') return finish('would');
  if (o.unreal === 'mainPast' && tense === 'past') return finish('would have');
  return finish(null);

  function finish(would) {
    const inv = q && !subjWh;
    let vtext, aux = '';
    if (!verbs.length) {
      // no verb: identity or quality ("X su Y")
      let pred = '', be = beForm(o.rel ? o.person : person, tense); if (would) be = would === 'would have' ? 'would have been' : 'would be'; if (o.unreal === 'if') be = 'were'; if (o.unreal === 'ifPast') be = 'had been';
      let thanT = c.than ? ' than ' + npE(c.than, 'obj', env).text : '';
      if (c.bare.length > 1 && !subj && !c.obj && c.bare.every(u => u.words.some(a => posOf(a) === 'n'))) return c.bare.map(u => npE(u.words, 'pred', env).text).join(', ');
      if (c.pred) {
        const ws = c.pred.map(a => a.pre.length ? { ...a, pre: a.pre.filter(p => p === 'ju') } : a);
        const age = ws.length === 2 && ws[0].num !== null && ws[1].root === 'anyo' || ws.length === 3 && ws[1].root === 'anyo' && ws[2].root === 'aruto';
        if (age) pred = ws[0].num + (subj && !subj.pron && !isAnimate(subj.root || '') ? ' years old' : ' years old');
        else if (ws[0].root === 'samu' && ws[1] && posOf(ws[1]) !== 'adj' && posOf(ws[1]) !== 'adv') pred = 'the same as ' + npE(ws.slice(1), 'obj', env).text;
        else if (ws[0].root === 'wara') pred = 'where';
        else { const x = npE(ws, 'pred', env); pred = x ? x.text : ''; if (x && ws[0].root === 'masima' && x.adj) pred = 'the ' + pred; if (x && isWhNP(ws) && !ws[0].clause) { lead = pred; pred = ''; } }
      } else if (c.predAdvWord) pred = ADV_END[c.predAdvWord] || gloss1(c.predAdvWord);
      else if (!subj && !lead) { const x = [...times, objText, ...goals, ...places, ...tail].filter(Boolean).join(' '); return front.concat(x).join(' '); }
      else if (!places.length && !lead && !goals.length && !c.obj) return front.concat([subjText, ...place]).filter(Boolean).join(' ');
      if (c.obj && !c.pred) return [subjText + ',', objText, ...place].join(' ');
      if (o.inf) return [neg ? 'not be' : 'be', ...mid, pred + thanT, ...place].filter(Boolean).join(' ');
      if (!subj && !o.rel && !o.inf) {
        if (q) { if (lead) return [lead, ...place].join(' '); return [pred, ...place].join(' '); }
        const isAdj = c.pred && c.pred.every(a => ['adj', 'adv'].includes(posOf(a)) || a.func);
        if (c.excl && isAdj && tense === 'pres' && (neg || c.pred.length === 1 && BE_IT.has(c.pred[0].root))) return [neg ? "don't be" : 'be', pred, ...place].join(' ');
        if (c.excl && isAdj && tense === 'pres') return [pred, ...place].join(' ');
        if (o.it || isAdj || neg || tense !== 'pres') return [...front, 'it ' + be + (neg ? ' not' : ''), pred + thanT, ...place].filter(Boolean).join(' ');
        return [...front, pred.replace(/^an? /, ''), ...place].join(' ');
      }
      const nb = neg ? (/^will be|^would be|^would have|^had/.test(be) ? be.replace(' ', ' not ') : be + ' not') : be;
      if (inv) {
        const [b1, ...b2] = be.split(' '), mainL = lead ? [lead, b1] : [b1];
        return [...mainL.map((x, k) => k === mainL.length - 1 && neg ? CONTRACT[b1 + ' not'] || b1 + ' not' : x), subjText, ...b2, ...mid, pred + thanT, ...place].filter(Boolean).join(' ');
      }
      return [...front, o.embedded ? lead : lead, o.rel ? '' : subjText, nb, ...mid, pred + thanT, ...place].filter(Boolean).join(' ');
    }
    // esuta: there is / is somewhere
    if (verbs.length === 1 && first.root === 'esuta') {
      const n0 = c.subj && c.subj.words, def = subj && (subj.pron || subj.name || /^(the|my|your|his|her|its|our|their|this|that|these|those|all|every)\b|'s /.test(subjText) && (env0Seen(n0) || c.subjLast || n0.length === 1 && UNIQUE.has(n0[0].root))) && !/^(some|no|every)(one|thing|body)/.test(subjText);
      let be = beForm(person, tense); if (would) be = 'would be';
      const nb = neg ? (/ be$/.test(be) ? be.replace(' be', ' not be') : be + ' not') : be, [b1, ...b2] = be.split(' ');
      if (q && /^(who|what|which|whose)\b/.test(subjText) && !lead && place.length) return [...front, subjText, nb, ...mid, ...place].filter(Boolean).join(' ');
      if (o.rel) return [nb, ...mid, ...place].join(' ');
      if (lead) return o.embedded ? [lead, subjText, nb, ...place].filter(Boolean).join(' ') : [lead, neg ? CONTRACT[b1 + ' not'] || b1 + ' not' : b1, subjText, ...b2, ...place].filter(Boolean).join(' ');
      const hasPlace = c.pps.some(u => u.p !== 'poru' && u.p !== 'minu') || c.adv.some(r => PLACE_ADV[r]);
      if (def || c.placeLast || o.inf) { if (q) return [neg ? CONTRACT[b1 + ' not'] : b1, subjText, ...b2, ...mid, ...place].join(' '); return [...front, o.inf ? 'be' : subjText + ' ' + nb, ...mid, ...place].filter(Boolean).join(' '); }
      if (!hasPlace && !q && !neg && !(o.embedded && !o.rel) && !(subj && subj.plural) && subj && !c.times.length) return [...front, subjText, nb, ...place].join(' ');
      if (!subj && !lead) return q ? [b1, person === '2' ? 'you' : 'it', ...b2, ...place].join(' ').replace(/^are it/, 'is it') : ['it', beForm('3s', tense) + (neg ? ' not' : ''), ...mid, ...place].join(' ');
      const s0 = npE(n0 || [], 'obj', { ...env, seen: null }) || { text: subjText }, sx = subj && subj.pron ? subjText : s0.text;
      if (q) return [b1, 'there', ...b2, /^(a|an) /.test(sx) || sx === 'something' ? sx : sx.replace(/^the /, ''), ...mid, ...place].join(' ').replace(/there be/, 'there be');
      return [...front, 'there', be, neg ? 'no ' + sx.replace(/^(an?|the) /, '') : sx, ...mid, ...place].join(' ');
    }
    const H = verbs.slice(0, -1), m = verbs[verbs.length - 1];
    let base = subj && subj.weather || vbase(m);
    if ((obj || whObj) && VERB_OBJ[m.root] && !(obj && obj.clause)) base = VERB_OBJ[m.root];
    if (m.root === 'guke' && (c.obj && c.obj.words.some(a => /film|television|game|match|movie|show|series|concert/.test((a.entries[0] || {}).m || '')) || o.watch)) base = 'watch';
    else if (o.gap && VERB_OBJ[m.root] && !obj && !c.goals.length) base = m.root === 'tara' ? (o.gap === 'who' ? 'talk to' : 'speak') : VERB_OBJ[m.root];
    if (m.root === 'torage' && c.obj && c.obj.words.some(a => WORN.test((a.entries[0] || {}).m || ''))) base = 'wear';
    if (m.root === 'tara' && objText && !/^(language|«|[A-Z])|Ringa/.test(objText)) base = 'say';
    if (m.root === 'sage' && inner) base = 'tell';
    if (m.root === 'taku' && adv.includes('ausu') && c.obj && c.obj.words.some(a => ['shu', 'shato', 'hoze', 'manteru', 'shokus'].includes(a.root) || /shoe|sock|shirt|coat|hat|cap|glove|dress|trouser|clothes|scarf|jacket/.test((a.entries[0] || {}).m || ''))) { base = 'take off'; place.splice(0, place.length, ...place.filter(x => x !== 'out')); }
    if (m.root === 'kosute' && false) base = 'cost';
    // forms
    const helpers = H.map(a => a.root), names = H.map(vbase);
    let v0 = names.length ? names[0] : base, restV = '';
    const linkTo = (list) => list.map((x, k) => { const prev = k ? list[k - 1] : null; return x; });
    const inf = [];                                   // what follows the first verb
    if (names.length) {
      const seq = names.slice(1).concat(base), hs = helpers.slice(1);
      let s = seq[seq.length - 1];
      for (let k = seq.length - 2; k >= 0; k--) s = seq[k] === 'can' ? 'be able to ' + s : seq[k] === 'must' ? 'have to ' + s : joinInf(helpers[k + 1], seq[k], s);
      restV = s;
    }
    const ser = c.ser.map(([op, a]) => [op === 'o' ? 'or' : 'and', a]);
    let serTail = ''; const inflectSer = f => { const s = ser.map(([op, a]) => ` ${op} ${f(vbase(a))}`).join(''); if (serOut) { serTail = s; return ''; } return s; };
    const perfect = tense === 'past' && !would && (mid.includes('already') || mid.includes('just') || neg && tail.includes('yet')) && !names.length;
    const prog = tense === 'pres' && nun && !names.length && !STATEV.has(m.root) && !neg && !o.inf && !imp;
    const obT = [inner, objText].filter(Boolean).join(' ');
    let ex = '';
    if (c.before) { const x = c.before.some(a => posOf(a) === 'n') ? npE(c.before, 'pred', env).text : adjE(c.before).text; ex = ' ' + x; }
    const thanT = c.than ? ' than ' + npE(c.than, 'subj', env).text.replace(/^I$/, 'me').replace(/^(he|she|we|they)$/, x => ({ he: 'him', she: 'her', we: 'us', they: 'them' })[x]) : '';
    // "to go to drink coffee"
    const purpose = c.purpose ? ' to ' + [vbase(c.purpose.verbs[0]), c.purpose.obj ? npE(c.purpose.obj.words, 'obj', env).text : ''].filter(Boolean).join(' ') : '';
    const isSee = obj && obj.clause && !obj.clause.q && ['veda', 'hore', 'guke'].includes(m.root) && obj.clause.subj && obj.clause.verbs.length === 1 && !obj.clause.verbs[0].pre.length && tense === 'past' && !STATEV.has(obj.clause.verbs[0].root) && obj.clause.verbs[0].root !== 'esuta';
    const isWant = isSee || obj && obj.clause && !obj.clause.q && ['vori', 'nodi', 'furaga', 'eraube', 'maka', 'mage', 'dosa'].includes(m.root) && obj.clause.subj && c.obj.words.length === 1;
    let ob = obT;
    if (isWant) {                                      // Tu su komen dato obu mi su vori = I want you to come
      const ic = obj.clause, who = npE(ic.subj.words, 'obj', env).text, rest = clauseE({ ...ic, subj: null }, { inf: true }, env).replace(/^be /, x => m.root === 'maka' && !ic.verbs.length ? '' : x);
      if (['eraube', 'maka'].includes(m.root)) base = v0 = m.root === 'eraube' ? 'let' : 'make';
      if (m.root === 'furaga') base = v0 = 'ask';
      ob = who + (['eraube', 'maka'].includes(m.root) || isSee ? ' ' : ic.verbs.some(a => a.pre.includes('nyu')) ? ' not to ' : ' to ') + rest;
    } else if (obj && obj.clause && !obj.clause.q && ['mene', 'denke', 'kereda', 'hopu', 'sage'].includes(m.root) && c.obj.words.length === 1) ob = [inner, objText].filter(Boolean).join(' ');
    if (obj && obj.clause && m.root === 'furaga' && !isWant) { base = 'ask'; if (!names.length) v0 = 'ask'; }
    if (m.root === 'furaga' && inner && !(obj && obj.clause)) { base = 'ask'; if (!names.length) v0 = 'ask'; }
    const serOut = ser.length > 0 && (!!ob || !!c.before) && (names.length === 0 || ser.every(([, a]) => INTRANS.has(a.root)));      // drink coffee and go
    const after = [ob ? ' ' + ob : '', ex, purpose, adv.some(x => ['mera', 'minda'].includes(x)) || c.manner ? '' : thanT].join('');
    const end = (place.length ? ' ' + place.filter(Boolean).join(' ') : '') + (adv.some(x => ['mera', 'minda'].includes(x)) || c.manner ? thanT : '');
    const M = mid.length ? mid.join(' ') + ' ' : '';
    const put = (a, v) => {                             // subject, auxiliary and verb in English order
      const A = a ? a + ' ' : '';
      if (inv && a === 'do' && subj && subj.key === 'jumi' && !lead) a = 'shall';
      if (inv) return `${lead ? lead + ' ' : ''}${CONTRACT[a] || a} ${subjText} ${M}${v}${after}${serTail}${end}`;
      return `${front.length ? front.join(' ') + ' ' : ''}${lead && !subjWh ? lead + ' ' : ''}${o.rel || !subjText ? '' : subjText + ' '}${person === 'none' && a ? (CONTRACT[a] || a) + ' ' : A}${M}${v}${after}${serTail}${end}`;
    };
    if (o.inf) return `${names.length ? joinInf(helpers[0], v0 === 'can' ? 'be able' : v0 === 'must' ? 'have' : v0, restV) : base}${after}${end}`;
    if (lets) return `let's ${neg ? 'not ' : ''}${names.length ? joinInf(helpers[0], v0, restV) : base}${inflectSer(x => x)}${after}${serTail}${end}`;
    if (imp) return `${c.please ? 'please ' : ''}${neg ? "don't " : ''}${mid.length ? mid.join(' ') + ' ' : ''}${names.length ? joinInf(helpers[0], v0, restV) : base}${inflectSer(x => x)}${after}${serTail}${end}`;
    if (m.root === 'gebore' && !names.length) { const bf = would || o.unreal === 'ifPast' ? 'would be' : beForm(person === 'none' ? '3s' : person, tense); return inv ? [lead, bf.split(' ')[0], subjText, ...bf.split(' ').slice(1), 'born' + end].filter(Boolean).join(' ') : [...front, lead, o.rel ? '' : subjText, bf + (neg ? ' not' : ''), 'born' + end].filter(Boolean).join(' '); }
    const S0 = f => f(restV);
    if (v0 === 'can' || v0 === 'must') {
      const can = v0 === 'can', r = restV + inflectSer(x => x);
      if (!restV) return put(neg ? (can ? 'cannot' : 'must not') : v0, '').replace(/ +/g, ' ').trim();
      if (would === 'would have') return put(can ? (neg ? 'could not have' : 'could have') : 'would have had to', can ? S0(enPart) : r);
      if (would || o.unreal === 'main' && tense === 'fut') return put(can ? (neg ? 'could not' : 'could') : 'would', can ? r : 'have to ' + r);
      if (tense === 'past') return can ? put(neg ? 'could not' : 'could', r) : inv || neg ? put('did' + (neg ? ' not' : ''), 'have to ' + r) : put('', 'had to ' + r);
      if (tense === 'fut') return inv && neg ? put('will not', (can ? 'be able to ' : 'have to ') + r) : put('will' + (neg ? ' not' : ''), (can ? 'be able to ' : 'have to ') + r);
      if (!can && neg) return put(s3 ? 'does not' : 'do not', 'have to ' + r);
      return put(can ? (neg ? 'cannot' : 'can') : neg2 ? 'must not' : 'must', r);
    }
    const full = f => names.length ? joinInf(helpers[0], f(v0), restV) : f(base);
    const S = f => full(f) + inflectSer(f);
    if (would === 'would have') return put('would' + (neg ? ' not' : '') + ' have', S(enPart));
    if (o.unreal === 'ifPast' && tense === 'past') return put('had' + (neg ? ' not' : ''), S(enPart));
    if (would) return put('would' + (neg ? ' not' : ''), S(x => x));
    if (perfect) return put((s3 ? 'has' : 'have') + (neg ? ' not' : ''), S(enPart));
    if (prog) return put(beForm(person === 'none' ? '3p' : person, 'pres'), S(enIng));
    if (tense === 'fut') return put('will' + (neg ? ' not' : ''), S(x => x));
    if (inv || neg) return put((tense === 'past' ? 'did' : s3 ? 'does' : 'do') + (neg ? ' not' : ''), S(x => x));
    return put('', S(tense === 'past' ? enPast : s3 ? en3s : x => x));
  }
  function env0Seen(ws) { return !!ws && ws.some(a => a.func && a.root === 'de' || a.root === 'dito' || a.root === 'dato' || a.clause) || !!ws && !!env.before && ws.some(a => env.before.has(a.root)); }
}
// want to drink, like to sing, start to run, stop running, let ... go
function joinInf(h, v, rest) {
  if (['sutopu', 'endo', 'genise', 'buribe'].includes(h)) return v + ' ' + enIng(rest);
  return v + ' to ' + rest;
}

// Words in quotation marks are translated on their own: “Gurashi!” kindu su zosage.
const sayFirst = s => { const m = s.match(/^([A-Za-z]+) ((?:the|a|an|my|your|his|her|our|their) [\p{L} ']+?|\p{Lu}[\p{L}']*(?: \p{Lu}[\p{L}']*)*|(?:[\p{L}]+'s father|he|she|they|I|we))([.!,]?)$/u); return m && verbForm({ w: m[1].toLowerCase(), o: m[1] }, 'past', '3s') ? `${m[2]} ${m[1]}${m[3]}` : s; };
function withQuotes(text, tr) {
  if (!/[“"][^”"\n]*[\s.!?,][^”"\n]*[”"]/.test(text)) return null;
  return text.split(/\n/).map(line => line.split(/([“"][^”"]*[”"])/).filter(s => s.trim()).map((s, k, all) => {
    const m = s.match(/^[“"]([^”"]*)[”"]$/), rest = s.replace(/^[\s,.:]+/, '');
    if (m) { const comma = /,\s*$/.test(m[1]), more = !!all[k + 1]; let t = tr(m[1].replace(/,\s*$/, '')); if (comma) t = t.replace(/[.!]$/, ','); return `“${t}”`; }
    if (!/[\p{L}]/u.test(rest)) return rest;
    const said = k && /^[“"]/.test(all[k - 1]);                     // the quote is what was said
    const say = said && rest.match(/^[^.!?]*\b(said|says|say|asked|asks|shouted|shouts|whispered|whispers|called|calls|answered|answers|replied|replies|thought|thinks|yelled|cried|laughed)\b[^.!?]*[.!,]?/);
    if (say) { const t = tr(sayFirst(say[0].trim()), true), more = rest.slice(say[0].length).trim(); if (t) return t + (more ? ' ' + tr(more) : ''); }
    const colon = /[:,]\s*$/.test(s) && all[k + 1], t = tr(rest.replace(/[:,]\s*$/, ''));
    return colon ? t.replace(/[.!?]$/, '') + (/:\s*$/.test(s) ? ':' : ',') : k ? t.replace(/^(The|A|An|He|She|They|It|We|You|My|Your|His|Her|[A-Z][a-z]+ (?=su\b)) /, x => x.toLowerCase()) : t;
  }).join(' ')).join('\n');
}
// "Now Tiko knows: a dream is ...": the two halves are sentences of their own
function withColon(text, tr) {
  if (!/[\p{L}»]: +\p{L}/u.test(text)) return null;
  return text.split(/\n/).map(line => line.split(/(?<=[\p{L}»]): +(?=\p{L})/u).map((s, k, all) => { const t = tr(s); return k < all.length - 1 ? t.replace(/[.!]$/, '') : t; }).join(': ')).join('\n');
}
function ringaToEn(text) {
  const notes = new Set(), unknown = new Set(), env = { notes, unknown, seen: new Set() };
  const tr = (s, said) => { if (said) return ''; const x = ringaToEn(s); x.notes.forEach(n => notes.add(n)); x.unknown.forEach(n => unknown.add(n)); return x.english; };
  const quoted = withQuotes(String(text), tr) ?? withColon(String(text), tr);
  if (quoted !== null) return { english: quoted, notes: [...notes], unknown: [...unknown] };
  const english = String(text).split(/\n/).map(line => (line.match(/[^.!?]+[.!?]*/g) || []).map(s => s.trim()).filter(s => /[a-z«]/i.test(s)).map(s => {
    env.before = new Set(env.seen);
    s = joinPrefixes(s, notes);
    return sentenceE(ringaTokens(s), (s.match(/[.!?]+$/) || [''])[0], env);
  }).filter(Boolean).join(' ')).join('\n').trim();
  return { english, notes: [...notes], unknown: [...unknown] };
}
// words of one sentence, analyzed. Capitals inside the sentence that are not Ringa words are names.
function ringaTokens(s) {
  const raw = s.replace(/[.!?]+$/, '').replace(/[“”"()]/g, '').replace(/;|:|\s[–—-]+\s/g, ',').match(/(?:[Nn]yu|[Zz]o|[Zz]i|[Ii]n-|[Jj]u)*«[^»]*»|[\p{L}][\p{L}'-]*|\d+|,/gu) || [];
  return raw.map((t, k) => {
    if (t === ',') return { comma: true, w: ',' };
    if (/^\d+$/.test(t)) return { w: t, root: t, pre: [], suf: '', entries: [], loc: false, func: null, num: +t };
    if (/^(in-)?((nyu|zo|zi|ju)*)«/i.test(t)) t = t.replace(/«(.)/, (x, y) => '«' + y.toLowerCase());
    const m = t.match(/^(in-)?((?:nyu|zo|zi|ju)*)«([^»]*)»$/i);
    const nm = !m && t.match(/^(in-)?(\p{Lu}.*)$/iu);
    const isName = nm && /^\p{Lu}/u.test(nm[2]) && !isKnown(t) && (k > 0 || !!nm[1] || !/^(nyu|zo|zi|ju)/i.test(t));
    if (m || isName) return { w: '«' + (m ? m[3] : nm[2]) + '»', orig: t, root: (m ? m[3] : nm[2]).toLowerCase(), pre: m ? (m[2].toLowerCase().match(/nyu|zo|zi|ju/g) || []) : [], suf: '', entries: [], loc: !!(m ? m[1] : nm[1]), func: null, num: null, name: !m };
    return analyze(t);
  });
}
const INTJ = { hayo: 'hello', chao: 'bye', gurashi: 'thank you', padon: 'sorry', verukon: 'welcome', vau: 'wow', aa: 'ah', ya: 'yes', nei: 'no', oke: 'okay', buravo: 'bravo' };
const SETR = { 'mogen gudo': 'good morning', 'nota gudo': 'good night', 'aben gudo': 'good evening', 'dagu gudo': 'good day', 'mi anka': 'me too', 'tu anka': 'you too', 'tu su hu kue': 'how are you', 'ora su wato kue': 'what time is it', 'hu maka kue': 'how is it done', 'gudo doma': 'sleep well', 'guruku gudo': 'good luck', 'ya po': 'yes, please', 'imogen ya': 'see you tomorrow', 'herupu po': 'help, please', 'po': 'please', 'furaga po': 'please', 'gusuta ya': 'tasty, right', 'dagu gurado': 'happy birthday' };
function sentenceE(toks, endMarks, env) {
  const end = endMarks.includes('?') ? '?' : endMarks.includes('!') ? '!' : endMarks[0] || '.';
  const pre = [];
  while (toks.length) {
    const t = toks[0];
    if (t.comma) { toks.shift(); continue; }
    if (t.root === 'sere' && toks[1] && toks[1].root === 'gurashi') { pre.push('thank you very much'); t.role = toks[1].role = 'other'; toks.splice(0, 2); continue; }
    if (t.root === 'gurashi' && toks[1] && toks[1].root === 'poru') { t.role = toks[1].role = 'other'; const rest = toks.slice(2); markAll(rest, 'other'); toks.length = 0; pre.push('thank you for ' + npE(rest, 'def', env).text); break; }
    if (INTJ[t.root] && !t.pre.length && !(toks[1] && ['su', 'obu', 'tema', 'na', 'de'].includes(toks[1].root))) { pre.push(INTJ[t.root]); t.role = 'other'; toks.shift(); if (['hayo', 'chao', 'gurashi', 'padon'].includes(t.root) && toks[0] && !toks[0].comma && (!toks[1] || toks[1].comma) && (isNameR(toks[0]) || posOf(toks[0]) === 'n' && !canBeVerb(toks[0]))) { const n = toks.shift(); n.role = 'other'; pre.push(pre.pop() + ', ' .trim().replace(',', ' ') + (isNameR(n) ? nameE(n.w) : npE([n], 'bare', env).text)); } if (toks[0] && toks[0].root === 'po' && toks.length === 1) { toks[0].role = 'part'; toks.shift(); } continue; }
    if (toks[1] && SETR[t.root + ' ' + toks[1].root] && !t.pre.length && (!toks[2] || toks[2].comma) && toks.length > 2) { pre.push(SETR[t.root + ' ' + toks[1].root]); toks.splice(0, 2); continue; }
    break;
  }
  let body = '', q = end === '?' || toks.some((t, k) => t.root === 'kue' && k === toks.length - 1);
  const key = toks.filter(t => !t.comma).map(t => (t.w || '').toLowerCase()).join(' ');
  if (SETR[key]) { body = SETR[key]; q = q && !/^(sleep|good|hello)/.test(body); readClause(toks, env); }
  else if (toks.length) body = joinE(toks, { q, excl: end === '!' || toks.some(t => t.root === 'po') }, env);
  body = aAn(body.replace(/\s+/g, ' ').trim());
  const parts = [];
  if (pre.length) parts.push(cap(pre.join(', ')) + (body ? ',' : end === '?' ? '?' : endMarks[0] === '.' && !/^(hello|bye|bravo|wow)/.test(pre[0]) ? '.' : '!'));
  if (body) parts.push((pre.length ? body : cap(body)) + (q || / right$/.test(body) && toks.some(t => t.root === 'ya') ? '?' : end === '!' ? '!' : '.'));
  return parts.join(' ');
}
// zi va -> ziva, in hausu -> in-hausu: the prefixes are written joined (grammar §3)
function joinPrefixes(s, notes) {
  const t = s.replace(/(^|\s)in (?=\p{L})/giu, (m, x) => x + (/I/.test(m) ? 'In-' : 'in-')).replace(/(^|\s)(nyu|zo|zi|ju) (?=[\p{L}«])/giu, '$1$2').replace(/(^|\s)(nyu)(zo|zi) (?=[\p{L}«])/giu, '$1$2$3');
  if (t !== s) notes.add('Prefixes are written together with their word: nyueda, ziva, jukato, in-hausu.');
  return t;
}
const isW2 = (t, r) => !!t && !t.comma && t.root === r && !t.pre.length && !t.loc;
// Join clauses: kauza, aga, wen end their clause; aba, darumu, dane, e stand between
function joinE(T, f, env) {
  while (T.length && T[0].comma) T = T.slice(1);
  if (!T.length) return '';
  for (const [r, en] of [['aba', 'but'], ['darumu', 'so'], ['dane', 'then'], ['e', 'and']]) if (isW2(T[0], r) && T.length > 1) { T[0].role = 'other'; return en + ' ' + joinE(T.slice(1), f, env); }
  // a clause that ends in because / if / when
  for (let i = 1; i < T.length; i++) {
    const t = T[i]; if (t.comma) continue;
    const prev = T[i - 1];
    const w = isW2(t, 'kauza') || isW2(t, 'aga') || isW2(t, 'wen') && !prev.comma && !(prev.func && !prev.loc && prev.func.p === 'part') && T.length > i + 1 && !(T[i + 1] && !T[i + 1].comma && canBeVerb(T[i + 1]) && T[i + 1].pre.length);
    if (!w) continue;
    t.role = 'other';
    let left = T.slice(0, i), right = T.slice(i + 1), even = false;
    if (isW2(right[0], 'anka')) { even = true; right[0].role = 'part'; right = right.slice(1); }
    // a topic or subject before the small clause stays with the main sentence only when a comma says so
    const bare = left.filter(x => !x.comma);
    const nounOnlyL = t.root === 'kauza' && !(isPronR(bare[0]) && bare.length > 1 && !bare[1].func) && !bare.some(x => canBeVerb(x) && x === bare[bare.length - 1]) && !bare.some(x => isW2(x, 'su') || isW2(x, 'obu'));
    const sub = readClause(left, env), unreal = t.root === 'aga' && !even && hasPre(sub, 'zo');
    if (nounOnlyL) { const n = npE(bare, 'def', env); const m = joinE(right, f, env); markAll(bare, 'other'); return m ? `${m} because of ${n.text}` : `because of ${n.text}`; }
    const mainT = right.filter(x => !x.comma), rest = mainT.length ? joinE(right, { ...f, unreal }, env) : '';
    const s = clauseE(sub, { embedded: true, unreal: unreal && env.unrealUsed ? env.unrealUsed : null }, env); env.unrealUsed = false;
    const link = t.root === 'kauza' ? 'because' : t.root === 'wen' ? 'when' : even ? (hasPre(sub, 'zo') || true ? 'even if' : 'although') : 'if';
    if (!rest) return `${link} ${s}`;
    return link === 'because' ? `${rest} because ${s}` : `${link} ${s}, ${rest}`;
  }
  for (let i = 1; i < T.length - 1; i++) {
    const t = T[i], prev = T[i - 1];
    for (const [r, en] of [['aba', 'but'], ['darumu', 'so'], ['dane', 'then']]) {
      if (isW2(t, r) && (prev.comma || canBeVerb(prev)) && (r !== 'dane' || prev.comma) ) { t.role = 'other'; const a = joinE(T.slice(0, i), { ...f, q: false }, env); return a + ', ' + en + ' ' + joinE(T.slice(i + 1), f, env); }
    }
    // "... zoeda e cha obu furen su zodirinka"
    if ((isW2(t, 'e') || isW2(t, 'o')) && (canBeVerb(prev) || prev.comma) && !(prev.func)) {
      const rest = T.slice(i + 1);
      if (rest.some(x => isW2(x, 'su') || isW2(x, 'obu')) && !(canBeVerb(rest[0]) && !(rest[1] && rest[1].func)) && T.slice(0, i).some(x => isW2(x, 'su') || isW2(x, 'obu')) && !(prev.role === 'noun')) {
        const nextPart = rest.findIndex(x => x.func && x.func.p === 'part');
        if (nextPart > 0) { t.role = 'other'; return joinE(T.slice(0, i), { ...f, q: false }, env) + (isW2(t, 'e') ? ' and ' : ' or ') + joinE(rest, f, env); }
      }
    }
  }
  if (T.filter(x => !x.comma && !isW2(x, 'kue')).every(x => posOf(x) === 'adv' && !x.pre.length)) { const w = T.filter(x => !x.comma && !isW2(x, 'kue')); markAll(w, 'other'); return w.map(x => TIME_ADV.has(x.root) ? timeE([x], env) : DEG_R.has(x.root) && { virukin: 'really', sere: 'very', genu: 'enough', mera: 'more', gantsu: 'completely', fasuto: 'almost' }[x.root] || ADV_END[x.root] || ADV_FREQ[x.root] || ADV_FRONT[x.root] || gloss1(x.root)).join(' '); }
  {
    const k = T.findIndex(x => x.comma), head = T.slice(0, k), rest = T.slice(k + 1);
    const nounish = ws => ws.length > 0 && ws.length < 4 && ['n', '?'].includes(posOf(ws[0])) && !ws[0].loc && !TIME_N.has(ws[0].root) && !canBeVerb(ws[0]) && ws.slice(1).every(a => posOf(a) === 'adj') && ws.every(a => !a.pre.some(p => p !== 'ju'));
    const call = ws => { markAll(ws, 'other'); return npE(ws, 'bare', env).text; };
    if (k > 0 && nounish(head) && (rest.some(x => isW2(x, 'su') || isW2(x, 'kue')) || rest.length && canBeVerb(rest[rest.length - 1]) || rest.some(x => isW2(x, 'po')))) return cap(call(head)) + ', ' + joinE(rest, f, env);
    const z = T.map(x => !!x.comma).lastIndexOf(true), tail = T.slice(z + 1);
    if (z > 0 && nounish(tail) && T[z - 1] && (canBeVerb(T[z - 1]) || T[z - 1].func) && T.slice(0, z).some(x => canBeVerb(x))) return joinE(T.slice(0, z), f, env) + ', ' + call(tail);
    // two whole sentences with only a comma between them
    const whole = ws => ws.length > 1 && !ws.some(a => a.clause) && !isW2(ws[ws.length - 1], 'su') && ws.some((a, i) => i > 0 && isW2(a, 'su') || i > 0 && canBeVerb(a) && i === ws.length - 1);
    const desc = ws => ws.length > 0 && ws.every(a => posOf(a) === 'adj' || DEG_R.has(a.root)) && posOf(ws[ws.length - 1]) === 'adj';
    if (k > 0 && !rest.some(a => a.comma || a.func && ['aba', 'dato', 'e', 'o', 'dan'].includes(a.root)) && !head.some(a => isW2(a, 'dato') || isW2(a, 'tema') || a.loc && !head.some(x => isW2(x, 'su'))) && whole(head) && (rest.some(a => isW2(a, 'su')) && whole(rest) || desc(rest) || head.some(a => isW2(a, 'su')) && !T[k - 1].loc && (posOf(T[k - 1]) === 'adj' || canBeVerb(T[k - 1])) && rest.length > 1 && canBeVerb(rest[rest.length - 1]))) return joinE(head, { ...f, q: false }, env) + ', ' + joinE(rest, f, env);
    if (k > 0 && canBeVerb(T[k - 1]) && !T[k - 1].func && rest.length && canBeVerb(rest[rest.length - 1]) && head.length > 1) return joinE(head, { ...f, q: false }, env) + ', ' + joinE(rest, f, env);
  }
  const c = readClause(T, env);
  c.q = f.q && !c.tag; c.excl = f.excl;
  if (f.unreal) env.unrealUsed = hasPre(c, 'zi') ? 'if' : hasPre(c, 'zo') ? 'ifPast' : false;
  let s = clauseE(c, { unreal: f.unreal ? (hasPre(c, 'zi') ? 'main' : hasPre(c, 'zo') ? 'mainPast' : null) : null }, env);
  if (c.please && !/^please /.test(s) && !hasPre(c, 'zo')) s += ', please';
  if (c.topicLead) s = `as for ${npE(c.topicLead.words, 'def', env).text}, ${s}`;
  if (c.tag) s += ', right';
  return s;
}
const hasPre = (c, p) => c.verbs.some(a => a.pre.includes(p)) || !!c.pred && c.pred.some(a => a.pre && a.pre.includes(p));

// ================================================================== 7. gloss and dictionary search
function glossOf(a) {
  if (a.comma) return ',';
  const tags = a.pre.map(p => ({ nyu: 'NOT', zo: 'PAST', zi: 'FUT', ju: 'PL' })[p]);
  if (a.loc) tags.unshift('in');
  let g;
  if (a.func) g = a.func.g;
  else if (a.num !== null) g = a.suf ? ordinal(a.num) : String(a.num);
  else if (!a.entries.length) g = a.name ? 'name' : '?';
  else {
    const e = a.role === 'verb' && senseEntry(a, 'v') || a.entries.find(x => x.p !== 'gram') || a.entries[0];
    g = a.suf === 'ji' ? relGloss(a) : a.role && a.role !== 'verb' && canBeVerb(a) && nounSenses(e)[0] || senses(e.m)[0] || e.m;
    if (e.r === 'onu') g = 'they (one)';
    if (e.r === 'juonu') g = 'they';
    if (g === 'i') g = 'I';
  }
  return (tags.length ? tags.join('-') + '-' : '') + g;
}
// Ringa text -> tokens with roles, for the word-by-word gloss. The roles come from the same reading as the translation.
function ringaGloss(text) {
  const out = [];
  for (const line of String(text).split(/\n/)) for (const s of line.match(/[^.!?]+[.!?]*/g) || []) {
    const toks = ringaTokens(joinPrefixes(s.trim(), new Set())); if (!toks.length) continue;
    const env = { notes: new Set(), unknown: new Set(), seen: new Set() };
    sentenceE(toks.slice(), (s.trim().match(/[.!?]+$/) || [''])[0], env);
    if (out.length) out.push({ br: true });
    for (const a of toks) {
      if (a.comma) continue;
      const part = a.func && a.func.p === 'part' && !a.loc;
      out.push({ w: a.orig || a.w, g: glossOf(a), role: part ? 'part' : a.role || 'other', pos: posOf(a), a, name: !!a.name, unknown: !a.func && a.num === null && !a.entries.length && !a.name });
    }
  }
  return out;
}
function search(q) {
  q = q.trim().toLowerCase();
  if (!q) return [];
  const hits = [], word = new RegExp('\\b' + q.replace(/[^a-z ]/g, ''));
  const near = enLookup(q).map(x => x.r);          // "food" also finds the word the translator uses for it
  for (const e of LEX) {
    const ss = senses(e.m);
    const sc = e.r === q ? 0 : ss.includes(q) ? 1 : near.includes(e.r) ? 1.5 : e.r.startsWith(q) ? 2 : ss.some(s => s.startsWith(q)) ? 3 : word.test(e.m.toLowerCase()) ? 4 : -1;
    if (sc >= 0) hits.push([sc, e]);
  }
  for (const [r, f] of Object.entries(FUNC)) {
    if (LEX.some(e => e.r === r)) continue;
    const sc = r === q ? 0 : f.m.toLowerCase().split(/[,;() ]+/).includes(q) ? 1 : r.startsWith(q) ? 2 : f.m.toLowerCase().includes(q) ? 4 : -1;
    if (sc >= 0) hits.push([sc, { r, p: f.p === 'part' ? 'particle' : f.p, m: f.m, e: 'see 02-grammar.md', s: 'Grammar words' }]);
  }
  return hits.sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 40);
}

return { enToRinga, ringaToEn, ringaGloss, analyze, search, FUNC, size: new Set(LEX.map(e => e.r).concat(Object.keys(FUNC))).size };
}
if (typeof module !== 'undefined') module.exports = makeRinga;
