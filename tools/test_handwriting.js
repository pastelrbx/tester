#!/usr/bin/env node
// Tests the reader behind the site's Write page (site/src/lib/shibo-ink.js) on simulated handwriting.
// Every sign is redrawn many times by an unsteady hand: turned, slanted, stretched, bent as a whole,
// each stroke moved, resized and turned by itself, ends cut short or overshot, curves flattened, a
// tremor on top, strokes in any order and direction, joined or broken, sampled finely or coarsely.
// The reader is not trained, but its few constants were tuned on drawings from this same simulator
// (other random seeds), so real hands may do a little worse than these numbers.
// Usage: python3 tools/build_site.py && node tools/test_handwriting.js [--reps 5] [--seed 1] [--confusions]
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'site', 'src', 'lib');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : Number(process.argv[i + 1]); };

// how unsteady: units of the 100 x 100 box, degrees, or chances
const HANDS = {
  neat: { turn: 3, slant: .04, stretch: .06, bend: 1.2, move: 1.2, size: .05, twist: 3, ends: .03, cut: 0, shake: .3, order: 0, flip: 0, join: 0, split: 0 },
  everyday: { turn: 5, slant: .08, stretch: .12, bend: 2.5, move: 2.2, size: .09, twist: 6, ends: .07, cut: .1, shake: .6, order: .3, flip: .15, join: .1, split: .05 },
  hasty: { turn: 7, slant: .12, stretch: .16, bend: 3.8, move: 3.2, size: .13, twist: 9, ends: .11, cut: .25, shake: 1, order: .5, flip: .3, join: .25, split: .1 },
  wild: { turn: 10, slant: .16, stretch: .2, bend: 5.2, move: 4.5, size: .18, twist: 13, ends: .15, cut: .4, shake: 1.5, order: .5, flip: .3, join: .35, split: .15 },
};
// the share of signs that must be read right (first answer / among the first three), a little under what it reaches
const FLOOR = { neat: [.98, .99], everyday: [.95, .98], hasty: [.8, .92], wild: [.5, .7] };

function rng(seed) {
  let s = seed >>> 0;
  const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { u, n: (sd) => sd * Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()) };
}

