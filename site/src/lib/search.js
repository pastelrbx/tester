/* Quick search: finds words, topics and pages in the index served at /search.json.
   Plain functions with no Svelte in them, so tools/test_search.js can run them in node.

   A query is matched exactly first. Typos are only forgiven when nothing matches it well,
   so a correct word never gets drowned in near misses ("water" does not list "later"). */

export const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'").trim();
const tokens = (s) => norm(s).match(/[a-z0-9']+/g) || [];

/* the everyday spelling of a borrowed word, folded the way Ringa spells it: color -> koror */
const ringaSpelling = (s) => s.replace(/l/g, 'r').replace(/c(?!h)|q/g, 'k');

/** the meanings inside one definition: "to eat, have a meal (casual)" -> ["eat", "have a meal"] */
function senses(meaning) {
  return norm(meaning).replace(/\([^)]*\)/g, ' ').split(/[,;/]/)
    .map((s) => s.replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(to|a|an|the) (?=.)/, ''))
    .filter(Boolean);
}

/** how many typos a word of this length may have */
const allowed = (n) => (n < 4 ? 0 : n < 8 ? 1 : 2);

/** edits between a and b (insert, delete, replace, swap neighbours), or Infinity when over max */
export function distance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return Infinity;
  let prev2 = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      row[j] = d;
      if (d < best) best = d;
    }
    if (best > max) return Infinity;
    prev2 = prev; prev = row;
  }
  return prev[b.length] <= max ? prev[b.length] : Infinity;
}

/** a near miss: 44 for a small typo down to about 20, 0 when it is a different word */
function fuzzy(q, word) {
  const max = allowed(q.length);
  if (!max || word.length < 3) return 0;
  const slip = q[0] === word[0] ? 0 : 6;             // people rarely get the first letter wrong
  const d = distance(q, word, max);
  if (d <= max) return 44 - 8 * d - slip;
  if (word.length > q.length) {                      // still typing: "restuar" -> restaurant
    for (const n of [q.length, q.length + 1, q.length - 1]) {
      const p = distance(q, word.slice(0, n), max);
      if (p <= max) return 34 - 7 * p - slip;
    }
  }
  return 0;
}

const best = (list, f) => list.reduce((m, x) => Math.max(m, f(x)), 0);

/** how well one typed word matches one word of a text */
const tokenScore = (t, w) => (w === t ? 70 : t.length > 1 && w.startsWith(t) ? 55 : 0);

/** the dictionary form behind an English word, as guesses: cars -> car, eating -> eat, running -> run, making -> make */
function plain(t) {
  const m = t.length > 3 && t.match(/^(.{2,}?)(ing|ed|es|s)$/);
  if (!m) return [];
  return [m[1], m[1] + 'e', m[1].replace(/(.)\1$/, '$1')];
}

/** exact and typo scores of a query against a text's words; every typed word has to be found */
function phrase(qt, words) {
  let sum = 0, typo = 0, clean = true;
  for (const t of qt) {
    const s = best(words, (w) => tokenScore(t, w)) || (plain(t).some((p) => words.includes(p)) ? 52 : 0);
    if (s) { sum += s; typo += Math.min(s, 44); continue; }
    clean = false;
    const f = best(words, (w) => fuzzy(t, w));
    if (!f) return [0, 0];
    typo += f;
  }
  return [clean ? sum / qt.length : 0, typo / qt.length];
}

function scoreWord(e, q, qt) {
  if (e.r === q) return [100, 0];
  const at = e.senses.indexOf(q);
  if (at >= 0) return [98 - Math.min(at, 6), 0];
  let s = plain(q).some((p) => e.senses.includes(p)) ? 88 : 0;
  if (q.length > 1 && e.r.startsWith(q)) s = Math.max(s, 80 - Math.min(e.r.length - q.length, 8));
  if (e.r === ringaSpelling(q)) s = Math.max(s, 78);
  if (e.senses.some((x) => x.startsWith(q + ' '))) s = Math.max(s, 74);
  const [p, typo] = phrase(qt, e.words);
  s = Math.max(s, p);
  if (!s && q.length > 2 && e.r.includes(q)) s = 40;
  return [s, Math.max(typo, qt.length === 1 ? fuzzy(q, e.r) : 0)];
}

/** the score of a mention in a section's text, below every other kind of match */
const BODY = 12;

function scoreText(e, q, qt) {
  if (e.title === q) return [96, 0];
  if (q.length > 1 && e.title.startsWith(q)) return [82, 0];
  const [p, typo] = phrase(qt, e.words);
  if (p) return [p + 6, 0];
  // the words of the section itself: every typed word has to be there, spelled right
  if (e.body && qt.every((t) => t.length > 2 && e.body.has(t))) return [BODY, 0];
  return [0, typo];
}

const FILLER = new Set(['to', 'a', 'an', 'the', 'of', 'in', 'is', 'how', 'do', 'i', 'you', 'what', 'word', 'for', 'say']);

/** the index from /search.json -> search(query) */
export function createSearch(index) {
  const words = index.words.map(([word, meaning, pos]) => ({
    word, meaning, pos, r: norm(word).replace(/-/g, ''), senses: senses(meaning), words: tokens(meaning),
  }));
  const text = (e) => ({ ...e, title: norm(e.t), words: tokens(e.t), body: e.b && new Set(e.b.split(' ')) });
  const topics = index.topics.map(text), pages = index.pages.map(text);
  const known = new Set(words.map((e) => e.r));

  /** -> { words, topics, pages, total, ringa }: best first; total counts every matching entry,
      ringa is true when the query is written in Ringa */
  return function search(query, { maxWords = 7, maxTopics = 5, maxPages = 3 } = {}) {
    const all = tokens(query);
    const qt0 = all.filter((t) => !FILLER.has(t));
    const qt = qt0.length ? qt0 : all;
    if (!qt.length) return { words: [], topics: [], pages: [], total: 0, ringa: false };
    const q = all.length === 1 ? all[0] : norm(query).replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(to|a|an|the) (?=.)/, '');

    const core = qt.join(' ');                          // "how do i say no" -> "no"
    const run = (list, score) => list.map((e) => {
      const a = score(e, q, qt);
      if (core === q) return [e, ...a];
      const b = score(e, core, qt);
      return [e, Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    });
    const scored = [run(words, scoreWord), run(topics, scoreText), run(pages, scoreText)];
    const strong = scored.some((l) => l.some((x) => x[1] >= 50));
    const pick = (l) => l.map(([e, exact, typo]) => [e, strong ? exact : Math.max(exact, typo)])
      .filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
    const [w, found, p] = scored.map(pick);
    // sections that only mention the query: worth showing when no word means it and no heading says it
    const titled = found.filter((x) => x[1] > BODY);
    const t = titled.length || (w[0]?.[1] ?? 0) >= 90 ? titled : found;
    const top = (l, n) => l.slice(0, n).map((x) => ({ ...x[0], score: x[1] }));
    return {
      words: top(w, maxWords), topics: top(t, maxTopics), pages: top(p, maxPages), total: w.length,
      ringa: all.every((x) => known.has(x)),
    };
  };
}
