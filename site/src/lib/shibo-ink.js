/* Reading hand-drawn Shibo. No network, no trained model: a drawing is laid over every sign and
   the best fit wins. The signs come from generated/strokes.json, which tools/build_site.py writes
   from tools/shibo.py, so a change to a sign there reaches this file by itself.

   How a drawing is compared with a sign:
     1. both are turned into about 60 points that know which way the line runs there. Which stroke
        came first, its direction, and whether the pen was lifted in between do not matter;
     2. the drawing is scaled to the sign's box, then nudged, turned and slanted towards it;
     3. each part of the sign (head, stem, marks) may also slide a little by itself, as it does in
        handwriting;
     4. the cost is what is left: ink with no line of the sign near it, and lines of the sign with no
        ink near them. A stroke counts as a whole, so a missing small mark is not drowned by the stem.
   Points are [x, y] with y down. */

const SIZE = 80;             // drawings and signs are both compared at this size
const POINTS = 60;
const TURN = 213;            // cost of a line running the wrong way (squared box units, at 90 degrees)
const FAR = 413;             // beyond this (squared) a point just counts as unmatched
const MIN_SHARE = 26;        // a stroke shorter than this many units still counts as this long
const NO_SIGN = 130;         // a best fit that costs more than this is not a sign at all
const CLEAR = 30, FAIR = 62;   // how close a drawing is to its sign: clear, fair, or shaky
const NEAR = 3;
const SLIDE = { head: .1, stem: .1, ring: .1, breath: .22, tick: .22, voice: .16, dot: .2 };   // cost of a part sliding, per squared unit
const PART = { head: 'head', cross: 'head', stem: 'stem', ring: 'ring', breath: 'breath', tick: 'tick', voice: 'voice', dot: 'dot' };

const len = (p) => { let n = 0; for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return n; };

/** n points evenly spaced along a line */
export function resample(p, n) {
  const L = len(p);
  if (p.length < 2 || L < 1e-6 || n < 2) return Array.from({ length: Math.max(1, n) }, () => [...p[0]]);
  const out = [[...p[0]]], step = L / (n - 1);
  let acc = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], d = Math.hypot(bx - ax, by - ay);
    while (d > 0 && acc + d >= step * out.length - 1e-9 && out.length < n) {
      const t = (step * out.length - acc) / d;
      out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
    }
    acc += d;
  }
  while (out.length < n) out.push([...p[p.length - 1]]);
  return out;
}

