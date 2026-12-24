/* The rules of the sentence playground (/playground), without any page: what a row of blocks
   says, which part each noun plays and why, what is wrong with it, and what a change did.
   Follows ringa/02-grammar.md; the numbers in comments are its sections. English and Shibo
   are not made here: the translator (tools/translator_engine.js) reads the finished sentence.
   Tested by tools/test_playground.js, which also checks the roles against the translator's.

   A sentence is { row: [block], po, kue }. A block is
     { id, k: 'noun', w, pl, in, adj, pt }     pt: '' | su | obu | tema | anka | na | bi
     { id, k: 'verb', w, neg, t }              t: '' | zo | zi
     { id, k: 'is',   w, neg, t }              a description in the verb's place: Kato su guroto
     { id, k: 'when', w } { id, k: 'how', w }  */

export const MARKS = ['su', 'obu', 'tema', 'anka', 'na', 'bi'];
export const TENSES = ['zo', 'zi'];

/* the drawer: words that make good sentences together. The search box reaches the rest. */
export const SHELF = {
  'Who and what': 'mi tu onu kindu furen kato hundo baru sepe dorake robote apo pan fisu kafe cha vata buku furi boto hausu garuten sutado'.split(' '),
  Doing: 'eda dirinka veda ribu soka baisu kusu kupa koke doma ran komen dansa raha furai'.split(' '),
  Describing: 'guroto piti sote suvato roto aruto nova gurado torisuto garen gusuta'.split(' '),
  'When and how': 'hoite gesuta imogen nun ofute ime nimere vide samen rapa rangusa'.split(' '),
};
export const PLACES = new Set('hausu garuten sutado paruku hafen fore shure resutora kino mare raumu beto monta dorupu hofu'.split(' '));
const LIVING_SECTIONS = new Set(['People & family', 'Animals', 'Pronouns']);
const LIVING = new Set('mi tu onu ono ona robote dorake'.split(' '));
const PRONOUNS = new Set('mi tu onu ono ona eto'.split(' '));
const MASS = new Set('vata pan rizu meruku sunegu regen meso suka sando rufuto'.split(' '));      // §4: no ju-
const NO_OBJECT = new Set('doma ran va komen ankomu dansa raha furai suimu wanda sitsu sutan esuta mori viva vone reize pura sumire ruhe roba atemu niese gape husuten furuhute buribe fare sinke supurin veka kuraupe aire suvete tsitere vakusu sunoruke pasire radia furusu burene'.split(' '));
const WHEN = new Set('hoite gesuta imogen nun'.split(' '));
const DAY = { gesuta: 'zo', imogen: 'zi' };

export const takesObject = (w) => !NO_OBJECT.has(w);
export const isWhen = (w) => WHEN.has(w);

let serial = 0;
const id = () => 'b' + ++serial;
export const noun = (w, o = {}) => ({ id: id(), k: 'noun', w, pl: false, in: false, adj: '', pt: '', ...o });
export const verb = (w, o = {}) => ({ id: id(), k: 'verb', w, neg: false, t: '', ...o });
export const is = (w, o = {}) => ({ id: id(), k: 'is', w, neg: false, t: '', ...o });
export const word = (w, how = false) => ({ id: id(), k: !how && WHEN.has(w) ? 'when' : 'how', w });
export const sentence = (row, o = {}) => ({ row, po: false, kue: false, ...o });
export const clone = (s) => ({ ...s, row: s.row.map((b) => ({ ...b })) });

const pred = (s) => s.row.findIndex((b) => b.k === 'verb' || b.k === 'is');
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** the pieces of a block, in order: [text, which piece] */
export function pieces(b) {
  if (b.k === 'noun') return [b.in && ['in-', 'in'], b.pl && ['ju', 'pl'], [b.w, 'w'], b.adj && [' ' + b.adj, 'adj'], b.pt && [' ' + b.pt, 'pt']].filter(Boolean);
  if (b.k === 'verb' || b.k === 'is') return [b.neg && ['nyu', 'neg'], b.t && [b.t, 't'], [b.w, 'w']].filter(Boolean);
  return [[b.w, 'w']];
}
export const blockText = (b) => pieces(b).map((p) => p[0]).join('');

