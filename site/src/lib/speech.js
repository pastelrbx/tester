/* Ringa text -> sound, as plain numbers: no browser needed, so tools/test_speech.js can run it.
   The browser side (loading, playing) is voice.js; the button is components/Say.svelte.

   plan(text)               what to say: words, morae and the recordings to join
   render(text, voice, o)   -> { samples, rate, words: [{ text, start, end }], morae: [{ start, word }] }  (seconds)
                            morae follow units() in shibo.js one to one: a syllable, an -n and a bare consonant are a beat each

   The recordings run from the middle of one vowel to the middle of the next ("a-k-i") and are
   stored as pitch periods of a fixed length, see tools/build_voice.py. Joining them is a cross-fade
   between periods that are already in step; the melody comes from re-spacing the periods. */
import { C, V, syllabify, toLatin, hasShibo } from './shibo.js';

const MORA = 0.19;              // seconds per beat at normal speed: every mora gets the same (§5)
const LOUD = 2.2;               // the recordings leave headroom
const PAUSE = { ',': 0.22, '.': 0.42, '?': 0.42, '!': 0.42 };
const LABIAL = ['p', 'b', 'f', 'v', 'm'], VELAR = ['k', 'g'];
const NOISY = ['p', 't', 'k', 'f', 's', 'sh', 'h', 'ts', 'ch'];   // no pitch of their own
const isV = (x) => x !== undefined && x !== '' && V.includes(x);

/* ---------- text -> words ---------- */

/* Letters Ringa does not have, for names and half-typed words: nearest sound (§10, §11). */
const NEAR = { l: 'r', q: 'k', x: 'k', c: 'k' };

/* Like syllabify(), but never refuses: a consonant that has no vowel becomes a bare one. */
function readWord(word) {
  try { return syllabify(word); } catch { /* not a Ringa word: do the best we can */ }
  const w = word.replace(/c(?!h)|[lqx]/g, (m) => NEAR[m]);
  const cons = C.filter(Boolean).sort((a, b) => b.length - a.length);
  const out = [];
  for (let i = 0; i < w.length;) {
    if (isV(w[i])) { out.push(['', w[i], '']); i++; continue; }
    const c = cons.find((x) => w.startsWith(x, i));
    if (!c) { i++; continue; }
    i += c.length;
    if (isV(w[i])) { out.push([c, w[i], '']); i++; }
    else if (c === 'n' && out.length && out.at(-1)[1] && !out.at(-1)[2]) out.at(-1)[2] = 'n';
    else out.push([c, null, '']);
  }
  return out;
}

