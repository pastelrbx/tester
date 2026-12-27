/* A person's name -> Ringa. Two steps:
     1. letters to sounds: a list of known names (known.js), the spelling rules of a language
        (rules.js) or another script (scripts.js)
     2. sounds to the syllable grid, by the loanword rule in ringa/01-phonology.md §10:
        nearest sound, a helper vowel to break a cluster, never a dropped vowel
   Everything runs in the page; nothing here makes a request. */
import { COMMON, READINGS, CLUES } from './rules.js';
import { KNOWN, ORDER } from './known.js';
import { readScript } from './scripts.js';

const VOWELS = 'aeiou';
const V = '[aeiouyáàâäãåæéèêëíîïóôöõøœúùûüý]', C = '(?:(?!' + V + ')\\p{L})';
const SOUND = /sh|ch|ts|dz|ny|ng|th|dh|kh|[pbtdkgfvszjhmnwrlyNQWaeiou]/g;
const isV = (t) => t !== undefined && t.length === 1 && VOWELS.includes(t);

export const MAX_LETTERS = 40;

/* ---------- step 1: letters to sounds ---------- */
const compiled = new Map();
function compile(list) {
  if (!compiled.has(list)) {
    const cls = (s) => s.replace(/V/g, V).replace(/C/g, C);
    compiled.set(list, list.map((rule) => {
      const [, pre, letters, post, sounds] = rule.match(/^(.*?)<(.+?)>([^=]*)=(.*)$/);
      // letters holding a class (C) are tried as a pattern, the rest as plain text
      return { letters, sounds, pre: pre && new RegExp(`(?:${cls(pre)})$`, 'u'), post: post && new RegExp(`^(?:${cls(post)})`, 'u') };
    }).sort((a, b) => b.letters.length - a.letters.length));
  }
  return compiled.get(list);
}

const unaccent = (s) => s.normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/[øœæßłđðıþåə]/g, (c) => ({ ø: 'o', œ: 'oe', æ: 'ae', ß: 'ss', ł: 'l', đ: 'd', ð: 'd', ı: 'i', þ: 'th', ə: 'e' })[c] ?? c);

const sounds = (s) => s.match(SOUND) || [];

function spell(word, lang) {
  const { rules, held } = READINGS[lang];
  const sets = [compile(rules), compile(COMMON)];
  const out = [], said = [], silent = [];
  let w = word;
  for (let i = 0; i < w.length;) {
    const before = w.slice(0, i), rest = w.slice(i);
    const hit = (min) => {
      for (const set of sets) {
        const r = set.find((r) => r.letters.length >= min && rest.startsWith(r.letters)
          && (!r.pre || r.pre.test(before)) && (!r.post || r.post.test(rest.slice(r.letters.length))));
        if (r) return r;
      }
    };
    const double = rest[0] === rest[1] && /[^aeiouy]/.test(rest[0]);
    const r = hit(2) || (!double && hit(1));
    if (r) {
      const t = sounds(r.sounds);
      out.push(...t);
      if (!t.length) silent.push(r.letters);
      else if (r.sounds !== r.letters) said.push([r.letters, r.sounds.replace('W', 'ö').replace('Q', '')]);
      i += r.letters.length;
    } else if (double) {
      if (held && i) out.push('Q');
      w = w.slice(0, i) + w.slice(i + 1);
    } else {
      const plain = unaccent(rest[0]);
      if (plain !== rest[0] && plain) { w = before + plain + rest.slice(1); continue; }
      out.push(...sounds(rest[0]));
      i++;
    }
  }
  return { tokens: out, said, silent };
}

function guess(word) {
  const key = unaccent(word);
  const clue = CLUES.find(([, rx]) => rx.test(word))?.[0];
  // an accent says more about the language than the order of the lists does
  if (clue && key !== word && KNOWN[clue]?.[key]) return clue;
  return ORDER.find((l) => KNOWN[l][key]) || clue || 'plain';
}

