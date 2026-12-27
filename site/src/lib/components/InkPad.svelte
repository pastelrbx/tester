<script>
  /* A square to write one Shibo sign in, with a finger, a pen or a mouse. It can also show the
     sign underneath (guide), lay the model's lines over a finished attempt (overlay), and write
     the sign itself, stroke by stroke (play). Strokes are [[x, y, width], ...] in a 100 x 100 box. */
  import { onMount } from 'svelte';
  import { calm } from '#lib/site.js';
  import { resample } from '#lib/shibo-ink.js';

  let { strokes = $bindable([]), guide = null, overlay = null, label, onstart, onend, children } = $props();

  let canvas, playing = $state(null), live = null, id = null, frame = 0, run = 0;
  const IN = 14, FIT = .74;                              // where the sign's own box sits in the square
  const at = ([x, y]) => [IN + x * FIT, IN - 1 + y * FIT];

  /* the brush of tools/shibo.py: a light entry, full pressure, a thin exit */
  function brush(ctx, s, upto = 1) {
    let L = 0;
    for (let i = 1; i < s.points.length; i++) L += Math.hypot(s.points[i][0] - s.points[i - 1][0], s.points[i][1] - s.points[i - 1][1]);
    const n = Math.max(s.points.length < 2 ? 1 : 3, Math.ceil(L / .7)), pts = resample(s.points, n);
    for (let k = 0; k < n && k <= upto * (n - 1); k++) {
      const t = n < 2 ? .5 : k / (n - 1);
      const a = s.entry ? Math.min(1, t / s.entry) ** .5 : 1, b = s.exit ? Math.min(1, (1 - t) / s.exit) ** .75 : 1;
      const [x, y] = at(pts[k]);
      ctx.beginPath(); ctx.arc(x, y, s.width / 2 * FIT * (.3 + .7 * a * b), 0, 7); ctx.fill();
    }
  }
  function line(ctx, s) {
    if (s.length === 1) { ctx.beginPath(); ctx.arc(s[0][0], s[0][1], s[0][2] / 2, 0, 7); ctx.fill(); return; }
    for (let i = 1; i < s.length; i++) {
      ctx.lineWidth = (s[i - 1][2] + s[i][2]) / 2;
      ctx.beginPath(); ctx.moveTo(s[i - 1][0], s[i - 1][1]); ctx.lineTo(s[i][0], s[i][1]); ctx.stroke();
    }
  }
  function badge(ctx, s, n, css) {
    const [x, y] = at(s.points[0]);
    ctx.fillStyle = css.caretColor; ctx.beginPath(); ctx.arc(x, y, 3.1, 0, 7); ctx.fill();
    ctx.fillStyle = css.textDecorationColor; ctx.font = '700 4.4px "M PLUS 1 Code", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(n, x, y + .3);
  }

  function paint() {
    if (!canvas) return;
    const px = Math.round(canvas.clientWidth * Math.min(3, devicePixelRatio || 1));
    if (!px) return;
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d'), css = getComputedStyle(canvas);   // the inks come from the CSS below, so themes just work
    ctx.setTransform(px / 100, 0, 0, px / 100, 0, 0);
    ctx.clearRect(0, 0, 100, 100);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (playing) {
      ctx.fillStyle = css.outlineColor;
      playing.sign.strokes.forEach((s) => brush(ctx, s));
      ctx.fillStyle = css.color;
      playing.sign.strokes.forEach((s, i) => { if (i <= playing.i) brush(ctx, s, i < playing.i ? 1 : playing.t); });
      playing.sign.strokes.forEach((s, i) => { if (i <= playing.i) badge(ctx, s, i + 1, css); });
      return;
    }
    if (guide) { ctx.fillStyle = css.outlineColor; guide.strokes.forEach((s) => brush(ctx, s)); }
    ctx.strokeStyle = ctx.fillStyle = css.color;
    for (const s of strokes) line(ctx, s);
    if (live) line(ctx, live);
    if (overlay) {
      ctx.strokeStyle = ctx.fillStyle = css.caretColor; ctx.lineWidth = 1.1; ctx.setLineDash([.1, 2.4]);
      for (const s of overlay) { ctx.beginPath(); s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (s.length < 2) ctx.lineTo(s[0][0] + .1, s[0][1]); ctx.stroke(); }
      ctx.setLineDash([]);
    }
  }
  const repaint = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(paint); };
  $effect(() => { strokes; guide; overlay; playing; repaint(); });

  /** write the sign, stroke by stroke; with reduced motion each stroke appears whole */
  export async function play(sign) {
    const mine = ++run, still = calm();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < sign.strokes.length; i++) {
      const p = sign.strokes[i].points;
      let L = 0;
      for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
      const ms = still ? 1 : 180 + L * 9, t0 = performance.now();
      for (let t = 0; t < 1;) {
        t = Math.min(1, (performance.now() - t0) / ms);
        playing = { sign, i, t: t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2 };
        await new Promise((r) => requestAnimationFrame(r));
        if (mine !== run) return;
      }
      await wait(still ? 600 : 200);
      if (mine !== run) return;
    }
    await wait(1100);
    if (mine === run) playing = null;
  }
  export function stop() { run++; playing = null; }

  function point(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
    let w;
    if (e.pointerType === 'pen' && e.pressure) w = 2 + 6 * e.pressure;
    else {                                              // no pressure: a slow line is a heavy one
      const last = live?.[live.length - 1], speed = last ? Math.hypot(x - last[0], y - last[1]) / Math.max(1, e.timeStamp - last[3]) : .05;
      const want = 5.8 - Math.min(2.6, speed * 11);
      w = last ? last[2] * .8 + want * .2 : 4.4;
    }
    return [x, y, w, e.timeStamp];
  }
  function down(e) {
    if (id !== null || (e.pointerType === 'mouse' && e.button)) return;
    e.preventDefault();
    stop();
    onstart?.();
    id = e.pointerId; canvas.setPointerCapture(id);
    live = [point(e)];
    repaint();
  }
  function moved(e) {
    if (e.pointerId !== id) return;
    const seen = e.getCoalescedEvents?.() || [];
    for (const c of seen.length ? seen : [e]) {
      const p = point(c), q = live[live.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .35) live.push(p);
    }
    repaint();
  }
  function up(e) {
    if (e.pointerId !== id) return;
    const n = live.length, tail = Math.min(8, n - 1);
    const done = live.map(([x, y, w], i) => [x, y, n > 3 && i > n - 1 - tail ? w * (.35 + .65 * (n - 1 - i) / tail) : w]);
    live = null; id = null;
    strokes = [...strokes, done];
    onend?.(strokes);
  }

  onMount(() => {
    const size = new ResizeObserver(repaint), theme = new MutationObserver(repaint), dark = matchMedia('(prefers-color-scheme: dark)');
    size.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    dark.addEventListener('change', repaint);
    document.fonts?.ready.then(repaint);
    return () => { run++; cancelAnimationFrame(frame); size.disconnect(); theme.disconnect(); dark.removeEventListener('change', repaint); };
  });
</script>

<div class="pad">
  <!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role -->
  <canvas bind:this={canvas} role="img" aria-label={label} onpointerdown={down} onpointermove={moved} onpointerup={up} onpointercancel={up}></canvas>
  {@render children?.()}
</div>

<style>
  .pad { position: relative; aspect-ratio: 1; border-radius: 26px 8px 26px 8px; background: var(--sheet); box-shadow: inset 0 0 0 3px var(--ink); overflow: hidden; }
  /* the cross of a handwriting exercise book */
  .pad::before { content: ""; position: absolute; inset: 7%; pointer-events: none; background:
    repeating-linear-gradient(90deg, var(--line) 0 8px, transparent 8px 16px) 0 50% / 100% 2px no-repeat,
    repeating-linear-gradient(0deg, var(--line) 0 8px, transparent 8px 16px) 50% 0 / 2px 100% no-repeat; }
  /* color: the visitor's ink. outline: the guide. caret: the model's lines and number dots.
     text-decoration: the numbers. */
  canvas { position: relative; display: block; width: 100%; height: 100%; touch-action: none; cursor: crosshair; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
    color: var(--blue); outline-color: var(--guide, var(--faint)); caret-color: var(--pink); text-decoration-color: var(--sheet); }
</style>