/** -> { text, words: [block id of each spoken word] } */
export function write(s) {
  const p = pred(s), last = s.row.length - 1, words = [];
  let text = '';
  s.row.forEach((b, i) => {
    const t = blockText(b);
    words.push(...t.split(' ').map(() => b.id));
    // a comma after a topic, and after time and place at the very start (§1.6, §2.2)
    const setting = s.row.slice(0, i + 1).every((x) => x.k === 'when' || x.in) && s.row[i + 1]?.k === 'noun' && !s.row[i + 1].in;
    text += (i ? ' ' : '') + t + (i < last && (b.pt === 'tema' || setting) ? ',' : '');
  });
  if (s.po) { text += ' po'; words.push('po'); }
  if (s.kue) { text += ' kue'; words.push('kue'); }
  const order = p >= 0 && s.row[p].k === 'verb' && !s.kue && !s.po && read(s).command;
  return { text: text ? cap(text.trim()) + (s.kue ? '?' : order ? '!' : '.') : '', words };
}

/** The same sentence with every part marked and in the usual order. This is what the translator is
    given, so that the English always says what the blocks show. A sentence with a problem stays as it is. */
export function plain(s) {
  const r = read(s);
  if (r.problem) return s;
  const role = (b) => r.roles[b.id]?.role;
  const rank = (b) => b.k === 'when' ? 1 : b.k === 'how' ? 5 : b.k !== 'noun' ? 7 : { set: 0, place: 2, o: 3, s: 4 }[role(b)] ?? 6;
  const row = s.row.map((b) => b.k === 'noun' && b.pt !== 'anka' && (role(b) === 's' || role(b) === 'o') ? { ...b, pt: role(b) === 's' ? 'su' : 'obu' } : b);
  return { ...s, row: row.map((b, i) => [rank(b), i, b]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]) };
}

/** Who does what. -> { roles: { id: { role, why } }, bare, problem, note, command }
    role: s subject, o object, set the setting, goal, with, place; why: 'mark' | 'place' | 'free' */