function draw(sign, hand, r, resample) {
  const h = HANDS[hand];
  let strokes = sign.strokes.map((s) => s.points.map((p) => [...p]));
  const waves = Array.from({ length: 3 }, () => ({ a: r.n(h.bend / 1.7), b: r.n(h.bend / 1.7), fx: r.n(.035), fy: r.n(.035), p: r.u() * 6.3, q: r.u() * 6.3 }));
  strokes = strokes.map((s) => {
    if (s.length > 1) {
      s = resample(s, 48);
      const k = Math.round(r.u() * h.cut * 7);                       // cut the corners
      if (k) s = s.map((p, i) => { const q = s.slice(Math.max(0, i - k), i + k + 1); return [0, 1].map((d) => q.reduce((t, c) => t + c[d], 0) / q.length); });
      for (const end of [0, 1]) {                                     // stop short, or run on
        const e = Math.round(r.n(h.ends) * 48 / 1.4);
        if (end) s.reverse();
        if (e > 0) s = s.slice(Math.min(e, 14));
        else if (e < 0) { const [a, b] = [s[0], s[3]]; s = [[a[0] + (a[0] - b[0]) / 3 * -e, a[1] + (a[1] - b[1]) / 3 * -e], ...s]; }
        if (end) s.reverse();
      }
    }
    const cx = s.reduce((t, p) => t + p[0], 0) / s.length, cy = s.reduce((t, p) => t + p[1], 0) / s.length;
    const k = Math.exp(r.n(h.size)), a = r.n(h.twist) * Math.PI / 180, mx = r.n(h.move), my = r.n(h.move);
    return s.map(([x, y]) => { const u = (x - cx) * k, v = (y - cy) * k; return [cx + mx + u * Math.cos(a) - v * Math.sin(a), cy + my + u * Math.sin(a) + v * Math.cos(a)]; });
  });
  const t = r.n(h.turn) * Math.PI / 180, sl = r.n(h.slant), sx = Math.exp(r.n(h.stretch)), px = 60 + r.u() * 340;
  let tx = 0, ty = 0;
  strokes = strokes.map((s) => resample(s, s.length < 2 ? 1 : Math.max(4, Math.round(6 + r.u() * 40))).map(([x, y]) => {
    for (const w of waves) { x += w.a * Math.sin(w.fx * x + w.fy * y + w.p); y += w.b * Math.sin(w.fy * x - w.fx * y + w.q); }
    tx = .6 * tx + r.n(h.shake * .8); ty = .6 * ty + r.n(h.shake * .8);
    x = (x + tx) * sx + sl * y; y += ty;
    return [(x * Math.cos(t) - y * Math.sin(t)) * px / 100, (x * Math.sin(t) + y * Math.cos(t)) * px / 100];
  }));
  if (r.u() < h.join && strokes.length > 1) { const i = Math.floor(r.u() * (strokes.length - 1)); strokes.splice(i, 2, [...strokes[i], ...strokes[i + 1]]); }
  if (r.u() < h.split) { const i = Math.floor(r.u() * strokes.length), s = strokes[i]; if (s.length > 9) { const c = 3 + Math.floor(r.u() * (s.length - 6)); strokes.splice(i, 1, s.slice(0, c), s.slice(c)); } }
  strokes = strokes.map((s) => (r.u() < h.flip ? s.reverse() : s));
  if (r.u() < h.order) strokes = strokes.map((s) => [r.u(), s]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  return strokes;
}
module.exports = { HANDS, draw, rng };

if (require.main === module) (async () => {
  const { createReader, resample, isScribble } = await import(path.join(SITE, 'shibo-ink.js'));
  const reader = createReader(JSON.parse(fs.readFileSync(path.join(SITE, 'generated', 'strokes.json'), 'utf8')));
  const reps = arg('reps', 5), seed = arg('seed', 1);
  let bad = 0;
  for (const sign of reader.signs) {
    const got = reader.read(sign.strokes.map((s) => s.points))[0].sign.label;
    if (got !== sign.label) { bad++; console.log(`FAIL a clean ${sign.label} reads as ${got}`); }
  }
  // the practice mode's verdicts: [the sign asked for, the sign drawn, strokes left out, right?, read as, usual order?]
  for (const [ask, drew, skip, right, as, order] of [
    ['ka', 'ka', [], true, 'ka', true], ['ga', 'ka', [], false, 'ka', null], ['ka', 'ga', [], false, 'ga', null],
    ['sa', 'ta', [], false, 'ta', null], ['ke', 'ka', [], false, 'ka', true], ['ki', 'ki', [2], false, 'ka', null], ['p', 'pa', [], false, 'pa', true]]) {
    const v = reader.judge(reader.byLabel.get(drew).strokes.filter((_, i) => !skip.includes(i)).map((s) => s.points), reader.byLabel.get(ask));
    const got = [v.right, v.read.label, v.order], want = [right, as, order];
    if (String(got) !== String(want)) { bad++; console.log(`FAIL asked ${ask}, drew ${drew} without ${skip}: ${got}, expected ${want}`); }
  }
  const back = reader.judge(reader.byLabel.get('ka').strokes.map((s) => s.points).reverse(), reader.byLabel.get('ka'));
  if (!back.right || back.order !== false) { bad++; console.log('FAIL ka written stem first should be right, in another order'); }
  // scribbles are turned down
  const s = rng(9);
  let taken = 0;
  for (let i = 0; i < 100; i++) taken += !isScribble(reader.read(Array.from({ length: 1 + Math.floor(s.u() * 4) }, () => Array.from({ length: 5 + Math.floor(s.u() * 5) }, () => [s.u() * 100, s.u() * 100]))));
  console.log(`scribbles  100 random ones: ${100 - taken} turned down`);
  if (taken > 40) { bad++; console.log('FAIL too many scribbles pass for signs'); }
  for (const [k, hand] of Object.keys(HANDS).entries()) {
    const r = rng(seed * 1000 + k), miss = new Map();
    let one = 0, three = 0, cons = 0, vow = 0, n = 0, t = process.hrtime.bigint();
    for (const sign of reader.signs) for (let i = 0; i < reps; i++) {
      const got = reader.read(draw(sign, hand, r, resample), { top: 3 }).map((g) => g.sign);
      n++; one += got[0] === sign; three += got.includes(sign); cons += got[0].cons === sign.cons; vow += got[0].vowel === sign.vowel;
      if (got[0] !== sign) { const key = `${sign.label} as ${got[0].label}`; miss.set(key, (miss.get(key) || 0) + 1); }
    }
    const ms = Number(process.hrtime.bigint() - t) / 1e6 / n, pc = (x) => (100 * x / n).toFixed(1) + '%';
    console.log(`${hand.padEnd(9)} ${n} drawings: right ${pc(one)}, in the first three ${pc(three)} (consonant ${pc(cons)}, vowel ${pc(vow)}), ${ms.toFixed(1)} ms each`);
    if (one / n < FLOOR[hand][0] || three / n < FLOOR[hand][1]) { bad++; console.log(`FAIL ${hand}: below the floor of ${FLOOR[hand].map((f) => 100 * f + '%').join(' / ')}`); }
    if (process.argv.includes('--confusions')) console.log('   ', [...miss].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([a, b]) => `${a} ${b}`).join(', '));
  }
  if (bad) process.exit(1);
  console.log('handwriting: all passed');
})();
