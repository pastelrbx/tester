/* What the Write page says about a sign: how it is built, and what to change in an attempt.
   The words follow the feature system of tools/shibo.py and ringa/06-script.md. */
import { PLACE } from './shibo.js';

const SHAPE = { none: 'a small open ring', lips: 'a small bowl, open at the top', tip: 'a short rising dash', palate: 'a curl, open to the right', back: 'a sharp turn, like <' };
const NASAL = { lips: 'a bowl closed into a loop', tip: 'a dash that starts with a small loop', palate: 'a curl closed into a loop' };
const WAVE = { lips: 'a double bowl, like a wavy lip', tip: 'a wavy dash', palate: 'a curl with a flick out to the left' };
const VOICELESS = { b: 'p', d: 't', g: 'k', v: 'f', z: 's', j: 'sh', dz: 'ts' };
const ENDING = {
  a: 'a hook that turns back up to the left', e: 'a quick zig to the left, then a long sweep to the right',
  i: 'a plain stop, with one short tick low beside it', o: 'a round loop that crosses the stem, then a short exit to the right',
  u: 'a curl that swings right and back in over itself',
};
const EXTRA = { 'n-hook': 'a short stroke that falls and closes into a small curl', '.': 'one small ring', ',': 'one short falling tick', '?': 'a hooked stroke, with a small ring under it', '!': 'a falling teardrop, with a dot under it' };

const voiced = (c) => c in VOICELESS;
const plain = (c) => VOICELESS[c] || c;
const manner = (c) => (!c ? 'none' : 'mn'.includes(c) || c === 'ny' ? 'nasal' : ['w', 'r', 'y'].includes(c) ? 'wave' : ['ts', 'ch'].includes(plain(c)) ? 'cross' : ['f', 's', 'sh', 'h'].includes(plain(c)) ? 'breath' : 'stop');
const headShape = (c) => (manner(c) === 'nasal' ? NASAL : manner(c) === 'wave' ? WAVE : SHAPE)[PLACE[c]];

/** 'ka', '-n', 'k alone' ... */
export const nameOf = (s) => (s.label === 'n-hook' ? '-n' : s.kind === 'bare' ? `${s.label} alone` : s.label);
/** the same, for a small label */
export const tagOf = (s) => (s.label === 'n-hook' ? '-n' : s.label);

/** the parts of a sign in writing order, in words: [[title, text], ...] */
export function recipe(s) {
  if (s.kind === 'sign') return [['Shape', EXTRA[s.label]]];
  const out = [['Head', headShape(s.cons)]];
  if (manner(s.cons) === 'cross') out.push(['Across the head', 'one short tick']);
  out.push(s.kind === 'bare' ? ['Below', 'a small closed ring: no vowel'] : ['Stem', `it falls and ends in ${ENDING[s.vowel]}`]);
  if (manner(s.cons) === 'breath') out.push([s.kind === 'bare' ? 'Beside the ring' : 'Beside the stem', s.kind === 'bare' ? 'one short tick' : 'one short tick, high up']);
  if (voiced(s.cons)) out.push(['Top right', `two short marks, which turn ${plain(s.cons)} into ${s.cons}`]);
  return out;
}

const ROLE = { head: 'the head', cross: 'the tick across the head', stem: 'the stem', ring: 'the ring', breath: 'the high tick', tick: 'the low tick', voice: 'the voicing marks', dot: 'the dot' };
const WEAK = 34;      // a part that is off by more than this is worth a word (see judge() in shibo-ink.js)