export function read(s) {
  const roles = {}, out = { roles, bare: false, problem: '', note: '', command: false };
  const say = (m) => { out.problem ||= m; };
  const p = pred(s), v = s.row[p];
  const set = (b, role, why) => { roles[b.id] = { role, why }; };
  const nouns = s.row.filter((b) => b.k === 'noun');
  const S = nouns.find((b) => b.pt === 'su'), O = nouns.find((b) => b.pt === 'obu');
  const flex = nouns.filter((b) => (b.pt === 'tema' || b.pt === 'anka') && !b.in);
  const bare = nouns.filter((b) => !b.pt && !b.in);
  const living = (b) => LIVING.has(b.w) || b.living;
  let s1 = !!S, o1 = !!O;
  for (const b of nouns) {
    if (b.in) set(b, 'place', 'mark');
    else if (b.pt === 'su') set(b, 's', 'mark');
    else if (b.pt === 'obu') set(b, 'o', 'mark');
    else if (b.pt === 'na') set(b, 'goal', 'mark');
    else if (b.pt === 'bi') set(b, 'with', 'mark');
  }
  out.bare = bare.length > 0;
  if (!s.row.length) { say('Pick a word to begin.'); return out; }
  if (!v) { say('This needs a verb, or a describing word in its place.'); }
  const object = v?.k === 'verb' && takesObject(v.w);

  // nouns without a particle: the order speaks (§1.5)
  if (bare.length && v) {
    const late = bare.find((b) => s.row.indexOf(b) > p);
    if (v.k === 'is') {
      if (bare.length === 1 && !s1 && !flex.length) say(`“${cap(blockText(bare[0]))} ${v.w}” is only a noun with an adjective. A description keeps its su.`);
      else say('In a description, every noun needs its particle.');
    } else if (late) say(`${cap(late.w)} stands after the verb without a particle, so nothing shows its part. Give it su or obu, or move it in front of the verb.`);
    const run = bare.find((b) => s.row[s.row.indexOf(b) + 1]?.pt === 'obu');
    if (run) say(`“${cap(blockText(run))} ${s.row[s.row.indexOf(run) + 1].w} obu” reads as one thing. Give ${run.w} its su, or put it after the obu.`);
    if (bare.length + s1 + o1 > 2) say('Too many nouns without a particle: only an object and a subject can go bare.');
    else if (bare.length === 2) {
      set(bare[0], 'o', 'place'); set(bare[1], 's', 'place'); s1 = o1 = true;
      if (!object && v.k === 'verb') say(`${cap(v.w)} takes no object, so one of these two nouns has nothing to do.`);
    } else if (s1) { set(bare[0], 'o', 'free'); o1 = true; }
    else if (o1) { set(bare[0], 's', 'free'); s1 = true; }
    else if (flex.length && object) {
      // next to a topic, the living one does it: Mi tema, kafe dirinka. Apo tema, mi eda.
      if (!living(flex[0]) === !living(bare[0])) say(`${cap(flex[0].w)} or ${bare[0].w}: either could be the subject. Put su or obu on one of them.`);
      if (living(flex[0]) && !living(bare[0])) { set(bare[0], 'o', 'free'); o1 = true; } else { set(bare[0], 's', 'free'); s1 = true; }
    }
    else { set(bare[0], 's', flex.length ? 'free' : 'place'); s1 = true; }
  } else for (const b of bare) set(b, '', 'place');

  // tema and anka take whichever part is still free (§2.2, §2.3)
  if (flex.length > 1 && !(s1 && o1)) say(`Both ${flex.map((b) => b.w).join(' and ')} could be the subject. Put su or obu on one of them.`);
  for (const b of flex) {
    if (!s1) { set(b, 's', 'free'); s1 = true; }
    else if (!o1 && object) { set(b, 'o', 'free'); o1 = true; }
    else if (b.pt === 'tema') set(b, 'set', 'free');
    else { set(b, '', 'free'); say(`There is no part left for ${b.w} anka to add to.`); }
  }

  if (v?.k === 'is') {
    if (o1) say('A description has no object. Swap in a verb, or take obu off.');
    if (!s1) say('A description needs someone to describe.');
    if (p !== s.row.length - 1) say('A description comes last.');
  } else if (v && O && !object) say(`${cap(v.w)} takes no object, so obu has nothing to mark. Try su, or a verb like veda.`);

  // when and how (§1.6, §3.4)
  s.row.forEach((b, i) => {
    if (b.k !== 'how' && b.k !== 'when') return;
    const rest = s.row.slice(i + 1, p);
    const before = p > i && rest.every((x) => x.k === 'how' || x.k === 'when' || x.in);
    const front = s.row.slice(0, i).every((x) => x.k === 'when' || x.in);
    if (v && !before && !(b.k === 'when' && front)) say(`${cap(b.w)} belongs ${b.k === 'when' ? 'at the start or ' : ''}right before the ${v.k === 'is' ? 'description' : 'verb'}.`);
    const prev = s.row[i - 1];
    if (b.adj && prev?.k === 'noun' && !prev.pt) say(`Without a particle in between, “${blockText(prev)} ${b.w}” reads as a noun with an adjective.`);
  });
  s.row.forEach((b, i) => {
    if (b.in && v && i > p) say(`${cap(blockText(b))} belongs at the start or right before the verb.`);
  });

  // not wrong, but worth a word
  const day = s.row.find((b) => DAY[b.w]);
  if (v && day && (DAY[day.w] === 'zo' ? v.t !== 'zo' : v.t === 'zo')) out.note = DAY[day.w] === 'zo' ? 'Gesuta is “yesterday”, so the verb wants zo-.' : 'Imogen is “tomorrow”, so zo- does not go with it.';
  else if (v?.neg && s.row.some((b) => b.w === 'nimere')) out.note = 'Nimere already says “not”, so nyu- can go. One negative is enough.';
  out.command = v?.k === 'verb' && !v.t && !s1 && !s.kue;
  return out;
}

