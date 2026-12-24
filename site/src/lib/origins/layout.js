/* Puts the language circles on the map: each starts at its place and is nudged until none overlap.
   Works in screen pixels, so text stays readable at any width. Same input, same result (no randomness). */
import { PLACES, project } from './places.js';

const SLOT = 12;                 // the smallest circle: big enough to tap and to hold a two-letter code
const GAP = 3;

/** langs: [{ code, words }]; width in px -> { W, H, top, land, nodes: { code: { x, y, r, small } } }
    r is the drawn radius. Area follows the number of words, except where small is true: those would be
    too tiny to read, so they are all drawn at the smallest size, as an outline. */
export function layout(langs, width) {
  const W = Math.max(280, Math.round(width));
  const max = Math.max(...langs.map((l) => l.words), 1);
  const mapH = Math.round(W * (W < 520 ? 1.16 : 0.92));
  const big = Math.sqrt(W * mapH) * (W < 520 ? 0.122 : 0.108);
  const made = langs.map(({ code, words }) => {
    const r = big * Math.sqrt(words / max), small = r < SLOT;
    return { code, small, r: small ? SLOT : r, far: PLACES[code]?.[1] == null };
  });

  // the "further away" row (or rows) along the top
  let x = 14, y = 40;
  for (const n of made.filter((n) => n.far)) {
    if (x + 2 * n.r > W - 14) { x = 14; y += 2 * SLOT + 8; }
    n.x = x + n.r; n.y = y + SLOT;
    x += 2 * n.r + 8;
  }
  const top = made.some((n) => n.far) ? y + 2 * SLOT + 14 : 0;
  const H = top + mapH;

  // the land is scaled to the width; map units -330..430 across
  const s = W / 760, ox = W / 2 - 40 * s, oy = top + mapH / 2 + 20 * s;
  const near = made.filter((n) => !n.far);
  for (const n of near) {
    const [, lon, lat] = PLACES[n.code], [px, py] = project(lon, lat);
    n.hx = n.x = ox + px * s; n.hy = n.y = oy + py * s;
  }
  const keep = (n) => {
    n.x = Math.min(W - n.r - 6, Math.max(n.r + 6, n.x));
    n.y = Math.min(H - n.r - 8, Math.max(top + n.r + 8, n.y));
  };
  const ROUNDS = 420;
  for (let k = 0; k < ROUNDS; k++) {
    const pull = k < ROUNDS - 120 ? 0.06 : 0;       // the last rounds only push apart
    for (const n of near) { n.x += (n.hx - n.x) * pull; n.y += (n.hy - n.y) * pull; }
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
      const a = near[i], b = near[j], need = a.r + b.r + GAP;
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= need) continue;
      if (d < 0.01) { dx = 1; dy = 0.5; d = Math.hypot(dx, dy); }
      const wa = b.r * b.r / (a.r * a.r + b.r * b.r), push = (need - d) / d;   // the lighter one gives way
      a.x -= dx * push * wa; a.y -= dy * push * wa;
      b.x += dx * push * (1 - wa); b.y += dy * push * (1 - wa);
    }
    near.forEach(keep);
  }
  const round = (v) => Math.round(v * 10) / 10;
  return {
    W, H, top, land: `translate(${round(ox)} ${round(oy)}) scale(${s.toFixed(4)})`,
    nodes: Object.fromEntries(made.map((n) => [n.code, { x: round(n.x), y: round(n.y), r: round(n.r), small: n.small }])),
  };
}
