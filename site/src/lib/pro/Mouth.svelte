<script module>
  /* half width, how far the top and bottom of the opening go, lifted corners */
  const POSE = {
    rest: [205, 34, 92, 34], a: [170, 96, 150, 4], e: [200, 50, 84, 14], i: [218, 30, 52, 22],
    o: [104, 92, 122, 0], u: [66, 50, 66, 0], n: [180, 7, 9, 10],
  };
</script>

<script>
  /* The mouth. `zoom` (0 to 1) opens it and flies the visitor down the throat. */
  import { Spring } from 'svelte/motion';
  let { shape = 'rest', zoom = 0 } = $props();
  const id = $props.id();
  const pose = new Spring(POSE.rest, { stiffness: 0.32, damping: 0.62 });
  $effect(() => { pose.target = POSE[shape] || POSE.rest; });

  const f = (n) => n.toFixed(1);
  const open = $derived(Math.min(1, zoom * 2.4));
  const p = $derived(pose.current.map((v, i) => v + (POSE.a[i] * 1.12 - v) * open));
  const inner = $derived.by(() => {
    const [w, t, b, c] = p;
    return `M${f(-w)} ${f(-c)}C${f(-w * .55)} ${f(-t)} ${f(w * .55)} ${f(-t)} ${f(w)} ${f(-c)}C${f(w * .62)} ${f(b)} ${f(-w * .62)} ${f(b)} ${f(-w)} ${f(-c)}Z`;
  });
  const outer = $derived.by(() => {
    const [w, t, b, c] = p, W = w + 58, T = t * .75 + 62, B = b * 1.02 + 84;
    return `M${f(-W)} ${f(-c - 4)}C${f(-W * .72)} ${f(-T * .72)} ${f(-W * .42)} ${f(-T * 1.18)} ${f(-W * .16)} ${f(-T * 1.12)}C${f(-W * .08)} ${f(-T * 1.1)} ${f(-W * .05)} ${f(-T * .92)} 0 ${f(-T * .92)}`
      + `C${f(W * .05)} ${f(-T * .92)} ${f(W * .08)} ${f(-T * 1.1)} ${f(W * .16)} ${f(-T * 1.12)}C${f(W * .42)} ${f(-T * 1.18)} ${f(W * .72)} ${f(-T * .72)} ${f(W)} ${f(-c - 4)}`
      + `C${f(W * .66)} ${f(B * 1.12)} ${f(-W * .66)} ${f(B * 1.12)} ${f(-W)} ${f(-c - 4)}Z`;
  });
  const teeth = $derived(-p[1] * .75 - 8);
  const tongue = $derived(p[2] * .75 + 12);
  const scale = $derived(1 + zoom ** 3 * 34);
</script>

<svg viewBox="-300 -140 600 300" aria-hidden="true">
  <defs><clipPath id="{id}-in"><path d={inner} /></clipPath></defs>
  <g transform="translate(0 {f(-24 * open * zoom)}) scale({scale.toFixed(3)})">
    <path d={outer} fill="var(--lip)" />
    <path d={inner} fill="var(--throat)" />
    <g clip-path="url(#{id}-in)">
      <ellipse cx="0" cy={f(tongue + 14)} rx={f(p[0] * .66)} ry="52" fill="var(--tongue)" />
      <path d="M0 {f(tongue - 26)}V{f(tongue + 40)}" stroke="var(--lip)" stroke-width="5" stroke-linecap="round" opacity=".45" />
      {#each [-3, -2, -1, 0, 1, 2] as i}
        <rect x={i * 46 + 1.5} y={f(teeth - 30 - Math.abs(i + .5) * 3)} width="43" height="74" rx="13" fill={i === 1 ? '#ffc62e' : 'var(--tooth)'} />
      {/each}
    </g>
    <path d="M{f(-p[0] * .5)} {f(p[2] * .8 + 38)}q{f(p[0] * .22)} 20 {f(p[0] * .5)} 21" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".5" />
  </g>
</svg>

<style>
  svg { display: block; width: 100%; overflow: visible; }
</style>