/* Phrases between punctuation: [{ end: ',.?!' or '', words: [{ text, syl: [[c, v, n]] }] }] */
export function phrases(text) {
  const plain = (hasShibo(text) ? toLatin(text) : text)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[’‘ʼ]/g, "'")
    .replace(/n[-–](?=[aeiouy])/g, "n'").replace(/(?<=[a-z'])[-–](?=[a-z])/g, '')   // zo-eda is one word
    .replace(/[;:—…()\n]+/g, ',');
  const out = [{ end: '', words: [] }];
  for (const tok of plain.match(/[a-z']+|[.,?!]/g) || []) {
    const last = out.at(-1);
    if (tok in PAUSE) { if (last.words.length) { last.end = tok; out.push({ end: '', words: [] }); } continue; }
    const syl = readWord(tok);
    if (syl.length) last.words.push({ text: tok, syl });
  }
  if (!out.at(-1).words.length) out.pop();
  return out;
}

/* ---------- words -> recordings ---------- */

/* One phrase -> steps. Each step is a recording and what it leads into:
   { unit, from, to, word, mora, hold } where from/to are 'a e i o u', 'N M G' or '#'. */
function steps(words) {
  const out = [];
  const flat = words.flatMap((w, wi) => w.syl.map(([c, v, n], si) => ({ c, v, n, wi, si })));
  let at = '#', mora = -1, hold = false, lead = 0;
  const push = (unit, to, wi, extra = {}) => { out.push({ unit, from: at, to, word: wi, mora, ...extra }); at = to; };
  flat.forEach((s, k) => {
    const next = flat[k + 1];
    mora++;
    if (s.v == null) {
      const twin = next && next.wi === s.wi && next.c === s.c && next.v != null;
      if (twin && at !== '#') { hold = true; return; }              // takki: hold the k one beat (§4a)
      if (twin) { lead = 1; return; }                               // nothing to hold yet: just its beat
      if (V.includes(at)) push(`${at}-${s.c}-#`, '#', s.wi);
      else {                                                         // a consonant all by itself
        if (at !== '#') push('N-#', '#', s.wi);
        push(`#-${s.c}-a`, '#', s.wi, { alone: true });
      }
      return;
    }
    push(`${at}-${s.c}-${s.v}`, s.v, s.wi, { hold: hold ? s.c : '', lead });
    hold = false; lead = 0;
    if (s.n) {
      mora++;
      const c = next ? next.c : '';
      const n = LABIAL.includes(c) ? 'M' : VELAR.includes(c) ? 'G' : 'N';     // [n], [m] or [ŋ] by the next sound
      push(`${s.v}-${n}`, n, s.wi);
    }
  });
  if (at !== '#') push(`${at}-#`, '#', flat.at(-1).wi, { last: true });
  return { list: out, morae: mora + 1 };
}

export function plan(text) {
  return phrases(text).map((p) => ({ ...p, ...steps(p.words) }));
}

/* ---------- melody ---------- */

/* Semitones for each mora. Ringa has no pitch accent, so this only keeps speech from being
   flat: the phrase drifts down, each word starts with a small lift, a question rises at the end. */
function melody(phrase) {
  const n = phrase.morae, out = new Array(n);
  let m = 0;
  for (const w of phrase.words) {
    const len = w.syl.reduce((a, s) => a + 1 + (s[2] ? 1 : 0), 0);
    for (let k = 0; k < len; k++, m++) {
      const drift = 2.4 - 4.4 * (n > 1 ? m / (n - 1) : .5);
      const lift = len === 1 ? -.3 : k === 0 ? .5 : k === 1 ? 1.1 : -.5;
      out[m] = drift + lift * (phrase.end === '!' ? 1.7 : 1);
    }
  }
  if (phrase.end === '?') { out[n - 1] = 5; if (n > 1) out[n - 2] = Math.min(out[n - 2], -.5); }
  else if (phrase.end === ',') out[n - 1] += 1.6;
  else out[n - 1] -= 1.2;
  return out;
}

/* ---------- recordings -> samples ---------- */

/* voice: { rate, period, units: { key: [start, n, c0, c1, hold] }, pcm: Float32Array }
   opts: { speed: 1 = normal, 0.6 = slow } */
export function render(text, voice, { speed = 1 } = {}) {
  const { rate, period: P, units, pcm } = voice;
  const beat = (MORA * rate) / P / speed;                    // one mora, in periods
  const plans = plan(text).map((p) => ({ ...p, marks: [], beats: [] }));

  /* The time line, one entry per pitch period: up to two periods of recording to mix. */
  const tl = [];
  const words = [];
  const silence = (sec) => { for (let k = Math.round((sec * rate) / P); k > 0; k--) tl.push(null); };
  silence(.03);

  for (const ph of plans) {
    const tune = melody(ph), base = words.length;
    for (const w of ph.words) words.push({ text: w.text, start: Infinity, end: 0 });
    const L = ph.list.map((s) => ({ ...s, u: units[s.unit] })).filter((s) => s.u);
    let tail = null;                                         // the unfinished vowel or nasal of the last recording
    L.forEach((s) => {
      const [at, n, c0, c1, hp] = s.u;
      const word = words[base + s.word];
      const noisy = NOISY.includes(s.unit.split('-')[1]);
      const put = (i, g = 1) => tl.push({ a: at + i, wa: g, noisy: noisy && i >= c0 && i <= c1 });

      /* 1. finish the vowel we are in: last recording's second half, this one's first half */
      const wordStart = tl.length;
      if (tail) {
        const consonant = c1 - c0;
        const nasal = 'NMG'.includes(s.from);
                let want = nasal ? beat * .8 : Math.max(beat * .66, beat - consonant);
        if (s.last) want = beat * (nasal ? .5 : .55) + n;                // the last beat is let go, not cut
        want = Math.max(10, Math.round(want));
        const own = s.last ? n : Math.max(1, c0);                                   // periods this recording brings
        const X = Math.max(1, Math.min(8, tail.n - 1, own - 1));
        const room = tail.n + own - X;
        /* shorter: skip the middle of both; longer: step through them more slowly */
        const A = want * (tail.n / room), slow = Math.max(1, want / room);
        for (let t = 0; t < want; t++) {
          const mixB = Math.min(1, Math.max(0, (t - (A - X / 2)) / X));
          const ia = Math.min(tail.n - 1, Math.round(t / slow));
          const ib = Math.max(0, own - 1 - Math.round((want - 1 - t) / slow));
          tl.push({ a: tail.at + ia, wa: 1 - mixB, b: at + ib, wb: mixB, noisy: false });
        }
        ph.marks.push([tl.length - want / 2, tune[Math.min(tail.mora, tune.length - 1)]]);
      }
      const joint = tail && !s.last ? tl.length : wordStart;
      if (s.word !== (tail ? tail.word : -1)) {
        word.start = Math.min(word.start, joint);
        if (tail) words[base + tail.word].end = joint;
      }
      if (!s.last) for (let k = s.lead ? 2 : 1; k > 0; k--) ph.beats.push([joint, base + s.word]);
      tail = null;
      if (s.last) { word.end = tl.length; return; }

      /* 2. the consonant itself, held for one more beat when it is doubled */
      const from = s.from === '#' ? 0 : c0;
      const upto = s.to === '#' ? (s.alone ? c1 : n - 1) : c1;
      for (let i = from; i <= upto && i < n; i++) {
        put(i, s.alone ? Math.min(1, (c1 + 1 - i) / 4) : 1);
        if (s.hold && i === hp) {                                    // the held half, then the beat it opens into
          holdOn(s.hold, at, c0, c1, hp);
          ph.beats.push([tl.length, base + s.word]);
        }
      }
      if (s.to === '#') { word.end = tl.length; if (s !== L.at(-1)) silence(.06 / speed); return; }

      /* 3. the vowel or nasal it opens into waits for the next recording */
      tail = { at: at + c1 + 1, n: n - c1 - 1, mora: s.mora, word: s.word };
    });

    /* Keep a consonant going for one beat from its own middle periods (stops: their closure). */
    function holdOn(c, at, c0, c1, hp) {
      const len = Math.round(beat), silent = ['p', 't', 'k', 'ts', 'ch'].includes(c), noisy = NOISY.includes(c);
      const lo = Math.max(c0 + 1, hp - 4), span = Math.max(1, Math.min(c1 - 1, hp + 4) - lo);
      let i = hp - lo, up = 1, seed = 7;
      for (let t = 0; t < len; t++) {
        if (silent) { tl.push(null); continue; }
        if (noisy) { seed = (seed * 16807) % 2147483647; i = (i + 1 + (seed % Math.max(1, span))) % (span + 1); }   // noise: shuffled, so no hum
        else { if (i + up > span || i + up < 0) up = -up; i = Math.min(span, Math.max(0, i + up)); }
        tl.push({ a: at + lo + i, wa: 1, noisy });
      }
    }

    if (ph !== plans.at(-1)) silence((PAUSE[ph.end] || .3) / Math.sqrt(speed));
  }
  silence(.05);

  /* Pitch for every period: smooth between the vowel centres of a phrase. */
  const pts = plans.flatMap((p) => p.marks);
  const semis = new Float32Array(tl.length);
  for (let i = 0, k = 0; i < tl.length; i++) {
    while (k < pts.length && pts[k][0] < i) k++;
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k)];
    if (!a) continue;
    const t = b[0] > a[0] ? Math.min(1, Math.max(0, (i - a[0]) / (b[0] - a[0]))) : 0;
    semis[i] = a[1] + (b[1] - a[1]) * (.5 - .5 * Math.cos(Math.PI * t));
  }

  /* Overlap-add: walk through time, one (re-spaced) pitch period at a time. */
  const samples = new Float32Array((tl.length + 2) * P);
  const weight = new Float32Array(samples.length);
  const win = Float32Array.from({ length: 2 * P }, (_, i) => .5 - .5 * Math.cos((Math.PI * i) / P));
  let t = P;
  while (t < tl.length * P) {
    const i = Math.round(t / P) - 1, e = tl[i];
    const step = e && !e.noisy ? P / 2 ** (semis[i] / 12) : P;
    const o = Math.round(t) - P;
    for (let j = 0; j < 2 * P; j++) weight[o + j] += win[j];
    if (e) {
      const a = e.a * P, b = e.wb ? e.b * P : 0;             // period k is centred on sample (k + 1) * P
      for (let j = 0; j < 2 * P; j++) samples[o + j] += win[j] * (pcm[a + j] * e.wa + (e.wb ? pcm[b + j] * e.wb : 0));
    }
    t += step;
  }
  let peak = 0;
  for (let i = 0; i < samples.length; i++) { samples[i] /= Math.max(.2, weight[i]); peak = Math.max(peak, Math.abs(samples[i])); }
  const gain = Math.min(LOUD, .9 / (peak || 1));
  for (let i = 0; i < samples.length; i++) samples[i] *= gain;

  const sec = (p) => (p * P) / rate;
  return {
    samples, rate,
    words: words.map((w) => ({ text: w.text, start: sec(w.start), end: sec(w.end) })),
    morae: plans.flatMap((p) => p.beats.map(([p0, word]) => ({ start: sec(p0), word }))),
  };
}
