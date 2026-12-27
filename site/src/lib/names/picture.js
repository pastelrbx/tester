/* Pictures of a name in Shibo, drawn on a canvas the way the site is printed: a few flat inks,
   each on a plate of its own, laid over each other slightly out of register.

   plates(spec, width) draws every plate once; press(canvas, printed, slip) lays them down.
   slip 1..0 slides the plates into register, which is all the page's animation does.

   The arrangement is drawn from the name itself (seed), so a name always gets the same picture
   and a shared link shows the same one. */
import S from '../shibo.js';

export const FORMATS = {
  square: { name: 'Profile picture', w: 1200, h: 1200, file: 'profile' },
  sticker: { name: 'Sticker', w: 1024, h: 1024, file: 'sticker' },
  phone: { name: 'Phone wallpaper', w: 1290, h: 2796, file: 'wallpaper' },
};
export const DESIGNS = { discs: 'Discs', waves: 'Waves', pattern: 'Pattern', seal: 'Seal' };
export const INKS = {
  paper: { name: 'Paper', bg: '#ecede7', a: '#ff5aac', b: '#ffd23f', c: '#7fa2ff', text: '#1d1a3a', blend: 'multiply' },
  yellow: { name: 'Yellow', bg: '#ffd23f', a: '#ff77ba', b: '#fff3c4', c: '#8fd0ff', text: '#1d1a3a', blend: 'multiply' },
  pink: { name: 'Pink', bg: '#ff86c2', a: '#ffe066', b: '#ffd0e6', c: '#9db4ff', text: '#1d1a3a', blend: 'multiply' },
  blue: { name: 'Blue', bg: '#2447a8', a: '#c8237a', b: '#12806b', c: '#5a35b5', text: '#fbfaf2', blend: 'lighten' },
  night: { name: 'Night', bg: '#15152a', a: '#b3246f', b: '#2c49b8', c: '#0b6b56', text: '#fbfaf2', blend: 'lighten' },
};