/* ---------- step 2: sounds to the grid ---------- */
const NEAREST = {
  l: ['r', 'Ringa has no l, so r stands in for it, as in ringa from lingua.'],
  th: ['t', 'Ringa has no th. The nearest sound is t.'],
  dh: ['d', 'Ringa has no soft th. The nearest sound is d.'],
  kh: ['h', 'The throaty ch or kh becomes h.'],
};

function squeeze(input, clip, note) {
  // nearest sounds first
  let t = [];
  input.forEach((s, i) => {
    if (NEAREST[s]) { note(`${s} → ${NEAREST[s][0]}`, NEAREST[s][1]); s = NEAREST[s][0]; }
    if (s === 'W') { const to = t.at(-1) === 'y' ? 'o' : 'e'; note(`ö → ${to}`, 'Ringa has five vowels. This is the nearest one.'); s = to; }
    if (s === 'ng') { if (i) t.push('n', 'g'); else t.push('n'); return; }
    if (s === 'ny' && !/^[aeiouW]$/.test(input[i + 1] || '')) { t.push('n'); return; }
    t.push(s);
  });
  // sounds that melt together
  const m = [];
  for (let i = 0; i < t.length; i++) {
    const s = t[i], next = t[i + 1], prev = m.at(-1);
    if (isV(s) && s === prev) continue;                                    // no long vowels
    if (!isV(s) && s === prev && s !== 'n') continue;
    if (s === 's' && prev === 't') { m[m.length - 1] = 'ts'; continue; }
    if (s === 'y' && isV(next)) {
      if (prev === 'n') { m[m.length - 1] = 'ny'; continue; }
      if (['sh', 'ch', 'j', 'ny'].includes(prev)) continue;
      if (prev && !isV(prev) && prev !== 'N') { if (next !== 'i') m.push('i'); continue; }   // karyera -> kariera
    }
    if (s === 'w' && isV(next) && prev && !isV(prev) && prev !== 'N') { if (next !== 'u') m.push('u'); continue; }   // queer -> kuiru
    if (s === 'y' && !isV(next)) { if (prev !== 'i') m.push('i'); continue; }
    if (s === 'w' && !isV(next)) { if (prev !== 'u') m.push('u'); continue; }
    m.push(s);
  }
  // syllables
  const units = [];
  for (let i = 0; i < m.length; i++) {
    const s = m[i], next = m[i + 1], last = units.at(-1);
    const afterVowel = last?.kind === 'syl';
    if (isV(s)) { units.push({ kind: 'syl', r: s }); continue; }
    if (s === 'N') { if (afterVowel) units.push({ kind: 'n', r: 'n' }); else units.push({ kind: 'syl', r: 'nu', added: 'u' }); continue; }
    if (s === 'Q') {
      // (the Shibo converter has no held j, so that one is written single)
      if (afterVowel && next && next !== 'j' && !isV(next) && isV(m[i + 2])) {
        if (next === 'n' || next === 'ny') units.push({ kind: 'n', r: 'n' });
        else units.push({ kind: 'bare', r: next });
        note('double letters', 'A doubled consonant is held for a beat. The first half is written as a small bare sign.');
      }
      continue;
    }
    if (isV(next)) { units.push({ kind: 'syl', r: s + next }); i++; continue; }
    if (s === 'n' && last?.kind === 'n') continue;
    if (s === 'n' && afterVowel) { units.push({ kind: 'n', r: 'n' }); continue; }
    if (s === 'm' && afterVowel && /^[pbfv]$/.test(next || '')) {
      units.push({ kind: 'n', r: 'n' });
      note(`m${next} → n${next}`, 'Before p, b, f and v, the final -n is already said as m.');
      continue;
    }
    if (!next && clip && last) {
      units.push({ kind: 'bare', r: s });
      note(`-${s} at the end`, 'Kept as a bare consonant, cut short. Loans and names may end this way.');
      continue;
    }
    const echo = s === 'h' ? (last?.r.slice(-1).match(/[aeiou]/)?.[0] || 'a') : null;
    const v = echo || (s === 't' || s === 'd' ? 'o' : 'u');
    units.push({ kind: 'syl', r: s + v, added: v });
    if (echo) note(`h → h${v}`, 'A consonant needs a vowel. After h, the vowel before it is repeated, as in daha “roof” from Dach.');
    else if (v === 'o') note(`${s} → ${s}o`, 'A consonant needs a vowel. After t and d the helper is o, as in metoro “metro”.');
    else note(`${s} → ${s}u`, 'A consonant needs a vowel after it. The usual helper is u, as in takusi “taxi”.');
  }
  return units;
}