export function bounds(strokes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

/* a small moving average takes the tremor out without closing the loops */
function smooth(p) {
  if (p.length < 5) return p;
  return p.map((q, i) => (i === 0 || i === p.length - 1 ? q
    : [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4]));
}

/* strokes -> flat arrays: x, y, direction, weight, stroke number */
function cloud(strokes) {
  const lens = strokes.map(len), total = lens.reduce((a, b) => a + b, 0) || 1;
  const X = [], Y = [], U = [], V = [], W = [], K = [];
  strokes.forEach((s, k) => {
    const n = Math.max(lens[k] < 1 ? 1 : 4, Math.round(POINTS * lens[k] / total));
    let r = resample(s, n);
    if (n > 8) r = smooth(r);
    const w = Math.max(lens[k], MIN_SHARE) / n;
    for (let i = 0; i < n; i++) {
      const a = r[Math.max(0, i - 1)], b = r[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
      X.push(r[i][0]); Y.push(r[i][1]); U.push(d ? dx / d : 0); V.push(d ? dy / d : 0);
      W.push(w); K.push(k);
    }
  });
  const sum = W.reduce((a, b) => a + b, 0);
  return { n: X.length, X: Float64Array.from(X), Y: Float64Array.from(Y), U: Float64Array.from(U), V: Float64Array.from(V), W: Float64Array.from(W, (w) => w / sum), K };
}

/* nearest neighbours both ways between two clouds; fills D/N for each */
function match(a, b, m) {
  m.da.fill(Infinity, 0, a.n); m.db.fill(Infinity, 0, b.n);
  for (let i = 0; i < a.n; i++) {
    const x = a.X[i], y = a.Y[i], u = a.U[i], v = a.V[i], dot = u === 0 && v === 0;
    for (let j = 0; j < b.n; j++) {
      const dx = x - b.X[j], dy = y - b.Y[j];
      let d = dx * dx + dy * dy;
      if (d >= m.da[i] && d >= m.db[j]) continue;
      const c = u * b.U[j] + v * b.V[j], dot2 = b.U[j] === 0 && b.V[j] === 0;
      d += dot && dot2 ? 0 : dot || dot2 ? TURN * .3 : TURN * (1 - c * c);
      if (d < m.da[i]) { m.da[i] = d; m.na[i] = j; }
      if (d < m.db[j]) { m.db[j] = d; m.nb[j] = i; }
    }
  }
}
const scratch = () => ({ da: new Float64Array(400), db: new Float64Array(400), na: new Int32Array(400), nb: new Int32Array(400) });

function cost(a, b, m) {
  let ca = 0, cb = 0;
  for (let i = 0; i < a.n; i++) ca += a.W[i] * Math.min(FAR, m.da[i]);
  for (let j = 0; j < b.n; j++) cb += b.W[j] * Math.min(FAR, m.db[j]);
  return ca + cb;
}

/* least-squares affine map from the matched pairs, held back towards "no change" */
function affine(a, b, m, hold) {
  let sw = 0, mx = 0, my = 0, qx = 0, qy = 0;
  const pairs = [];
  for (let i = 0; i < a.n; i++) if (m.da[i] < FAR) pairs.push([i, m.na[i], a.W[i]]);
  for (let j = 0; j < b.n; j++) if (m.db[j] < FAR) pairs.push([m.nb[j], j, b.W[j]]);
  for (const [i, j, w] of pairs) { sw += w; mx += w * a.X[i]; my += w * a.Y[i]; qx += w * b.X[j]; qy += w * b.Y[j]; }
  if (sw < .2) return null;
  mx /= sw; my /= sw; qx /= sw; qy /= sw;
  let xx = hold, xy = 0, yy = hold, ax = hold, ay = 0, bx = 0, by = hold;
  for (const [i, j, w] of pairs) {
    const px = a.X[i] - mx, py = a.Y[i] - my, rx = b.X[j] - qx, ry = b.Y[j] - qy;
    xx += w * px * px; xy += w * px * py; yy += w * py * py;
    ax += w * px * rx; ay += w * py * rx; bx += w * px * ry; by += w * py * ry;
  }
  const det = xx * yy - xy * xy;
  const A = (ax * yy - ay * xy) / det, B = (ay * xx - ax * xy) / det, C = (bx * yy - by * xy) / det, D = (by * xx - bx * xy) / det;
  return [A, B, C, D, qx - A * mx - B * my, qy - C * mx - D * my];
}
function move(a, [A, B, C, D, E, F]) {
  const o = { n: a.n, W: a.W, K: a.K, X: new Float64Array(a.n), Y: new Float64Array(a.n), U: new Float64Array(a.n), V: new Float64Array(a.n) };
  for (let i = 0; i < a.n; i++) {
    o.X[i] = A * a.X[i] + B * a.Y[i] + E; o.Y[i] = C * a.X[i] + D * a.Y[i] + F;
    const u = A * a.U[i] + B * a.V[i], v = C * a.U[i] + D * a.V[i], d = Math.hypot(u, v) || 1;
    o.U[i] = u / d; o.V[i] = v / d;
  }
  return o;
}
const chain = ([a, b, c, d, e, f], [A, B, C, D, E, F]) =>      // first the left map, then the right one
  [A * a + B * c, A * b + B * d, C * a + D * c, C * b + D * d, A * e + B * f + E, C * e + D * f + F];
export const apply = ([A, B, C, D, E, F], [x, y]) => [A * x + B * y + E, C * x + D * y + F];

/** strokes that fit no sign well */
export const isScribble = (list) => !list.length || list[0].cost >= NO_SIGN;

export function createReader(data) {
  const pool = data.pool.map((s) => ({ role: s.r, width: s.w, entry: s.e, exit: s.x, points: Array.from({ length: s.p.length / 2 }, (_, i) => [s.p[2 * i], s.p[2 * i + 1]]) }));
  const signs = data.signs.map((s) => {
    const strokes = s.s.map((i) => pool[i]);
    // small signs (bare consonants, punctuation) are compared at the size of the others
    const own = bounds(strokes.map((k) => k.points)), size = Math.max(own.w, own.h), top = own.y0;
    const zoom = SIZE / size;
    const lines = strokes.map((k) => k.points.map(([x, y]) => [(x - own.x0) * zoom, (y - top) * zoom])), box = bounds(lines);
    const parts = strokes.map((k) => PART[k.role]);
    const pts = cloud(lines);
    return { cp: s.cp, char: String.fromCodePoint(s.cp), label: s.l, cons: s.c, vowel: s.v,
      kind: s.c == null ? 'sign' : s.v == null ? 'bare' : 'syllable', strokes, lines, unit: [1 / zoom, 0, 0, 1 / zoom, own.x0, top], box, parts, pts, names: [...new Set(parts)] };
  });
  const byLabel = new Map(signs.map((s) => [s.label, s]));
  const m = scratch();

  function clean(strokes) {
    return strokes.map((s) => s.filter((p, i) => !i || p[0] !== s[i - 1][0] || p[1] !== s[i - 1][1])).filter((s) => s.length);
  }

  /* lay the drawing's box over the sign's; a narrow or wide drawing is only partly stretched */
  function place(box, sign) {
    const t = sign.box, size = Math.max(box.w, box.h, 1e-6);
    const side = (n, of) => Math.max(n, of * .12);      // a plain line has no width of its own
    const fx = side(t.w, SIZE) / side(box.w, size), fy = side(t.h, SIZE) / side(box.h, size);
    const mid = Math.sqrt(fx * fy), r = Math.max(.62, Math.min(1.6, Math.sqrt(fx / fy)));
    return [mid * r, 0, 0, mid / r, t.cx - mid * r * box.cx, t.cy - mid / r * box.cy];
  }

  function fit(ink, sign, rounds) {
    const start = place(ink.box, sign);
    let map = start, a = move(ink.pts, map), b = sign.pts;
    match(a, b, m);
    for (let r = 0; r < rounds; r++) {
      const step = affine(a, b, m, 36);
      if (!step) break;
      map = chain(map, step); a = move(ink.pts, map);
      match(a, b, m);
    }
    let c = cost(a, b, m), slide = null;
    if (rounds) {
      // each part of the sign slides to its own ink
      slide = {};
      const moved = { ...b, X: b.X.slice(), Y: b.Y.slice() };
      let fee = 0;
      for (const name of sign.names) {
        let w = 0, sx = 0, sy = 0, n = 0;
        for (let j = 0; j < b.n; j++) if (sign.parts[b.K[j]] === name) {
          n += b.W[j];
          if (m.db[j] < FAR) { const i = m.nb[j]; w += b.W[j]; sx += b.W[j] * (a.X[i] - b.X[j]); sy += b.W[j] * (a.Y[i] - b.Y[j]); }
        }
        const k = w > 0 ? .85 / w : 0, dx = sx * k, dy = sy * k;
        slide[name] = [dx, dy];
        fee += (SLIDE[name] || .1) * (dx * dx + dy * dy) * Math.min(1, n * 3);
        for (let j = 0; j < b.n; j++) if (sign.parts[b.K[j]] === name) { moved.X[j] += dx; moved.Y[j] += dy; }
      }
      match(a, moved, m);
      const c2 = cost(a, moved, m) + fee;
      if (c2 < c) { c = c2; b = moved; } else { slide = null; match(a, b, m); }
      // a drawing that had to be turned or slanted a lot is a worse fit
      const [A, B, C, D] = map, turn = Math.atan2(C - B, A + D), slant = (B + C) / Math.sqrt(Math.abs(A * D - B * C) || 1);
      const squash = Math.log(Math.abs(A / D) || 1);
      // and one that had to shrink or grow after its box was laid over the sign's was another sign
      const grow = Math.log(Math.abs(A * D - B * C) / (start[0] * start[3]) || 1e-9);
      c += 75 * turn * turn + 25 * slant * slant + 20 * squash * squash + 40 * grow * grow;
    }
    return { cost: c, map, a, b, slide };
  }

  const inkOf = (strokes) => {
    const s = clean(strokes);
    if (!s.length) return null;
    const box = bounds(s), size = Math.max(box.w, box.h);
    if (size < 1e-6) return null;
    const k = SIZE / size, scaled = s.map((q) => q.map(([x, y]) => [(x - box.x0) * k, (y - box.y0) * k]));
    return { strokes: s, unit: [k, 0, 0, k, -box.x0 * k, -box.y0 * k], pts: cloud(scaled), box: bounds(scaled) };
  };

  /** strokes [[[x, y], ...], ...] in any unit -> the signs it could be, best first: [{sign, cost, p}] */
  function read(strokes, { top = 5, among = signs } = {}) {
    const ink = inkOf(strokes);
    if (!ink) return [];
    const rough = among.map((sign) => ({ sign, cost: fit(ink, sign, 0).cost })).sort((x, y) => x.cost - y.cost);
    const fine = rough.slice(0, 45).map(({ sign }) => ({ sign, cost: fit(ink, sign, 4).cost })).sort((x, y) => x.cost - y.cost);
    const best = fine[0].cost, soft = fine.map((f) => Math.exp((best - f.cost) / 7)), sum = soft.reduce((x, y) => x + y, 0);
    return fine.slice(0, top).map((f, i) => ({ ...f, p: soft[i] / sum }));
  }

  /** Where a sign lies under a drawing: its strokes in the drawing's own coordinates. The drawing
      was fitted (f) to the sign it reads as, so a wrong mark does not push the model out of place. */
  function under(ink, f, as, sign) {
    const [A, B, C, D, E, F] = chain(ink.unit, f.map), det = A * D - B * C;
    const back = [D / det, -B / det, -C / det, A / det, (B * F - D * E) / det, (C * E - A * F) / det];
    const [z, , , , x0, y0] = as.unit;
    return sign.strokes.map((s) => s.points.map(([x, y]) => apply(back, [(x - x0) / z, (y - y0) / z])));
  }

  /** A drawing that was meant to be one given sign: what it reads as, how each part came out, and
      whether the strokes came in the usual order. */
  function judge(strokes, sign) {
    const ink = inkOf(strokes);
    if (!ink) return null;
    const list = read(strokes, { top: 3 }), f = fit(ink, sign, 4), { a, b } = f;
    match(a, b, m);
    const sum = {}, share = {};
    for (let j = 0; j < b.n; j++) {
      const name = sign.parts[b.K[j]];
      sum[name] = (sum[name] || 0) + b.W[j] * Math.min(FAR, m.db[j]); share[name] = (share[name] || 0) + b.W[j];
    }
    const parts = sign.names.map((name) => ({ name, off: sum[name] / share[name] }));
    // which stroke of the sign each drawn stroke is, by a vote of its points
    const drawn = ink.strokes.map(() => new Map());
    for (let i = 0; i < a.n; i++) if (m.da[i] < FAR) { const v = drawn[a.K[i]], k = b.K[m.na[i]]; v.set(k, (v.get(k) || 0) + 1); }
    const as = drawn.map((v) => [...v].sort((x, y) => y[1] - x[1])[0]?.[0] ?? -1);
    const whole = as.length === sign.strokes.length && new Set(as).size === as.length && !as.includes(-1);
    // the two voicing marks are twins, so either may come first
    const twin = (k) => (sign.strokes[k].role === 'voice' ? sign.strokes.findIndex((s) => s.role === 'voice') : k);
    const jump = whole ? as.findIndex((k, i) => i && twin(k) < twin(as[i - 1])) : -1;
    // the reader may prefer a near twin by a hair; when we know what was meant, that is a pass
    const right = list[0].sign === sign || (f.cost - list[0].cost < NEAR && list.some((l) => l.sign === sign));
    return { right, read: right ? sign : list[0].sign, fits: list[0].cost < NO_SIGN, cost: f.cost, grade: f.cost < CLEAR ? 3 : f.cost < FAIR ? 2 : 1,
      parts, count: ink.strokes.length, order: whole ? jump < 0 : null, swapped: jump < 0 ? null : [sign.strokes[as[jump]].role, sign.strokes[as[jump - 1]].role],
      under: !right && list[0].sign.kind === sign.kind && sign.kind !== 'sign' ? under(ink, fit(ink, list[0].sign, 4), list[0].sign, sign) : under(ink, f, sign, sign) };
  }

  return { signs, byLabel, read, judge };
}