function random(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sheet(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  return c;
}

/* ---------- setting the name ---------- */
const SMALL = (u) => u.l === '-n' || u.v == null;       // the -n hook and bare consonants
const ASCENT = .76;                                      // signs stand on the line and are about this tall

/* the signs of each word, with a hook or bare sign kept together with the one before it */
function groups(text) {
  return text.toLowerCase().split(/\s+/).filter(Boolean).map((word) => {
    const out = [];
    for (const u of S.units(word)) {
      const g = { s: u.s, small: SMALL(u) };
      if (g.small && out.length) out.at(-1).push(g); else out.push([g]);
    }
    return out;
  });
}

/* Split the name into lines (or columns) so that it fills the box as large as it can,
   breaking inside a word only when that makes the signs clearly bigger. */
function setName(text, box, vertical, family) {
  const m = sheet(1, 1).getContext('2d');
  m.font = `100px ${family}`;
  const len = (g) => g.reduce((a, s) => a + (vertical ? (s.small ? .42 : .92) : m.measureText(s.s).width / 100), 0);
  const items = groups(text).flatMap((w, wi) => w.map((g, i) => ({ g, len: len(g), start: i === 0 && wi > 0 })));
  const gap = .4, pitch = vertical ? 1.06 : 1.08;
  const [along, across] = vertical ? [box.h, box.w] : [box.w, box.h];
  let best = null;
  const measure = (from, to) => items.slice(from, to).reduce((a, it, i) => a + it.len + (i && it.start ? gap : 0), 0);
  for (const inside of [false, true]) {
    for (let n = 1; n <= Math.min(6, items.length); n++) {
      // smallest possible longest line with n lines
      const memo = new Map();
      const split = (from, left) => {
        const key = from * 10 + left;
        if (memo.has(key)) return memo.get(key);
        let r = left === 1 ? { max: measure(from, items.length), cuts: [] } : { max: Infinity, cuts: [] };
        if (left > 1) for (let to = from + 1; to < items.length; to++) {
          if (!inside && !items[to].start) continue;
          const rest = split(to, left - 1), max = Math.max(measure(from, to), rest.max);
          if (max < r.max) r = { max, cuts: [to, ...rest.cuts] };
        }
        memo.set(key, r);
        return r;
      };
      const { max, cuts } = split(0, n);
      if (max === Infinity) continue;
      const size = Math.min(along / max, across / (n * pitch), Math.min(box.w, box.h) * .82);
      const score = size * .82 ** Math.min(3, cuts.filter((c) => !items[c].start).length);
      if (!best || score > best.score * 1.02) best = { score, size, cuts, n };
    }
  }
  if (!best) return { size: 0, signs: [] };
  const { size, cuts, n } = best;
  const signs = [], edges = [0, ...cuts, items.length];
  m.font = `${size}px ${family}`;
  // columns all start at the same height, and the longest one is centred
  const top = box.y + (box.h - Math.max(...edges.slice(1).map((e, k) => measure(edges[k], e))) * size) / 2;
  for (let k = 0; k < n; k++) {
    const line = items.slice(edges[k], edges[k + 1]);
    const long = measure(edges[k], edges[k + 1]) * size;
    if (vertical) {
      // columns run from right to left, signs from top to bottom
      const cx = box.x + box.w / 2 + ((n - 1) / 2 - k) * pitch * size;
      let y = top;
      line.forEach((it, i) => {
        if (i && it.start) y += gap * size;
        for (const s of it.g) {
          const b = m.measureText(s.s), ink = b.actualBoundingBoxRight - b.actualBoundingBoxLeft;
          const step = (s.small ? .42 : .92) * size;
          signs.push({ s: s.s, w: ink, x: cx - ink / 2 + (s.small ? size * .16 : 0), y: y + (s.small ? .32 : ASCENT + .06) * size });
          y += step;
        }
      });
    } else {
      let x = box.x + (box.w - long) / 2;
      const y = box.y + box.h / 2 + ((k - (n - 1) / 2) * pitch + ASCENT / 2) * size;
      line.forEach((it, i) => {
        if (i && it.start) x += gap * size;
        for (const s of it.g) { const w = m.measureText(s.s).width; signs.push({ s: s.s, w, x, y }); x += w; }
      });
    }
  }
  return { size, signs, family };
}

function drawName(ctx, set, dx = 0, dy = 0) {
  ctx.font = `${set.size}px ${set.family}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (const g of set.signs) ctx.fillText(g.s, g.x + dx, g.y + dy);
}

/* ---------- marks ---------- */
const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

/* dots on a turned grid; tone(x, y) 0..1 is how much ink there is */
function halftone(ctx, W, H, step, tone) {
  const R = Math.hypot(W, H) / 2, cos = Math.cos(.4), sin = Math.sin(.4);
  ctx.beginPath();
  for (let u = -R; u < R; u += step) for (let v = -R; v < R; v += step) {
    const x = W / 2 + u * cos - v * sin, y = H / 2 + u * sin + v * cos;
    const r = Math.sqrt(Math.max(0, Math.min(1, tone(x, y)))) * step * .68;
    if (r < step * .06) continue;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, 7);
  }
  ctx.fill();
}

/* a cut-out shape with a slightly uneven edge */
function blob(ctx, cx, cy, rx, ry, rnd, power = 3.2) {
  const p1 = rnd() * 7, p2 = rnd() * 7;
  ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const k = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power) * (1 + .012 * Math.sin(3 * a + p1) + .008 * Math.sin(5 * a + p2));
    ctx.lineTo(cx + c * k * rx, cy + s * k * ry);
  }
  ctx.closePath();
}

/* little gaps where the ink did not take */
function wear(ctx, W, H, rnd, amount) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const n = Math.round(amount * 1600 * (H / W));
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = .25 + rnd() * .6;
    const r = W * (.0005 + rnd() ** 6 * .0028);
    circle(ctx, rnd() * W, rnd() * H, r);
  }
  ctx.restore();
}

/* ---------- the four designs ----------
   Each adds its plates with add(color, slip, draw) and may set the box for the name. */
const ART = {
  discs({ W, H, rnd, ink, add, sticker, set, box }) {
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2, R = Math.min(box.w, box.h * .9);
    const turn = rnd() * 6.28, k = sticker ? .8 : 1;
    const at = (i, far) => [cx + Math.cos(turn + i * 2.1) * R * far, cy + Math.sin(turn + i * 2.1) * R * far * (H > W ? 1.35 : .8)];
    const [ax, ay] = at(0, .2 * k), [bx, by] = at(1, .34 * k), [dx, dy] = at(2, .4 * k);
    const ra = R * (.44 + rnd() * .06) * (sticker ? .9 : 1), rb = R * (.3 + rnd() * .1), rd = R * (.2 + rnd() * .1);
    add(ink.b, [-1, .3], (c) => circle(c, bx, by, rb));
    add(ink.a, [.8, -.7], (c) => circle(c, ax, ay, ra));
    add(ink.c, [.2, 1], (c) => {
      const far = turn + 1.2;
      c.save(); c.beginPath(); c.arc(dx, dy, rd * 1.5, 0, 7); c.clip();
      halftone(c, W, H, W * .017, (x, y) => .55 + ((x - dx) * Math.cos(far) + (y - dy) * Math.sin(far)) / (rd * 2.6));
      c.restore();
    });
    // what the edge of a sticker follows where the dots thin out
    set.solid = (c) => circle(c, dx, dy, rd * 1.5);
  },

  waves({ W, H, rnd, ink, add }) {
    const lean = (rnd() - .5) * .5, from = rnd() * 6;
    const band = (c, y0, thick, amp, phase, freq) => {
      c.beginPath();
      const y = (x) => y0 + (x - W / 2) * lean + Math.sin((x / W) * freq + phase) * amp;
      for (let x = -20; x <= W + 20; x += W / 90) c.lineTo(x, y(x));
      for (let x = W + 20; x >= -20; x -= W / 90) c.lineTo(x, y(x) + thick * (1 + .35 * Math.sin((x / W) * 3 + phase * 2)));
      c.fill();
    };
    const n = H > W ? 5 : 3, gap = H / n;
    [['b', .1, .34], ['a', .42, .3], ['c', .74, .26]].forEach(([key, off, thick], j) => {
      add(ink[key], [[-1, 0], [1, .2], [-.6, -.5]][j], (c) => {
        const freq = 5 + rnd() * 2.5, phase = from + j * 1.1;
        for (let i = -1; i <= n; i++) band(c, (i + off) * gap, gap * thick, W * .055, phase + i * .35, freq);
      });
    });
  },

  pattern({ W, H, rnd, ink, add, text, family, set, box }) {
    const word = text.toLowerCase(), size = W * .092;
    const glyphs = groups(word).map((w) => w.flat().map((g) => g.s).join('')).join(' ') + ' ';
    const turn = -.16 - rnd() * .12, shift = rnd();
    const rows = (c, odd) => {
      c.save();
      c.translate(W / 2, H / 2); c.rotate(turn);
      c.font = `${size}px ${family}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      const wide = Math.max(size, c.measureText(glyphs).width + size * .25), R = Math.hypot(W, H) / 2;
      for (let y = -R, i = 0; y < R + size; y += size * 1.12, i++) {
        if ((i % 2 === 1) !== odd) continue;
        for (let x = -R - wide * ((i * .37 + shift) % 1); x < R; x += wide) c.fillText(glyphs, x, y);
      }
      c.restore();
    };
    add(ink.a, [-1, .2], (c) => rows(c, false));
    add(ink.c, [1, -.2], (c) => rows(c, true));
    // a label for the name, as big as the name needs
    const xs = set.signs.map((s) => s.x), ends = set.signs.map((s) => s.x + s.w), ys = set.signs.map((s) => s.y);
    const cx = box.x + box.w / 2;
    const l = Math.min(...xs), r = Math.max(...ends), t = Math.min(...ys) - set.size * ASCENT, b = Math.max(...ys);
    const pad = Math.max(W * .05, set.size * .16), rx = Math.min(W * .45, Math.max(cx - l, r - cx) + pad), ry = (b - t) / 2 + pad;
    add(ink.text, [0, 1], (c) => { blob(c, cx + W * .012, (t + b) / 2 + W * .014, rx, ry, rnd, 4); c.fill(); }, 'source-over');
    add(ink.b, [0, .4], (c) => { blob(c, cx, (t + b) / 2, rx, ry, rnd, 4); c.fill(); }, 'source-over');
  },

  seal({ W, H, rnd, ink, add, set, box, sticker }) {
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const rx = box.w / 2 + W * .055, ry = box.h / 2 + W * .055;
    if (!sticker) add(ink.b, [-1, -.4], (c) => {
      const corner = rnd() < .5 ? 0 : W;
      halftone(c, W, H, W * .021, (x, y) => 1.05 - Math.hypot(x - corner, (y - H) * .8) / (W * 1.05));
    });
    add(ink.c, [1, .6], (c) => { blob(c, cx + W * .02, cy + W * .02, rx, ry, rnd, 5); c.fill(); });
    add(ink.text, [.5, -1], (c) => {
      blob(c, cx, cy, rx, ry, rnd, 5); c.fill();
    }, 'source-over');
    add(ink.a, [-.5, -1], (c) => { c.lineWidth = W * .008; blob(c, cx, cy, rx - W * .024, ry - W * .024, rnd, 5); c.stroke(); }, 'source-over');
    add(ink.bg, [.5, -1], (c) => drawName(c, set), 'source-over');
  },
};

