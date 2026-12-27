<script>
  /* The map: one circle per source language, sized by how many words list it.
     - a language is picked: every other circle fills up by the share of its words the two have in common
     - a word is picked: its languages stay lit and send a thread down (behind the others) to the word under the map
     The circles are one tab stop; the arrow keys move between them, biggest first. */
  import { LAND } from './land.js';
  import { layout } from './layout.js';
  import { family, isGroup } from './model.js';

  let { langs, names, picked = null, shared = null, lit = null, onpick, onhover } = $props();

  let width = $state(640);
  let svg;
  const map = $derived(layout(langs, width));
  let focusCode = $state(null);
  const stop = $derived(picked ?? focusCode ?? langs[0]?.code);

  // how much of a circle's area is solid ink: 0..1
  function solid(l) {
    if (lit) return lit.includes(l.code) ? 1 : 0;
    if (picked) return l.code === picked ? 1 : (shared.get(l.code) ?? 0) / l.words;
    return 1;
  }
  const label = (l) => `${names[l.code]}, ${l.words} ${l.words === 1 ? 'word' : 'words'}` + (picked && l.code !== picked ? `, ${shared.get(l.code) ?? 0} shared with ${names[picked]}` : '');

  function onkeydown(e, i) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onpick(langs[i].code); return; }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = langs[(i + step + langs.length) % langs.length].code;
    focusCode = next;
    svg.querySelector(`[data-code="${next}"]`)?.focus();
  }

  const thread = (n) => {
    const x = map.W / 2, y = map.H;
    return `M${n.x} ${n.y}C${n.x} ${(n.y + 2 * y) / 3} ${x} ${(n.y + y) / 2} ${x} ${y}`;
  };
</script>

<div class="map" bind:clientWidth={width}>
  <svg bind:this={svg} viewBox="0 0 {map.W} {map.H}" role="group" aria-label="Map of source languages. Bigger circles are listed for more words.">
    <defs><clipPath id="origin-sea"><rect x="0" y={map.top} width={map.W} height={map.H - map.top} /></clipPath></defs>
    <g clip-path="url(#origin-sea)" aria-hidden="true"><path class="land" d={LAND} transform={map.land} /></g>
    {#if map.top}
      <text class="far" x="14" y="26" aria-hidden="true">Further away</text>
      <line class="edge" x1="0" x2={map.W} y1={map.top} y2={map.top} />
    {/if}
    {#if lit}
      <g class="threads" aria-hidden="true">
        {#each lit as code, k (lit.join() + code)}
          <path d={thread(map.nodes[code])} pathLength="1" style="animation-delay:{k * 45}ms" />
        {/each}
      </g>
    {/if}
    {#each langs as l, i (l.code)}
      {@const n = map.nodes[l.code]}
      {@const part = solid(l)}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <g class="lang {family(l.code).ink}" class:small={n.small} class:group={isGroup(l.code)} class:on={picked === l.code} class:off={part < 0.4} class:none={part === 0}
        style="transform: translate({n.x}px, {n.y}px)" data-code={l.code}
        role="button" tabindex={stop === l.code ? 0 : -1} aria-label={label(l)} aria-pressed={picked === l.code}
        onclick={() => onpick(l.code)} onkeydown={(e) => onkeydown(e, i)} onfocus={(e) => { focusCode = l.code; if (e.currentTarget.matches(':focus-visible')) onhover(l.code); }} onblur={() => onhover(null)}
        onpointerenter={(e) => e.pointerType === 'mouse' && onhover(l.code)} onpointerleave={() => onhover(null)}>
        <circle class="base" r={n.r} />
        <circle class="fill" r={n.r} style="transform: translateY({(n.r * (1 - Math.sqrt(part))).toFixed(1)}px) scale({Math.sqrt(part).toFixed(3)})" />
        <circle class="ring" r={n.r + 3} />
        {#if n.r >= 34}
          <text class="name" y="-1" style="font-size:{Math.min(22, n.r * 0.36)}px">{names[l.code]}</text>
          <text class="num" y={Math.min(17, n.r * 0.36)}>{picked && picked !== l.code ? shared.get(l.code) ?? 0 : l.words}</text>
        {:else}
          <text class="code" y="0.36em" style="font-size:{n.small ? (l.code.length > 2 ? 9.5 : 11.5) : Math.min(18, n.r * 0.75)}px">{l.code}</text>
        {/if}
      </g>
    {/each}
  </svg>
</div>

<style>
  .map { width: 100%; background: var(--sheet); border-radius: 6px 22px 0 0; overflow: hidden; }
  svg { display: block; width: 100%; height: auto; user-select: none; -webkit-user-select: none; }
  .land { fill: var(--faint); }
  .edge { stroke: var(--line); stroke-width: 2; stroke-dasharray: 5 6; }
  .far { font: 700 13px var(--text); fill: var(--muted); }

  .lang { --c: var(--yellow); --on: var(--on-yellow); cursor: pointer; transition: transform .7s var(--ease-out); outline: none; }
  .blue { --c: var(--blue); --on: var(--paper); }
  .green { --c: var(--green); --on: var(--paper); }
  .pink { --c: var(--pink-ink); --on: #1d1a3a; }
  .lang { --tint: color-mix(in srgb, var(--c) 26%, var(--sheet)); }
  .base { fill: var(--tint); }
  .fill { fill: var(--c); transition: transform .6s var(--ease-out); }
  .ring { fill: none; stroke: var(--ink); stroke-width: 3; opacity: 0; transition: opacity .15s; }
  .lang.on .ring, .lang:focus-visible .ring { opacity: 1; }
  .lang:hover .base { fill: color-mix(in srgb, var(--c) 45%, var(--sheet)); }
  text { text-anchor: middle; pointer-events: none; fill: var(--on); transition: fill .3s; }
  /* a halo in the ink around it, so names stay readable where a circle is only partly filled */
  .lang text { paint-order: stroke; stroke: var(--c); stroke-width: 4px; stroke-linejoin: round; }
  .lang.off text { stroke: var(--tint); }
  .lang.small text { stroke: none; }
  .far { text-anchor: start; }
  .name { font-family: var(--display); }
  .num { font: 700 13px var(--text); }
  .code { font-family: var(--mono); font-weight: 500; }
  /* too few words to draw to scale: an outline, all the same size */
  .small .base { stroke: var(--c); stroke-width: 2; fill: var(--sheet); }
  .small .fill { display: none; }
  .small text, .off text { fill: var(--ink); }
  .group .base { stroke-dasharray: 3 3; }
  .small.none .base { stroke: var(--line); }
  .none text { fill: var(--muted); }

  .threads { pointer-events: none; }
  .threads path { fill: none; stroke: var(--ink); stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 1; animation: spin-out .7s var(--ease-out) both; }
  @keyframes spin-out { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
</style>
