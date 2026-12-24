<script>
  /* One word followed from its sources to its Ringa form: every source it lists, closest spelling
     first, with the letters lined up (see align.js). */
  import { closest } from './align.js';
  import { codesOf, family } from './model.js';
  import { EXTRA } from './places.js';
  import { esc } from '#lib/site.js';

  let { entry, names, onlang } = $props();

  const FEW = 4;
  let all = $state(false);
  $effect(() => { entry; all = false; });

  const md = (s) => esc(s).replace(/\\\*/g, '&#42;').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/`/g, '');
  const sources = $derived.by(() => {
    const rows = new Map();                       // languages that list the same thing share a row
    for (const code of codesOf(entry.etymology)) {
      const value = entry.etymology[code];
      if (!rows.has(value)) rows.set(value, { value, codes: [], trail: closest(value, entry.word) });
      rows.get(value).codes.push(code);
    }
    return [...rows.values()].sort((a, b) => (b.trail?.close ?? 0) - (a.trail?.close ?? 0));
  });
  const say = { same: 'kept', changed: 'changed', added: 'added', dropped: 'dropped' };
  const read = (t) => t.steps.map((s) => s.kind === 'added' ? `${s.to} added` : s.kind === 'dropped' ? `${s.from} dropped` : s.kind === 'changed' ? `${s.from} becomes ${s.to}` : s.to).join(', ');
</script>

{#if sources.length}
  <ul class="key" aria-label="What the colours mean">
    <li><span class="tile same">k</span> kept</li>
    <li><span class="tile changed">r</span> changed</li>
    <li><span class="tile added">u</span> added</li>
    <li><span class="tile dropped">t</span> dropped</li>
  </ul>
  <ol class="sources">
    {#each all ? sources : sources.slice(0, FEW) as s, k (entry.i + s.value)}
      <li style="--k:{k}">
        <div class="from">
          <span class="langs">{#each s.codes as c, j}{j ? ', ' : ''}<button class="lk {family(c).ink}" onclick={() => onlang(c)}>{names[c]}</button>{/each}</span>
          <span class="value">{@html md(s.value)}</span>
        </div>
        {#if s.trail && s.trail.close >= 0.3}
          <div class="trail" role="img" aria-label="{s.trail.form} to {entry.word}: {read(s.trail)}">
            {#each s.trail.steps as t, n}
              <span class="step {t.kind}" style="--n:{n}" title={say[t.kind]}>
                <span class="up">{t.from}</span><span class="tile {t.kind}">{t.to}</span>
              </span>
            {/each}
          </div>
        {:else}
          <p class="apart">These two are spelled too differently to line up.</p>
        {/if}
      </li>
    {/each}
  </ol>
  {#if sources.length > FEW}
    <button class="chip" onclick={() => (all = !all)}>{all ? 'Show fewer' : `Show ${sources.length - FEW} more`}</button>
  {/if}
{:else}
  <p class="apart big">{EXTRA[entry.extra].note}</p>
{/if}
{#if entry.etymology.comment}
  <p class="note"><b>Dictionary note:</b> {@html md(entry.etymology.comment)}</p>
{/if}

<style>
  .key { display: flex; flex-wrap: wrap; gap: 6px 14px; list-style: none; margin: 0 0 14px; padding: 0; font-size: 13.5px; color: var(--muted); }
  .key li { display: inline-flex; align-items: center; gap: 6px; }
  .key .tile { width: 22px; height: 24px; font-size: 13px; }
  .sources { list-style: none; margin: 0 0 14px; padding: 0; }
  .sources li { padding: 12px 0; border-top: 2px dashed var(--line); }
  .from { display: flex; flex-wrap: wrap; gap: 0 10px; align-items: baseline; margin-bottom: 6px; }
  .value { color: var(--muted); font-size: 15px; overflow-wrap: anywhere; }
  .lk { padding: 0; border: 0; background: none; font-weight: 700; cursor: pointer; text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 3px; text-decoration-color: var(--c, var(--yellow)); }
  .lk.blue { --c: var(--blue); } .lk.pink { --c: var(--pink-ink); } .lk.green { --c: var(--green); }
  .trail { display: flex; flex-wrap: wrap; gap: 6px 3px; }
  .step { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; }
  .up { min-height: 1.4em; font: 500 14px/1.4 var(--mono); color: var(--muted); }
  .tile { display: inline-grid; place-items: center; min-width: 25px; height: 29px; padding: 0 3px; border-radius: 6px; font: 700 16px/1 var(--text); background: var(--faint); color: var(--ink); }
  .tile.changed { background: var(--yellow); color: var(--on-yellow); }
  .tile.added { background: var(--pink-ink); color: #1d1a3a; }
  .tile.dropped { background: none; box-shadow: inset 0 0 0 2px var(--line); }
  .step.dropped .up, .key .tile.dropped { text-decoration: line-through; }
  .apart { margin: 0; color: var(--muted); font-size: 14.5px; }
  .apart.big { font-size: 16px; margin-bottom: 12px; }
  .note { margin: 14px 0 0; font-size: 14.5px; color: var(--muted); }
  .note b { color: var(--ink); }
  @media (prefers-reduced-motion: no-preference) {
    .sources .tile { animation: press .42s calc(var(--k) * 90ms + var(--n) * 32ms) var(--ease-spring) both; }
  }
  @keyframes press { from { opacity: 0; transform: translateY(-14px) scale(1.25); } }
</style>
