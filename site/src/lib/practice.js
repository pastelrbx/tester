/* Marks the answers of the Learn exercises, and decides when a word card comes back.
   Pure functions, no DOM; tools/test_course.js tests them on every exercise of the course.

   An exercise (from generated/course.json, made by tools/build_course.py) has
     ri      the model answer            g       its word-by-word gloss (Gloss.svelte's format)
     tiles   ['Apo', 'obu', 'zo-', ...]  accept  for each right answer, its clauses as
                                                 {move: [...], last, free, end}
   In a clause the pieces in `move` may stand in any order, because each noun carries its
   particle (02-grammar §1.2). `last` closes the clause unless `free`; `end` is kue, kauza... */

/** lower case, no punctuation, single spaces; in-hausu, in hausu and inhausu are the same */
export function norm(text) {
  return String(text).toLowerCase().replace(/[’']/g, '').replace(/[^a-z\- ]+/g, ' ')
    .replace(/\bin[ -]+(?=[a-z])/g, 'in').replace(/-/g, '').replace(/\s+/g, ' ').trim();
}

function permutations(xs) {
  if (xs.length < 2) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

const SCENE = /^(in-|supura |subu |minu |poru |bifo |posu |fon |toran )/;

/** every way to say one clause; `tema` after a place phrase is optional */
function clauseOrders(c) {
  const end = c.end ? ' ' + c.end : '';
  if (!c.move.length) return [c.last + end];
  const sets = c.free ? permutations([...c.move, c.last]) : permutations(c.move).map((p) => [...p, c.last]);
  return sets.flatMap((s) => {
    let outs = [[]];
    for (const piece of s) {
      const forms = SCENE.test(piece) ? [piece.replace(/ tema$/, ''), piece.replace(/ tema$/, '') + ' tema'] : [piece];
      outs = outs.flatMap((o) => forms.map((f) => [...o, f]));
    }
    return outs.map((o) => o.join(' ') + end);
  });
}

/** the clause in its normal order with su and/or obu dropped, where relaxed speech allows it (02-grammar §1.5) */
function casualForms(c) {
  if (!c.free || !c.move.length) return [];
  const has = (p) => c.move.some((m) => m.endsWith(p));
  const drops = [];
  if (has(' su')) drops.push([' su']);
  if (has(' obu') && (has(' su') || has(' tema'))) drops.push([' obu']);
  if (drops.length === 2) drops.push([' su', ' obu']);
  return drops.map((d) => [...c.move.map((m) => { const p = d.find((x) => m.endsWith(x)); return p ? m.slice(0, -p.length) : m; }), c.last].join(' ')
    + (c.end ? ' ' + c.end : ''));
}

const product = (lists) => lists.reduce((acc, l) => acc.flatMap((a) => l.map((x) => (a ? a + ' ' + x : x))), ['']);

/** 'exact' (the model answer), 'order' (right, in another order), 'casual' (right among friends) or null */
export function mark(item, given) {
  const g = norm(given);
  if (!g) return null;
  if (g === norm(item.ri)) return 'exact';
  for (const clauses of item.accept) {
    if (product(clauses.map(clauseOrders)).some((s) => norm(s) === g)) return 'order';
  }
  for (const clauses of item.accept) {
    const forms = clauses.map((c) => [[...c.move, c.last, c.end].filter(Boolean).join(' '), ...casualForms(c)]);
    if (product(forms).some((s) => norm(s) === g)) return 'casual';
  }
  return null;
}

/* ---------- what went wrong ---------- */
const PRE = ['nyu', 'zo', 'zi', 'ju'];
const TAG = {
  su: 'marks who does it', obu: 'marks what it is done to', tema: 'marks what we are talking about', kue: 'makes it a question',
  de: 'means “of”', na: 'marks where to', bi: 'marks what it is done with', po: 'makes it polite', ya: 'asks “right?”',
};
const PREFIX = { 'zo-': 'the past', 'zi-': 'the future', 'nyu-': '“not”', 'ju-': '“more than one”', 'in-': '“in” or “at”', '-ji': 'an adjective from a noun' };

function partsOf(token, tiles) {
  const t = token.replace(/^in-(?=.)/, 'in-|').split('|').filter(Boolean);
  return t.flatMap((x) => {
    if (tiles.has(x) || x === 'in-') return [x];
    for (const p of PRE) if (x.startsWith(p) && x.length > p.length + 1) return [p + '-', ...partsOf(x.slice(p.length), tiles)];
    if (x.endsWith('ji') && x.length > 3) return [...partsOf(x.slice(0, -2), tiles), '-ji'];
    return [x];
  });
}

/** part of a word -> its English gloss in this sentence */
function meanings(item) {
  const out = {};
  const tiles = new Set(item.tiles.map((t) => t.toLowerCase()));
  for (const pair of item.g.split('|')) {
    const k = pair.lastIndexOf(':');
    const word = pair.slice(0, k).toLowerCase().replace(/[^a-z-]/g, '');
    const gl = pair.slice(k + 1);
    const ps = partsOf(word, tiles);
    const root = ps.find((p) => !p.startsWith('-') && !p.endsWith('-'));
    if (root && !out[root]) out[root] = gl.replace(/^([A-Z]+-)+/, '').replace(/-[A-Z]+$/, '');
  }
  return out;
}

/** the content words of an exercise, [[ringa, english]], for the hint */
export function hintWords(item) {
  return Object.entries(meanings(item)).filter(([, en]) => !/^[A-Z?]+$/.test(en));
}

const near = (a, b) => {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
};

/** one helpful sentence (HTML) about a wrong answer; it points at the problem without giving the sentence away */
export function diagnose(item, given) {
  const text = String(given).toLowerCase().replace(/[^a-z\- ]+/g, ' ').replace(/\bin +(?=[a-z])/g, 'in-').trim();
  if (!text) return 'Put some words on the line first.';
  const b = (w) => `<b lang="art">${w}</b>`;
  const want = item.tiles.map((t) => t.toLowerCase());
  const tiles = new Set(want);
  const tokens = text.split(/\s+/);
  if (tokens.some((t) => /^(zo|zi)nyu/.test(t))) return `${b('nyu-')} goes in front of the time prefix: first <i>not</i>, then <i>when</i>, then the verb.`;
  const got = tokens.flatMap((t) => partsOf(t, tiles));
  const left = [...got], missing = [];
  for (const w of want) { const i = left.indexOf(w); if (i >= 0) left.splice(i, 1); else missing.push(w); }
  const mean = meanings(item);

  if (!missing.length && !left.length) {
    // same pieces, wrong places
    const tagOf = (ps) => { const m = {}; ps.forEach((p, i) => { if ((p === 'su' || p === 'obu') && ps[i - 1]) m[ps[i - 1]] = p; }); return m; };
    const a = tagOf(want), g = tagOf(got);
    const swapped = Object.keys(a).find((n) => g[n] && g[n] !== a[n]);
    if (swapped) return `The tags are the wrong way round. ${b('su')} ${TAG.su}, ${b('obu')} ${TAG.obu}.`;
    if (['kue', 'po', 'ya'].some((p) => tiles.has(p) && want.at(-1) === p && got.at(-1) !== p)) return `${b(want.at(-1))} goes at the very end.`;
    const pre = got.findIndex((p, i) => p.endsWith('-') && (!got[i + 1] || TAG[got[i + 1]]));
    if (pre >= 0) return `${b(got[pre])} is a prefix, so it needs a word right behind it.`;
    if (TAG[got[0]] && got[0] !== 'ya') return `${b(got[0])} comes after its noun, never first.`;
    return 'All the right pieces, but not in the right places. Keep each noun together with what describes it and with its tag.';
  }
  const time = missing.find((m) => m === 'zo-' || m === 'zi-');
  if (time && left.some((l) => l === 'zo-' || l === 'zi-')) return `Check the time: ${b('zo-')} is the past, ${b('zi-')} the future.`;
  const typo = left.find((l) => missing.some((m) => near(l, m) && !TAG[m]));
  if (typo) return `Nearly. Check the spelling of ${b(typo)}.`;
  const tag = missing.find((m) => TAG[m]);
  const wrongTag = left.find((l) => TAG[l]);
  if (tag && wrongTag) return `Look at ${b(wrongTag)} again. You need the tag that ${TAG[tag]}.`;
  if (tag) return `A small word is missing: the one that ${TAG[tag]}.`;
  const prefix = missing.find((m) => PREFIX[m]);
  if (prefix) return `Something is missing: the piece for ${PREFIX[prefix]}.`;
  if (missing.length && mean[missing[0]]) return left.length ? `${b(left[0])} is not the word you need here. Look for “${mean[missing[0]]}”.` : `A word is missing: “${mean[missing[0]]}”.`;
  if (left.length) return `${b(left[0])} does not belong in this sentence.`;
  return 'Not quite. Try again, or look at the answer.';
}

/** tiles -> written Ringa: prefixes join the next tile, -ji the one before. in- keeps its hyphen. */
export function join(tiles) {
  let out = '', glue = true;
  for (const t of tiles) {
    if (t.startsWith('-')) { out += t.slice(1); glue = false; continue; }
    out += (glue || !out ? '' : ' ') + (t.endsWith('-') && t !== 'in-' ? t.slice(0, -1) : t);
    glue = t.endsWith('-');
  }
  return out;
}

/* ---------- word cards ---------- */
/** days until a card in box 0..5 comes back */
export const BOX_DAYS = [0, 1, 3, 7, 16, 35];
const DAY = 86400000;

/** a card after an answer: right moves it up a box, wrong sends it back to the first */
export function grade(card, right, now = Date.now()) {
  const b = right ? Math.min((card?.b ?? 0) + 1, BOX_DAYS.length - 1) : 0;
  return { b, due: now + BOX_DAYS[b] * DAY };
}
/** cards that were never seen are due at once; a little slack, so tomorrow's cards are ready tomorrow morning */
export const isDue = (card, now = Date.now()) => !card || card.due <= now + DAY / 4;