/* ---------- printing ---------- */
export const familyOf = (style) => (style === 'sans' ? '"Shibo Sans"' : '"Shibo"');

/** the fonts a picture needs, loaded before anything is drawn */
export const fonts = (style) => Promise.all([
  document.fonts.load(`100px ${familyOf(style)}`, S.ch(S.cp('k', 'a'))),
  document.fonts.load('100px "Bagel Fat One"', 'Ringa'),
]);

/** spec: { text, caption, format, design, ink, style, turn } -> plates at the given width */
export function plates(spec, width) {
  const format = FORMATS[spec.format], ink = INKS[spec.ink], family = familyOf(spec.style);
  const sticker = spec.format === 'sticker', phone = spec.format === 'phone';
  const W = Math.round(width), H = Math.round((width * format.h) / format.w);
  const rnd = random(`${spec.text.toLowerCase()} ${spec.design} ${spec.turn || 0}`);
  const caption = spec.caption || '';
  const box = phone ? { x: W * .15, y: H * .35, w: W * .7, h: H * .44 }
    : spec.design === 'seal' ? { x: W * .2, y: W * (caption ? .15 : .2), w: W * .6, h: W * .6 }
      : spec.design === 'pattern' ? { x: W * .17, y: W * (caption ? .16 : .21), w: W * .66, h: W * .56 }
      : sticker ? { x: W * .14, y: W * (caption ? .2 : .24), w: W * .72, h: W * .52 }
        : { x: W * .11, y: W * (caption ? .15 : .19), w: W * .78, h: W * .62 };
  const set = setName(spec.text, box, phone, family);

  const list = [];
  const add = (color, slip, draw, blend = ink.blend) => {
    const canvas = sheet(W, H), c = canvas.getContext('2d');
    c.fillStyle = color; c.strokeStyle = color;
    draw(c);
    wear(c, W, H, rnd, color === ink.bg ? 0 : 1);
    list.push({ canvas, slip, blend });
  };
  ART[spec.design]({ W, H, rnd, ink, add, sticker, set, box, text: spec.text, family });

  if (spec.design !== 'seal') {
    const off = Math.max(W * .006, set.size * .035);
    // the name's second plate, a little out of register
    add(ink.blend === 'multiply' ? '#3d6bff' : '#ff5aac', [1, .5], (c) => drawName(c, set, off, off * .8), 'source-over');
    add(ink.text, [0, 0], (c) => drawName(c, set), 'source-over');
  }
  let captionY = 0;
  if (caption) {
    captionY = phone ? H * .865 : W * (spec.design === 'seal' ? .9 : sticker ? .84 : .89);
    const onEdge = sticker && spec.design === 'seal' && ink.blend !== 'multiply';   // on the white edge of the sticker
    add(onEdge ? ink.bg : ink.text, [0, 0], (c) => {
      let size = W * .062;
      c.font = `${size}px "Bagel Fat One"`;
      size *= Math.min(1, (W * (sticker ? .62 : .8)) / c.measureText(caption).width);
      c.font = `${size}px "Bagel Fat One"`;
      c.textAlign = 'center';
      if (spec.design === 'pattern' || spec.design === 'waves') {
        const w = c.measureText(caption).width / 2 + size * .7;
        c.fillStyle = spec.design === 'pattern' ? ink.b : ink.bg; blob(c, W / 2, captionY - size * .33, w, size * .78, rnd, 5); c.fill();
        c.fillStyle = ink.text;
      }
      c.fillText(caption, W / 2, captionY);
    }, 'source-over');
  }

  if (sticker && caption && spec.design === 'discs') {
    // keep the caption and the name on one piece
    const { solid } = set, cy = box.y + box.h / 2;
    set.solid = (c) => { solid(c); c.fillRect(W * .44, cy, W * .12, captionY - cy); };
  }
  const printed = { W, H, solid: set.solid, bg: ink.bg, dark: ink.blend !== 'multiply', list, sticker: null };
  if (sticker) printed.sticker = dieCut(printed, spec.design, rnd);
  return printed;
}