export const names = { s: 'subject', o: 'object', set: 'setting', goal: 'goal', with: 'by, with', place: 'place', '': 'no part yet' };

/* ---------- changing a sentence. Each returns { s, say } or { no } (a piece that does not fit);
              say is the plain sentence about what the change did, before the meaning is compared ---------- */

const PIECE = {
  zo: 'zo- puts it in the past.', zi: 'zi- puts it in the future.', nyu: 'nyu- means “not”. It goes in front of everything, the tense too.',
  ju: 'ju- makes it more than one.', in: 'in- means “in” or “at”. It goes in front of the noun and takes the place of a particle.',
  po: 'po is “please”. It is all the politeness Ringa has.', kue: 'kue makes it a question. Nothing else moves.',
};
const OFF = {
  zo: 'Without zo- it is the present again.', zi: 'Without zi- it is the present again.', nyu: 'Without nyu- it is true again.',
  ju: 'Without ju- the number is left open. One is the usual reading.', in: 'Without in- it is a plain noun again.', po: 'Without po it is neutral, not rude.', kue: 'Without kue it is a statement again.',
};
const MARK = {
  su: (w) => `su marks ${w} as the subject, the one who does it.`, obu: (w) => `obu marks ${w} as the object, what it is done to.`,
  tema: (w) => `tema makes ${w} the topic: “as for ${w}”. It takes whichever part is still free.`,
  anka: (w) => `anka means “too”. It stands in for su or obu.`, na: (w) => `na makes ${w} the goal, “to”.`, bi: (w) => `bi is “by” or “with”: the company, or the tool.`,
};

/** which blocks can a piece snap on to? */
export function fits(piece, b) {
  if (MARKS.includes(piece) || piece === 'in') return b.k === 'noun';
  if (piece === 'ju') return b.k === 'noun' && !MASS.has(b.w);
  if (piece === 'nyu' || TENSES.includes(piece)) return b.k === 'verb' || b.k === 'is';
  return false;
}
export const has = (s, piece, b) => piece === 'po' || piece === 'kue' ? s[piece]
  : !b ? false : MARKS.includes(piece) ? b.pt === piece : piece === 'in' ? !!b.in : piece === 'ju' ? !!b.pl : piece === 'nyu' ? !!b.neg : b.t === piece;

/** snap a piece on (or take it off when it is already there) */
export function snap(s0, piece, bid) {
  const s = clone(s0);
  if (piece === 'po' || piece === 'kue') { s[piece] = !s[piece]; return { s, say: (s[piece] ? PIECE : OFF)[piece] }; }
  let b = s.row.find((x) => x.id === bid), moved = '';
  if (!b || !fits(piece, b)) {
    if (piece === 'ju' && b?.k === 'noun') return { no: `${cap(b.w)} is not something you count, so it takes no ju-.` };
    const verbal = piece === 'nyu' || TENSES.includes(piece);
    const other = s.row.filter((x) => fits(piece, x));
    // prefixes for the verb find it by themselves; a noun has to be pointed at if there are several
    if (!other.length) return { no: verbal ? `${piece}- goes on a verb, and there is none yet.` : 'That goes on a noun, and there is none yet.' };
    if (!verbal && other.length > 1) return { no: `${piece} goes on a noun. Choose which one first.` };
    if (b) moved = verbal ? `${piece}- goes on the ${other[0].k === 'is' ? 'description' : 'verb'}, so it went there. ` : `${piece} goes on a noun, so it went there. `;
    b = other[0];
  }
  if (has(s, piece, b)) {
    if (MARKS.includes(piece)) { b.pt = ''; return { s, at: b.id, say: `${cap(b.w)} lost its ${piece}.`, off: piece }; }
    if (piece === 'in') b.in = false; else if (piece === 'ju') b.pl = false; else if (piece === 'nyu') b.neg = false; else b.t = '';
    return { s, at: b.id, say: OFF[piece] };
  }
  if (MARKS.includes(piece)) {
    // one su, one obu, one topic: the noun that had it gets this noun's old particle
    const had = ['su', 'obu', 'tema', 'anka'].includes(piece) && s.row.find((x) => x !== b && x.pt === piece);
    const old = b.pt;
    let extra = '';
    if (had) { had.pt = ['su', 'obu', 'tema', 'anka'].includes(old) && !had.in ? old : ''; extra = had.pt ? ` ${cap(had.w)} got ${had.pt} in exchange.` : ` ${cap(had.w)} had to give it up.`; }
    b.pt = piece;
    if (piece !== 'tema') b.in = false;
    return { s, at: b.id, say: moved + MARK[piece](b.w) + extra, swapped: !!had?.pt };
  }
  if (piece === 'in') { b.in = true; if (b.pt !== 'tema') b.pt = ''; }
  else if (piece === 'ju') b.pl = true;
  else if (piece === 'nyu') b.neg = true;
  else b.t = piece;
  return { s, at: b.id, say: moved + PIECE[piece] };
}

