<script>
  /* "How much do you already know": tick languages, and every dot (one per word) that has a
     listed source in one of them is inked in. */
  import { countWords, isAffix } from '#lib/count.js';
  import { family, kindOf, groupsOf } from './model.js';

  let { data, names, onword } = $props();

  const FIRST = 14;
  // languages someone might know: living ones, and Latin
  const choices = $derived(data.langs.filter((l) => !kindOf(l.code) || l.code === 'la'));
  let chosen = $state(['en']);
  let more = $state(false);
  let width = $state(900);
  let over = $state(null);

  // one dot per word: homonyms share one, prefixes and suffixes are left out, as in the word counts
  const dots = $derived.by(() => {
    const m = new Map();
    for (const e of data.all) {
      if (isAffix(e.word)) continue;
      const d = m.get(e.word);
      if (d) { d.codes.push(...e.codes); d.world &&= e.extra === 'world'; } else m.set(e.word, { word: e.word, meaning: e.meaning.replace(/<[^>]+>/g, ''), i: e.i, codes: [...e.codes], world: e.extra === 'world' });
    }
    return [...m.values()];
  });
  const wide = $derived(chosen.map((c) => [c, new Set([c, ...groupsOf(c)])]));
  const inks = $derived(dots.map((d) => { const hit = wide.find(([, set]) => d.codes.some((c) => set.has(c))); return hit ? family(hit[0]).ink : d.world ? 'world' : ''; }));
  const known = $derived(inks.filter((k) => k && k !== 'world').length);
  const world = $derived(dots.filter((d) => d.world));

  const step = $derived(width < 520 ? 13 : 18);
  const cols = $derived(Math.max(10, Math.floor(width / step)));
  const rows = $derived(Math.ceil(dots.length / cols));

  const list = $derived.by(() => {
    const n = chosen.map((c) => names[c]);
    return n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n.at(-1);
  });
  const toggle = (c) => (chosen = chosen.includes(c) ? chosen.filter((x) => x !== c) : [...chosen, c]);
  function at(e) {
    const box = e.currentTarget.getBoundingClientRect(), k = (cols * step) / box.width;
    const c = Math.floor(((e.clientX - box.left) * k) / step), r = Math.floor(((e.clientY - box.top) * k) / step);
    const n = r * cols + c;
    return c >= 0 && c < cols && n >= 0 && n < dots.length ? n : null;
  }
</script>

<div class="chips" role="group" aria-label="Languages you know">
  {#each more ? choices : choices.slice(0, FIRST) as l (l.code)}
    <button class="chip {family(l.code).ink}" aria-pressed={chosen.includes(l.code)} onclick={() => toggle(l.code)}>{names[l.code]}</button>
  {/each}
  {#if choices.length > FIRST}<button class="lk" onclick={() => (more = !more)}>{more ? 'Fewer languages' : 'More languages'}</button>{/if}
</div>

<p class="result" aria-live="polite">
  {#if chosen.length}
    If you know {list}, <b class="hl">{known.toLocaleString('en')} of {dots.length.toLocaleString('en')}</b> Ringa words list a word from {chosen.length === 1 ? 'that language' : 'one of those languages'}.
  {:else}
    Pick a language you know.
  {/if}
  {#if world.length > 1}Another {world.length} are international words, such as <i>{world[0].word}</i> and <i>{world.at(-1).word}</i>.{/if}
</p>

<div class="field" bind:clientWidth={width}>
  <svg viewBox="0 0 {cols * step} {rows * step}" aria-hidden="true"
    onpointermove={(e) => (over = at(e))} onpointerleave={() => (over = null)} onclick={(e) => { const n = at(e); if (n != null) onword(dots[n].i); }}>
    {#each dots as d, n (d.word)}
      <circle class={inks[n]} class:over={over === n} cx={(n % cols) * step + step / 2} cy={Math.floor(n / cols) * step + step / 2} r={step * 0.38} style="transition-delay:{(n * 7) % 260}ms" />
    {/each}
  </svg>
</div>
<p class="under" aria-hidden="true">
  {#if over != null}<b>{dots[over].word}</b> {dots[over].meaning}{:else}Each dot is a word. Pick one to follow it.{/if}
</p>

<style>
  .chips { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 0 0 18px; }
  .chip.blue[aria-pressed="true"] { background: var(--blue); border-color: var(--blue); }
  .chip.green[aria-pressed="true"] { background: var(--green); border-color: var(--green); }
  .chip.pink[aria-pressed="true"] { background: var(--pink-ink); border-color: var(--pink-ink); color: #1d1a3a; }
  .chip.yellow[aria-pressed="true"] { background: var(--yellow); border-color: var(--yellow); color: var(--on-yellow); }
  .lk { padding: 6px 4px; border: 0; background: none; color: var(--blue); font-weight: 700; font-size: 14.5px; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  .result { font-size: clamp(18px, 2vw, 22px); line-height: 1.6; max-width: 48ch; }
  svg { display: block; width: 100%; height: auto; cursor: pointer; }
  circle { fill: var(--faint); transition: fill .35s; }
  .blue { fill: var(--blue); } .pink { fill: var(--pink-ink); } .green { fill: var(--green); } .yellow { fill: var(--yellow); }
  .world { fill: var(--muted); }
  circle.over { stroke: var(--ink); stroke-width: 3; }
  .chip.blue, .chip.pink, .chip.green, .chip.yellow { fill: none; }
  .under { margin: 10px 0 0; min-height: 1.65em; color: var(--muted); font-size: 15.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .under b { color: var(--ink); }
</style>
