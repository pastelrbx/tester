<script>
  /* One block of the sentence playground: the word, and the pieces snapped on to it.
     Pressing the word chooses the block, pressing a piece takes it off. */
  import { backOut } from 'svelte/easing';
  import { convert } from '#lib/shibo.js';
  import { pieces } from '#lib/playground.js';

  let { block, gloss, tag, how = '', chosen = false, lit = false, ghost = false, onpress, onstrip } = $props();
  const parts = $derived(pieces(block).map(([t, what]) => ({ t: t.trim(), what })));
  const label = { in: 'in, at', pl: 'plural', neg: 'not', zo: 'past', zi: 'future', su: 'subject', obu: 'object', tema: 'topic', anka: 'too', na: 'to', bi: 'with' };
  const mean = (p) => p.what === 'adj' ? gloss(p.t) : label[p.what === 't' || p.what === 'pt' ? p.t : p.what];

  // a piece lands like a rubber stamp
  function stamp(node, { on }) {
    return { duration: on ? 380 : 0, css: (t) => `transform: scale(${1.7 - .7 * backOut(t)}) rotate(${(1 - t) * -10}deg); opacity: ${Math.min(1, t * 2.4)}` };
  }
</script>

<span class="parts" class:chosen class:lit>
  {#each parts as p (p.what === 'w' ? 'w' : p.what + p.t)}
    {#if p.what === 'w'}
      <button type="button" class="part word" data-main tabindex={ghost ? -1 : 0} aria-pressed={chosen} onclick={onpress}
        aria-label="{p.t}, {gloss(p.t)}{tag ? ', ' + tag : ''}">
        <span class="sh" aria-hidden="true">{convert(p.t)}</span><b>{p.t}</b><small>{gloss(p.t)}</small>
      </button>
    {:else}
      <button type="button" class="part {p.what}" class:pre={['in', 'pl', 'neg', 't'].includes(p.what)} tabindex={ghost ? -1 : 0} in:stamp={{ on: !ghost }}
        onclick={() => onstrip?.(p.what)} title="Take it off" aria-label="Take off {p.t}, {mean(p)}">
        <span class="sh" aria-hidden="true">{convert(p.t.replace('-', ''))}</span><b>{p.t}</b><small>{mean(p)}</small>
      </button>
    {/if}
  {/each}
  {#if block.k === 'noun' && !block.pt && !block.in}<span class="socket" aria-hidden="true"></span>{/if}
</span>
{#if tag !== undefined}<span class="tag" aria-hidden="true">{tag}{#if how}<i>{how}</i>{/if}</span>{/if}

<style>
  .parts { position: relative; display: flex; flex-wrap: wrap; width: fit-content; max-width: 100%; align-items: stretch; border-radius: 12px; transition: transform .25s var(--ease-spring); }
  .part { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; min-width: 46px; margin: 0; padding: 8px 11px 7px; border: 0; background: var(--c, var(--faint)); color: var(--on, var(--ink)); cursor: inherit; line-height: 1.2; white-space: nowrap; -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; touch-action: none; }
  .part:nth-child(1 of .part) { border-radius: 12px 0 0 12px; }
  .part:nth-last-child(1 of .part) { border-radius: 0 12px 12px 0; }
  .part:nth-child(1 of .part):nth-last-child(1 of .part) { border-radius: 12px; }
  .part .sh { font-size: clamp(30px, 3.6vw, 44px); line-height: 1.15; }
  .part b { font: 700 clamp(16px, 1.5vw, 20px)/1.2 var(--text); }
  .part small { font: 500 12px/1.35 var(--mono); opacity: .82; }
  .word { padding-inline: 14px; }
  .adj { --c: color-mix(in srgb, var(--role, var(--faint)) 62%, var(--sheet)); --on: var(--ink); }
  .pre { --c: var(--yellow); --on: var(--on-yellow); }
  .neg { --c: var(--ink); --on: var(--paper); }
  .pt { --c: var(--pink-ink); --on: #1d1a3a; }
  .word { --c: var(--role, var(--faint)); --on: var(--onrole, var(--ink)); }
  /* the knob that holds a piece to its neighbour: prefixes reach right, everything after the word reaches left */
  .pre::after, .adj::before, .pt::before { content: ""; position: absolute; z-index: 1; bottom: 14px; width: 15px; height: 15px; border-radius: 50%; background: var(--c); }
  .pre::after { right: -8px; }
  .adj::before, .pt::before { left: -8px; }
  .part > * { position: relative; z-index: 2; }
  .part:hover:not(.word) b { text-decoration: line-through; text-decoration-thickness: 2px; }
  .part:focus-visible { z-index: 4; outline-offset: 2px; border-radius: 12px; }
  /* an empty place for a particle */
  .socket { position: absolute; right: -9px; bottom: 12px; width: 19px; height: 19px; border-radius: 50%; border: 2px dashed var(--muted); background: var(--sheet); }

  .chosen { transform: translateY(-5px) rotate(-1deg); box-shadow: 0 0 0 3px var(--sheet), 0 0 0 6px var(--ink); }
  .lit { transform: translateY(-9px); }
  .tag { display: flex; flex-wrap: wrap; gap: 0 6px; margin-top: 9px; padding-left: 3px; font: 700 13px/1.3 var(--text); color: var(--tagc, var(--muted)); min-height: 17px; white-space: nowrap; }
  .tag i { font: 500 12px/1.4 var(--mono); color: var(--muted); }
  @media (max-width: 480px) {
    .part { padding-inline: 7px; min-width: 44px; }
    .word { padding-inline: 10px; }
    .part .sh { font-size: 27px; letter-spacing: -.02em; }
  }
</style>