/** the notes on one attempt: [[kind, text], ...], kind 'fix' (it reads as something else) | 'note' | 'good' */
export function notes(v, sign) {
  const out = [];
  if (!v.right && !v.fits) return [['fix', 'This does not look like any sign yet. Press Show me, then follow the strokes.']];
  if (!v.right) {
    const r = v.read;
    if (r.kind === 'sign' || sign.kind === 'sign') out.push(['fix', `${sign.kind === 'sign' ? 'It should be' : 'Start with the head:'} ${sign.kind === 'sign' ? EXTRA[sign.label] : headShape(sign.cons)}.`]);
    else {
      if (r.cons !== sign.cons) {
        if (plain(r.cons) !== plain(sign.cons)) {
          const a = manner(sign.cons), b = manner(r.cons);
          if (headShape(sign.cons) !== headShape(r.cons)) out.push(['fix', `The head should be ${headShape(sign.cons)}.`]);
          if (a !== b && a === 'cross') out.push(['fix', 'Add one short tick across the head.']);
          else if (a !== b && a === 'breath') out.push(['fix', 'Add one short tick high up beside the stem.']);
          else if (a !== b && a === 'stop' && (b === 'cross' || b === 'breath')) out.push(['fix', 'Leave out the extra tick: the plain head is enough.']);
        }
        if (voiced(sign.cons) && !voiced(r.cons)) out.push(['fix', `Add two short marks at the top right. They turn ${plain(sign.cons)} into ${sign.cons}.`]);
        if (!voiced(sign.cons) && voiced(r.cons)) out.push(['fix', `Leave out the two marks at the top right. They turn ${plain(r.cons)} into ${r.cons}.`]);
      }
      if (r.vowel !== sign.vowel) out.push(['fix', sign.vowel == null ? 'Put a small closed ring where the stem would be.' : `End the stem in ${ENDING[sign.vowel]}.`]);
    }
  } else {
    const weak = [...v.parts].sort((a, b) => b.off - a.off)[0];
    if (weak.off > WEAK && v.grade < 3) out.push(['note', `${cap(ROLE[weak.name])} is the part furthest from the model.`]);
    else out.push(['good', v.grade === 3 ? 'Every part is where it should be.' : 'All the parts are there.']);
  }
  if (v.right && v.order === false) out.push(['note', `You wrote ${ROLE[v.swapped[1]]} before ${ROLE[v.swapped[0]]}. It reads the same, but the usual order is the other way round.`]);
  if (v.right && v.order) out.push(['good', sign.strokes.length > 1 ? 'The strokes came in the usual order.' : 'One stroke, as it should be.']);
  return out;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const by = (cons, vowels = ['a', 'e', 'i', 'o', 'u']) => cons.flatMap((c) => vowels.map((v) => c + v));
const CONS = ['p', 'b', 't', 'd', 'k', 'g', 'f', 'v', 's', 'z', 'sh', 'j', 'h', 'm', 'n', 'ny', 'w', 'r', 'y', 'ts', 'dz', 'ch'];
/** the practice sets, easiest first; together they hold every sign once */
export const SETS = [
  { id: 'vowels', title: 'Vowels', about: 'The ring means no consonant. Learn the five stem endings here and you have them for every other sign.', labels: by(['']) },
  { id: 'heads', title: 'p, t, k', about: 'Three plain heads: bowl, dash and angle.', labels: by(['p', 't', 'k']) },
  { id: 'ticks', title: 'f, s, sh, h', about: 'The same heads, and the curl, with a tick high beside the stem.', labels: by(['f', 's', 'sh', 'h']) },
  { id: 'loops', title: 'm, n, ny', about: 'The head closes into a loop.', labels: by(['m', 'n', 'ny']) },
  { id: 'waves', title: 'w, r, y', about: 'The head turns into a wave.', labels: by(['w', 'r', 'y']) },
  { id: 'crosses', title: 'ts, ch', about: 'A tick runs across the head.', labels: by(['ts', 'ch']) },
  { id: 'voiced', title: 'Voiced', about: 'A sign you know, plus two short marks at the top right.', labels: by(['b', 'd', 'g', 'v', 'z', 'j', 'dz']) },
  { id: 'alone', title: 'Consonants alone', about: 'The head with a small ring in place of the stem.', labels: CONS },
  { id: 'extra', title: '-n and marks', about: 'The final -n hook and the punctuation.', labels: ['n-hook', '.', ',', '?', '!'] },
];