/** the dictionary entry -> what the drawer does with it */
export const kindOf = (e) => ({ n: 'noun', pron: 'noun', v: 'verb', adj: 'adj', adv: 'how' })[e.p];
export const isLiving = (e) => LIVING.has(e.r) || LIVING_SECTIONS.has(e.s);

/** put a word in: on the chosen block when it is the same kind, else where it usually stands. at: a place in the row (dragged there) */
export function put(s0, e, bid, at) {
  const s = clone(s0), w = e.r;
  let b = at == null ? s.row.find((x) => x.id === bid) : null;
  const p = pred(s), v = s.row[p];
  const add = (block, i) => { s.row.splice(at ?? i, 0, block); return block.id; };
  const kind = kindOf(e);

  if (kind === 'adj') {
    if (b?.k === 'how') { b.w = w; b.adj = true; return { s, at: b.id, say: `${cap(w)} before the verb says how it is done. Ringa has no -ly.` }; }
    if (e.how) {
      const old = s.row.find((x) => x.k === 'how'); if (old && at == null) { if (old.w === w) return { no: `${cap(w)} is already there.` }; old.w = w; old.adj = true; return { s, at: old.id, say: `${cap(w)} took its place.` }; }
      const i = p < 0 ? s.row.length : p; return { s, at: add({ ...word(w, true), adj: true }, i), say: `${cap(w)} before the verb says how it is done. Ringa has no -ly.` };
    }
    // nothing chosen: it describes a noun. To say that something *is* so, choose the verb.
    if (!b && v?.k === 'verb') b = s.row.findLast((x) => x.k === 'noun' && !x.adj && !PRONOUNS.has(x.w));
    if (b?.k === 'noun') {
      if (PRONOUNS.has(b.w)) return { no: `${cap(b.w)} is a pronoun. To describe it, choose the verb and pick ${w} again.` };
      if (b.adj === w) { b.adj = ''; return { s, at: b.id, say: `${cap(b.w)} is plain again.` }; }
      b.adj = w;
      return { s, at: b.id, say: `An adjective follows its noun: ${b.w} ${w}.${b.pt ? ` The ${b.pt} waits until after it.` : ''}` };
    }
    if (v) { s.row[p] = is(w, { id: v.id, neg: v.neg, t: v.t }); return { s, at: v.id, say: `${cap(w)} took the verb’s place. “Is” needs no word in Ringa.` }; }
    return { s, at: add(is(w), s.row.length), say: `${cap(w)} describes the subject. “Is” needs no word in Ringa.` };
  }
  if (kind === 'verb') {
    if (v) { if (v.w === w) return { no: `${cap(w)} is already there.` }; s.row[p] = verb(w, { id: v.id, neg: v.neg, t: v.t }); return { s, at: v.id, say: `The verb is now ${w}. Verbs never change their ending.` }; }
    return { s, at: add(verb(w), s.row.length), say: `${cap(w)} goes last, its usual place.` };
  }
  if (kind === 'how') {
    const n = word(w), old = b && (b.k === 'how' || b.k === 'when') ? b : s.row.find((x) => x.k === n.k);
    if (old?.w === w) return { no: `${cap(w)} is already there.` };
    if (old && at == null && old.k === n.k) { old.w = w; old.adj = false; return { s, at: old.id, say: `${cap(w)} took its place.` }; }
    if (s.row.filter((x) => x.k === n.k).length > 1) return { no: 'Two of these are enough for one sentence.' };
    return { s, at: add(n, n.k === 'when' ? 0 : p < 0 ? s.row.length : p), say: n.k === 'when' ? 'Words for when stand at the start, or right before the verb.' : 'Words for how and how often stand right before the verb.' };
  }
  const living = isLiving(e);
  if (b?.k === 'noun') {
    if (b.w === w) return { no: `${cap(w)} is already there.` };
    b.w = w; b.living = living;
    if (PRONOUNS.has(w)) b.adj = '';
    if (MASS.has(w)) b.pl = false;
    return { s, at: b.id, say: `${cap(w)} took its place${b.pt ? `, and ${b.pt} stayed on` : ''}.` };
  }
  const nouns = s.row.filter((x) => x.k === 'noun');
  if (nouns.length > 3) return { no: 'Four nouns are plenty. Choose one of them to swap it.' };
  const r = read(s), taken = Object.values(r.roles).map((x) => x.role);
  const free = (role) => !taken.includes(role);
  const object = !v || (v.k === 'verb' && takesObject(v.w));
  const n = noun(w, { living });
  let i = 0, how;
  if (PLACES.has(w) && !s.row.some((x) => x.in)) { n.in = true; i = s.row[0]?.k === 'when' ? 1 : 0; how = `${cap(w)} is a place, so it came with in-: “in” or “at”.`; }
  else if (free('s') && (living || !object || !free('o'))) { n.pt = 'su'; const o = s.row.findIndex((x) => x.pt === 'obu'); i = o >= 0 ? o + 1 : p < 0 ? s.row.length : s.row.findIndex((x) => x === v || x.k === 'how'); how = `${cap(w)} came with su, as the subject.`; }
  else if (object && free('o')) { n.pt = 'obu'; const u = s.row.findIndex((x) => x.k === 'noun' && !x.in); i = u < 0 ? (p < 0 ? s.row.length : p) : u; how = `${cap(w)} came with obu, as the object. It stands first.`; }
  else { n.pt = living ? 'bi' : 'tema'; i = living ? (p < 0 ? s.row.length : p) : 0; how = living ? `Subject${object ? ' and object are' : ' is'} taken, so ${w} came with bi, “with”.` : `The other parts are taken, so ${w} came with tema, as the topic.`; }
  return { s, at: add(n, i), say: how };
}

