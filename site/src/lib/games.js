/* The rules of the games on /games, without any drawing: how a word splits into beats, how a
   guess is marked, which word belongs to which day, streaks, and typing Ringa beat by beat.
   tools/test_games.js tests this file.

   A beat is one Shibo sign: a syllable ("ka", "sho", "a") or the final hook, written "n". */
import S from './shibo.js';

export const BEATS = 3;      // the daily word is always this long
export const TRIES = 6;

/* ---------- words ---------- */

/** "suten" -> ["su", "te", "n"]; null when the word has a bare consonant or is not Ringa */
export function beats(word) {
  let syl;
  try { syl = S.syllabify(word); } catch { return null; }
  if (syl.some(([, v]) => v == null)) return null;
  return syl.flatMap(([c, v, n]) => (n ? [c + v, 'n'] : [c + v]));
}

/** beat -> its two halves. The hook is its own sign, so both halves are the hook. */
export const halves = (b) => (b === 'n' ? ['-n', '-n'] : [b.slice(0, -1), b.slice(-1)]);
/** beat -> Shibo sign */
export const glyph = (b) => S.ch(b === 'n' ? S.SIGN.n : S.cp(b.slice(0, -1), b.slice(-1)));

const OFF_SECTIONS = /gender|sex|grammar|sample/i;
const OFF_MEANINGS = /\b(vulgar|casual|slang|swear|sex|sexual|genitals?|anus|penis|vulva|vagina|buttocks|porn\w*|rape|rapist|suicide|murder\w*|kill\w*|tortur\w*|slur|nazi)\b/i;

/** Dictionary entries -> the words the games may use: no affixes, grammar words, vulgar or
    sexual words. A word is left out if any of its senses or cross-references is off limits. */