const LEAD = { sh: 's', ch: 't', ts: 't', dz: 'd', ny: 'n' };
function write(units) {
  return units.map((u, i) => {
    const next = units[i + 1];
    if (u.kind === 'n' && next && /^[aeiouy]/.test(next.r)) return "n'";
    if (u.kind === 'bare' && next) return LEAD[u.r] || u.r;
    return u.r;
  }).join('');
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* The parts of a typed name that are read one by one. */
export function parts(name) {
  return name.normalize('NFC').slice(0, MAX_LETTERS).replace(/[’‘'ʼ`´.]/g, '').split(/[\s\-–—_,/·・]+/)
    .map((w) => w.replace(/[^\p{L}\p{M}ー]/gu, '')).filter(Boolean);
}

/* adapt('Chloé') -> { text: 'Kuroe', words: [...], notes: [{ head, text }], unread: [] }
     as     'auto' or a key of READINGS
     clip   end on a bare consonant instead of a helper vowel (Mark: maruk, not maruku) */
export function adapt(name, { as = 'auto', clip = false } = {}) {
  const notes = [], unread = [], words = [];
  const note = (head, text) => {
    const same = notes.find((n) => n.text === text);
    if (!same) notes.push({ heads: [head], text });
    else if (!same.heads.includes(head)) same.heads.push(head);
  };
  for (const raw of parts(name)) {
    const word = raw.toLocaleLowerCase('en').normalize('NFC').replace(/i̇/g, 'i');
    let lang = as, how, got;
    const script = readScript(word);
    if (script) {
      lang = null; how = 'script';
      got = { tokens: script.parts.flatMap((p) => sounds(p.to)), said: [], silent: [], script: script.name };
    } else if (!/^[\p{Script=Latin}\p{M}]+$/u.test(word)) { unread.push(raw); continue; } else {
      if (as === 'auto') lang = guess(word);
      const known = KNOWN[lang]?.[unaccent(word)];
      how = known ? 'known' : 'rules';
      got = known ? { tokens: sounds(known), said: [], silent: [] } : spell(word, lang);
    }
    const units = squeeze(got.tokens, clip, note);
    if (!units.length) { unread.push(raw); continue; }
    const closed = units.at(-1);
    words.push({
      src: raw, lang, how, units, text: capital(write(units)),
      said: got.said, silent: got.silent, script: got.script,
      closed: closed.kind === 'bare' || (!!closed.added && units.length > 1),
      beats: units.length,
    });
  }
  return { text: words.map((w) => w.text).join(' '), words, notes, unread };
}

/* The first three beats of a long name, the way long words are cut (§10, rule 3):
   Alexander -> Areku, Christopher -> Kurisu. null if the name is short already. */
export function shorten(result) {
  const long = result.words.find((w) => w.beats > 4);
  if (!long || result.words[0] !== long) return null;
  let n = 3;
  while (long.units[n]?.kind === 'n' || long.units[n - 1]?.kind === 'bare') n++;
  if (n >= long.units.length) return null;
  return capital(write(long.units.slice(0, n)));
}

/* Every different result the languages give, with the languages that agree on it. */
export function readings(name, clip = false) {
  const latin = parts(name).some((w) => !readScript(w));
  if (!latin) return [];
  const auto = adapt(name, { clip }).words.find((w) => w.lang)?.lang;
  const ids = [auto, ...Object.keys(READINGS)].filter((x, i, a) => x && a.indexOf(x) === i);
  const out = new Map();
  for (const id of ids) {
    const { text } = adapt(name, { as: id, clip });
    if (!text) continue;
    if (out.has(text)) out.get(text).ids.push(id);
    else out.set(text, { text, ids: [id] });
  }
  return [...out.values()];
}