export function drop(s0, bid) {
  const s = clone(s0), i = s.row.findIndex((b) => b.id === bid), b = s.row[i];
  if (!b) return { no: '' };
  s.row.splice(i, 1);
  return { s, at: s.row[Math.min(i, s.row.length - 1)]?.id, say: `${cap(blockText(b))} is out.` };
}
export function move(s0, bid, to) {
  const s = clone(s0), i = s.row.findIndex((b) => b.id === bid);
  if (i < 0) return { no: '' };
  const [b] = s.row.splice(i, 1);
  s.row.splice(Math.max(0, Math.min(to, s.row.length)), 0, b);
  return { s, at: bid, moved: b, say: '' };
}
/** take one piece off a block */
export function strip(s0, bid, piece) {
  const b = s0.row.find((x) => x.id === bid);
  if (piece !== 'adj') return snap(s0, piece === 'pt' ? b.pt : piece === 't' ? b.t : { pl: 'ju', neg: 'nyu', in: 'in' }[piece], bid);
  const s = clone(s0);
  s.row.find((x) => x.id === bid).adj = '';
  return { s, at: bid, say: `${cap(b.w)} is plain again.` };
}

/** What the change did to the meaning. en0, en: the English before and after. */
export function tell(before, change, en0, en) {
  const { s, moved, off } = change;
  const r0 = read(before), r = read(s);
  const same = (r1, r2) => s.row.every((b) => (r1.roles[b.id]?.role || '') === (r2.roles[b.id]?.role || ''));
  const w = (id) => s.row.find((b) => b.id === id)?.w;
  const by = (role) => Object.keys(r.roles).find((k) => r.roles[k].role === role);
  if (moved) {
    if (r.problem) return `${cap(moved.w)} moved.`;
    if (!same(r0, r)) return `The order changed the meaning. Without su and obu, the first noun is the object and the second is the subject, so now ${w(by('s'))} is the subject and ${w(by('o'))} the object.`;
    if (r.bare) return r.roles && s.row.some((b) => b.pt === 'su' || b.pt === 'obu') ? 'The meaning is the same. One particle is still there, and that is enough to tell the nouns apart.' : `${cap(moved.w)} moved, and the nouns kept their order, so the meaning is the same.`;
    if (moved.k === 'when' || moved.in) return `${cap(moved.w)} can stand here too. The meaning is the same.`;
    const p = pred(s);
    if (moved.k === 'verb') return p === s.row.length - 1 ? 'The verb is last again, the usual place. The meaning never changed.' : 'The verb moved and the meaning did not. Every noun wears its particle, so the order is free.';
    return `${cap(moved.w)} moved and the meaning did not. ${r.roles[moved.id]?.role === 's' ? 'It still wears its particle, so it is still the subject.' : 'Its particle came along, and that is what shows its part.'}`;
  }
  let t = change.say;
  if ((off === 'su' || off === 'obu') && !r.problem) {
    const bare = s.row.filter((b) => b.k === 'noun' && !b.pt && !b.in);
    if (bare.length === 2) t += same(r0, r) ? ' Friends talk like this. Now the order counts: object first, then subject.' : ` Now the order decides, and the first noun is the object, so ${w(by('s'))} is the subject now.`;
    else t += same(r0, r) ? (r.roles[bare[0]?.id]?.why === 'free' ? ' The other particle is still there, so nothing is unclear.' : ' It is the only noun, so it is still the subject.') : ` A lone noun without a particle is read as the subject, so ${w(by('s'))} is the subject now.`;
  }
  if (en0 && en === en0 && !off && !r.problem && change.at && t) t += ' The English stays the same.';
  return t;
}