export function gameWords(entries) {
  const off = new Set(), out = new Map();
  for (const e of entries) {
    if ([e.section, ...(e.also || [])].some((s) => OFF_SECTIONS.test(s)) || OFF_MEANINGS.test(e.meaning)) off.add(e.word);
  }
  for (const e of entries) {
    if (off.has(e.word) || !/^[a-z']+$/.test(e.word)) continue;
    const had = out.get(e.word);
    if (had) { had.meanings.push(e.meaning); had.etyms.push(e.etym); continue; }
    const b = beats(e.word);
    if (b && b.length > 1) out.set(e.word, { word: e.word, beats: b, topic: e.section, meanings: [e.meaning], etyms: [e.etym] });
  }
  return [...out.values()];
}

/* ---------- the word of the day ---------- */

const EPOCH = Date.UTC(2026, 11, 24);   // day 1
/** the player's own calendar date -> day number */
export const dayNumber = (d = new Date()) => Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1);

function seed(word) {
  let h = 0x811c9dc5;
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
function mix(a, b) {
  let h = Math.imul(a ^ Math.imul(b, 0x9e3779b1), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16), 0x27d4eb2d);
  return (h ^ (h >>> 15)) >>> 0;
}

/** The word for a day. Every word draws a number for the day and the highest one wins, so
    adding or removing dictionary words leaves nearly every other day as it was (an index into
    a list would move them all). A word rests for up to a year before it can come back. */
export function wordOfDay(words, day) {
  const seeds = words.map(seed);
  const rest = Math.min(365, Math.floor(words.length * 0.7));
  const last = new Array(words.length).fill(-Infinity);
  let win = 0;
  for (let d = 1; d <= day; d++) {
    let best = -1;
    for (let i = 0; i < seeds.length; i++) {
      if (d - last[i] <= rest) continue;
      const n = mix(seeds[i], d);
      if (n > best || (n === best && words[i] < words[win])) { best = n; win = i; }
    }
    last[win] = d;
  }
  return words[win];
}

/* ---------- marking a guess ---------- */

/** Heads (consonants) and stems (vowels) are marked separately, each like a row of its own.
    -> per beat [head, stem], each 'hit' (right here), 'near' (elsewhere in the word) or 'miss' */
export function mark(guess, answer) {
  const out = guess.map(() => ['miss', 'miss']);
  for (const k of [0, 1]) {
    const g = guess.map((b) => halves(b)[k]), a = answer.map((b) => halves(b)[k]);
    const left = [];
    a.forEach((x, i) => { if (g[i] === x) out[i][k] = 'hit'; else left.push(x); });
    g.forEach((x, i) => {
      const at = left.indexOf(x);
      if (out[i][k] !== 'hit' && at >= 0) { out[i][k] = 'near'; left.splice(at, 1); }
    });
  }
  return out;
}
export const solved = (marks) => marks.every((m) => m.every((x) => x === 'hit'));

/** what the guesses so far say about each key -> { heads: {k: 'near'}, stems: {a: 'hit'} } */
export function keyMarks(guesses, answer) {
  const rank = { miss: 0, near: 1, hit: 2 }, keys = [{}, {}];
  for (const g of guesses) {
    mark(g, answer).forEach((m, i) => halves(g[i]).forEach((x, k) => {
      if (!(x in keys[k]) || rank[m[k]] > rank[keys[k][x]]) keys[k][x] = m[k];
    }));
  }
  return { heads: keys[0], stems: keys[1] };
}

/** the result as text, with no letters in it: two squares per sign */
export function shareText({ day, guesses, answer, hint, url }) {
  const sq = { hit: '🟩', near: '🟨', miss: '⬜' };
  const rows = guesses.map((g) => mark(g, answer));
  const won = rows.length > 0 && solved(rows.at(-1));
  return [`Ringa voruto ${day} · ${won ? rows.length : 'X'}/${TRIES}${hint ? ' 💡' : ''}`,
    ...rows.map((r) => r.map((m) => m.map((x) => sq[x]).join('')).join(' ')), url].filter(Boolean).join('\n');
}

/* ---------- streaks ---------- */

export const NO_STATS = { played: 0, won: 0, streak: 0, best: 0, lastDay: 0, lastWon: 0 };
/** counts a finished day, once */
export function record(stats, day, won) {
  const s = { ...NO_STATS, ...stats };
  if (s.lastDay >= day) return s;
  const streak = won ? (s.lastWon === day - 1 ? s.streak + 1 : 1) : 0;
  return { played: s.played + 1, won: s.won + (won ? 1 : 0), streak, best: Math.max(s.best, streak), lastDay: day, lastWon: won ? day : s.lastWon };
}
/** the streak as it stands today: a missed day ends it */
export const streakNow = (s, day) => (s.lastWon >= day - 1 ? s.streak : 0);

/* ---------- typing Ringa, by letters or by the pad ---------- */

/* state: { beats: ['su'], pend: 't' }, where pend is a consonant waiting for its vowel */
export const EMPTY = { beats: [], pend: '' };
const DIGRAPHS = ['sh', 'ny', 'ts', 'dz', 'ch'];
const SINGLES = [...S.C.filter((c) => c.length === 1), 'c'];
const canHook = (s, max) => s.beats.length > 0 && s.beats.length < max && s.beats.at(-1) !== 'n';

/** pad key: consonant ("ts"), vowel ("a") or hook ("-n") */
export function press(s, key, max = BEATS) {
  if (key === '-n') return canHook(s, max) ? { beats: [...s.beats, 'n'], pend: '' } : s;
  if (s.beats.length >= max) return s;
  if (S.V.includes(key)) return s.pend === 'c' ? s : { beats: [...s.beats, s.pend + key], pend: '' };
  return { ...s, pend: key };
}
/** keyboard letter: works out sh, ny, ts, dz, ch, and when an n is the hook */
export function type(s, letter, max = BEATS) {
  const l = letter.toLowerCase();
  if (l === "'") return s.pend === 'n' ? press(s, '-n', max) : s;
  if (S.V.includes(l)) return press(s, l, max);
  if (!SINGLES.includes(l)) return s;
  if (DIGRAPHS.includes(s.pend + l)) return { ...s, pend: s.pend + l };
  if (s.pend === 'n' && canHook(s, max)) s = press(s, '-n', max);
  return press(s, l, max);
}
export const erase = (s) => (s.pend ? { ...s, pend: '' } : { beats: s.beats.slice(0, -1), pend: '' });
/** a last n with nothing after it is the hook */
export const settle = (s, max = BEATS) => (s.pend === 'n' ? press(s, '-n', max) : s);

/* ---------- Shibo sprint ---------- */

const FIRST = ['', 'p', 't', 'k', 's', 'm', 'n', 'r'];
const grid = (heads) => heads.flatMap((c) => [...S.V].map((v) => c + v));
export const LEVELS = [
  { id: 'first', name: 'First signs', about: 'eight heads, five stems', signs: grid(FIRST) },
  { id: 'all', name: 'All signs', about: 'every syllable in the chart', signs: grid(S.C) },
  { id: 'words', name: 'Whole words', about: 'read real Ringa words' },
];
export const SPRINT_SECONDS = 60;

/** The next thing to read: { beats, meaning }. Signs you missed before come back more often. */
export function nextItem(level, words, missed, avoid, rnd = Math.random) {
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const again = Object.keys(missed).filter((b) => missed[b] > 0);
  const revise = again.length && rnd() < 0.35;
  for (let i = 0; ; i++) {
    let item;
    if (level.signs) {
      const known = again.filter((b) => level.signs.includes(b));
      item = { beats: [pick(revise && known.length && i < 5 ? known : level.signs)], meaning: '' };
    } else {
      const known = revise && i < 5 ? words.filter((w) => w.beats.some((b) => missed[b] > 0)) : [];
      const w = pick(known.length ? known : words);
      item = { word: w.word, beats: w.beats, meaning: w.meanings[0] };
    }
    if (item.beats.join() !== avoid || i > 20) return item;
  }
}

/** One key in the sprint. s = typing state whose beats are the signs already read.
    -> { s, result: 'right' | 'wrong' | '' } */
export function sprintKey(s, target, key, typed) {
  const at = s.beats.length, want = target[at];
  let next = typed ? type(s, key, target.length) : press(s, key, target.length);
  if (want === 'n' && next.pend === 'n') next = press({ ...next, pend: '' }, '-n', target.length);
  if (next.beats.length === at) return { s: next, result: '' };
  if (next.beats[at] === want) return { s: next, result: 'right' };
  return { s: { beats: s.beats, pend: next.pend }, result: 'wrong' };
}

/* ---------- saved in the browser ---------- */
export function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window: play on without it */ }
}