function lay(ctx, { W, list }, slip) {
  for (const p of list) {
    ctx.globalCompositeOperation = p.blend;
    ctx.drawImage(p.canvas, p.slip[0] * slip * W * .09, p.slip[1] * slip * W * .09);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* A sticker has no background: the picture is cut out with a white edge around it. */
function dieCut(printed, design, rnd) {
  const { W, H, bg } = printed;
  // light lettering needs its dark paper behind it, so those discs are cut to a shape as well
  const shaped = design === 'waves' || design === 'pattern' || (design === 'discs' && printed.dark);
  const wobble = [rnd(), rnd()];
  const cut = shaped ? (c) => { let i = 0; blob(c, W / 2, H / 2, W * .44, H * .44, () => wobble[i++], design === 'pattern' ? 4.5 : 2.3); } : null;
  const flat = sheet(W, H), f = flat.getContext('2d');
  if (cut) { f.fillStyle = bg; cut(f); f.fill(); } else { lay(f, printed, 0); printed.solid?.(f); }
  f.globalCompositeOperation = 'source-in';
  f.fillStyle = '#fff'; f.fillRect(0, 0, W, H);
  const edge = sheet(W, H), e = edge.getContext('2d'), r = W * .028;
  for (const k of [1, .5]) for (let i = 0; i < 48; i++) e.drawImage(flat, Math.cos(i * Math.PI / 24) * r * k, Math.sin(i * Math.PI / 24) * r * k);
  e.drawImage(flat, 0, 0);
  flat.width = flat.height = 0;
  return { edge, cut };
}

/** lay the plates on a canvas; slip 0 is in register */
export function press(canvas, printed, slip = 0) {
  const { W, H, bg, sticker } = printed;
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, W, H);
  if (!sticker) {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    lay(ctx, printed, slip);
    return;
  }
  ctx.drawImage(sticker.edge, 0, 0);
  ctx.save();
  if (sticker.cut) { sticker.cut(ctx); ctx.clip(); ctx.fillStyle = bg; ctx.fill(); }
  lay(ctx, printed, slip);
  ctx.restore();
}

/** give the memory of the plates back at once: Safari on a phone allows little for canvases and frees them late */
export function discard(printed) {
  for (const c of [...printed.list.map((p) => p.canvas), printed.sticker?.edge]) if (c) c.width = c.height = 0;
}

/** the finished picture as a PNG, at full size */
export async function png(spec) {
  await fonts(spec.style);
  const canvas = document.createElement('canvas');
  const printed = plates(spec, FORMATS[spec.format].w);
  press(canvas, printed);
  discard(printed);
  const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error('no picture');
  return blob;
}