/* ---------- the address: #s=apo.obu_mi.su_eda, one block after the other ---------- */
export function pack(s) {
  const one = (b) => b.k === 'noun' ? ['n', b.w, (b.in ? 'in' : '') + (b.pl ? 'ju' : ''), b.adj, b.pt] : b.k === 'verb' || b.k === 'is' ? [b.k === 'is' ? 'i' : 'v', b.w, b.neg ? 'nyu' : '', b.t] : [b.adj ? 'a' : 'h', b.w];
  return s.row.map((b) => one(b).join('.').replace(/\.+$/, '')).join('_') + (s.po ? '_po' : '') + (s.kue ? '_kue' : '');
}
/** entry(w, kinds): the dictionary entry of a word, or nothing. Anything unknown makes the whole address invalid. */
export function unpack(t, entry) {
  const s = sentence([]);
  for (const part of String(t).split('_')) {
    if (part === 'po' || part === 'kue') { s[part] = true; continue; }
    const [k, w, a = '', b = '', c = ''] = part.split('.');
    const e = entry(w, { n: ['noun'], v: ['verb'], i: ['adj'], a: ['adj'], h: ['how'] }[k] || []);
    if (!e || s.row.length > 9) return null;
    if (k === 'n') {
      if ((b && !entry(b, ['adj'])) || (c && !MARKS.includes(c))) return null;
      s.row.push(noun(w, { in: a.includes('in'), pl: a.includes('ju') && !MASS.has(w), adj: b, pt: c, living: isLiving(e) }));
    } else if (k === 'h' || k === 'a') s.row.push({ ...word(w, k === 'a'), adj: k === 'a' });
    else {
      if (pred(s) >= 0 || (b && !TENSES.includes(b))) return null;
      s.row.push((k === 'v' ? verb : is)(w, { neg: a === 'nyu', t: b }));
    }
  }
  return s.row.length ? s : null;
}

/* ---------- small puzzles: a sentence to start from, and what to make of it ---------- */
const roleOf = (s, w) => { const r = read(s), b = s.row.find((x) => x.w === w); return b && r.roles[b.id]?.role; };
const v = (s) => s.row[pred(s)];
const fine = (s) => !read(s).problem;
export const PUZZLES = [
  { ask: 'Turn it around: the fish eats the cat.', hint: 'Swap su and obu, or leave the particles off and swap the nouns.', from: 'n.fisu...obu_n.kato...su_v.eda',
    done: (s) => fine(s) && roleOf(s, 'fisu') === 's' && roleOf(s, 'kato') === 'o' && v(s).w === 'eda' },
  { ask: 'Put the verb first, and keep the meaning.', hint: 'Drag eda to the front, or choose it and press “Left”.', from: 'n.apo...obu_n.mi...su_v.eda',
    done: (s) => fine(s) && pred(s) === 0 && roleOf(s, 'mi') === 's' && roleOf(s, 'apo') === 'o' },
  { ask: 'Say it to a friend: same meaning, no su and no obu.', hint: 'Take both particles off, then put the object first and the verb last.', from: 'n.mi...su_v.dirinka_n.kafe...obu',
    done: (s) => fine(s) && s.row.every((b) => !b.pt) && roleOf(s, 'mi') === 's' && roleOf(s, 'kafe') === 'o' },
  { ask: 'Didn’t the cats sleep?', hint: 'You need four pieces: ju-, nyu-, zo- and kue.', from: 'n.kato...su_v.doma',
    done: (s) => fine(s) && s.kue && roleOf(s, 'kato') === 's' && s.row.find((b) => b.w === 'kato').pl && v(s).w === 'doma' && v(s).neg && v(s).t === 'zo' },
  { ask: 'Please don’t eat the apple.', hint: 'An order has no subject. Then add nyu- and po.', from: 'n.apo...obu_n.tu...su_v.eda',
    done: (s) => read(s).command && fine(s) && s.po && v(s).neg && v(s).w === 'eda' && roleOf(s, 'apo') === 'o' },
  { ask: 'The small dragon was not happy.', hint: 'Piti follows its noun. Gurado takes the verb’s place, prefixes and all.', from: 'n.dorake...su_v.doma',
    done: (s) => fine(s) && v(s)?.k === 'is' && v(s).w === 'gurado' && v(s).neg && v(s).t === 'zo' && s.row.find((b) => b.w === 'dorake')?.adj === 'piti' && !s.kue },
];

/* ---------- a sentence at random, always a sensible one ---------- */
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export function shake() {
  const eat = 'apo pan fisu'.split(' '), folk = 'mi tu onu kindu furen kato hundo baru sepe dorake robote'.split(' ');
  const who = pick(folk), other = pick(folk.filter((x) => x !== who));
  const [what, act] = pick([[pick(eat), 'eda'], [pick(['kafe', 'cha', 'vata']), 'dirinka'], [other, pick(['veda', 'ribu', 'soka', 'kusu'])], [pick(['buku', 'furi', 'boto']), pick(['soka', 'kupa'])], ['', pick(['doma', 'ran', 'dansa', 'raha'])]]);
  const subject = noun(who, { living: true, pt: 'su', pl: !PRONOUNS.has(who) && Math.random() < .3, adj: !PRONOUNS.has(who) && Math.random() < .5 ? pick(['guroto', 'piti', 'sote', 'garen']) : '' });
  const row = what ? [noun(what, { living: folk.includes(what), pt: 'obu', adj: eat.includes(what) && Math.random() < .3 ? pick(['piti', 'gusuta', 'aruto']) : '' }), subject] : [subject];
  const t = pick(['', '', 'zo', 'zi']);
  row.push(verb(act, { t, neg: Math.random() < .2 }));
  if (Math.random() < .3) row.unshift(noun(pick(['hausu', 'garuten', 'sutado']), { in: true }));
  else if (t && Math.random() < .5) row.unshift(word(t === 'zo' ? 'gesuta' : 'imogen'));
  return sentence(row, { kue: Math.random() < .25 });
}
