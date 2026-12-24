<script>
  /* A run of exercises, one at a time: pick an answer, build a sentence from tiles, or type it.
     A missed exercise comes back at the end of the run until it is right.
     ondone({ total, first }) is called after the last one; `first` = right at the first try. */
  import { tick } from 'svelte';
  import { flip } from 'svelte/animate';
  import { crossfade, fly, slide } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { mark, diagnose, join, hintWords } from '#lib/practice.js';
  import { noteSentence } from '#lib/progress.svelte.js';
  import { convert } from '#lib/shibo.js';
  import { calm } from '#lib/site.js';
  import Gloss from '#lib/components/Gloss.svelte';

  let { items, ondone } = $props();

  // a fixed shuffle per exercise, so the prerendered page and the browser agree
  function shuffle(list, seed) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) + i | 0;
      const j = Math.abs(h) % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // the page gives a new {#key} per run, so the starting items never change under us
  // svelte-ignore state_referenced_locally
  const all = items;
  let queue = $state(all.map((_, i) => i));
  let at = $state(0);
  let result = $state(all.map(() => ''));        // '', 'ok' (first try) or 'later'
  let tries = $state(0);
  let verdict = $state(null);                    // null while answering, else 'exact' | 'order' | 'casual' | 'shown'
  let note = $state('');
  let hint = $state(false);
  let text = $state('');
  let picked = $state(-1);
  let line = $state([]);                         // tiles on the line
  let run = $state(), field = $state(), input = $state(), nextBtn = $state(), prompt = $state();

  const x = $derived(all[queue[at]]);
  const options = $derived(x.do === 'pick' ? shuffle(x.options.map((html, i) => ({ html, i })), x.q) : []);
  const bankAll = $derived(x.do === 'build' ? shuffle([...x.tiles, ...x.decoys].map((t, id) => ({ id, t })), x.ri) : []);
  const words = $derived(x.do === 'pick' ? [] : hintWords(x));

  const [send, receive] = crossfade({ duration: () => (calm() ? 0 : 300), easing: cubicOut });
  const kind = (t) => (t.startsWith('-') ? 'suf' : t.endsWith('-') ? 'pre' : ['su', 'obu', 'tema', 'de', 'na', 'bi', 'kue', 'anka', 'po', 'ya'].includes(t) ? 'tag' : '');
  const label = (t) => (t === 'in-' ? 'in-' : t.replace(/-$/, '').replace(/^-/, ''));

  function put(tile) { if (verdict) return; note = ''; line = [...line, tile]; }
  function back(tile) { if (verdict) return; note = ''; line = line.filter((t) => t.id !== tile.id); }

  async function settle(v) {
    verdict = v;
    const i = queue[at];
    const right = v !== 'shown' && !tries;
    if (!result[i]) result[i] = right ? 'ok' : 'later';
    if (x.ri) noteSentence(x.ri, right);
    if (v === 'shown' || (x.do === 'pick' && tries)) queue = [...queue, i];
    await tick();
    nextBtn?.focus({ preventScroll: true });
  }
  function shake() {
    if (!calm()) field?.animate([0, -9, 7, -5, 3, 0].map((d) => ({ transform: `translateX(${d}px)` })), { duration: 400 });
  }
  function miss(message) { tries++; note = message; shake(); }
  function onkeydown(e) {
    if (e.key === 'Backspace' && x.do === 'build' && !verdict && line.length && run?.contains(document.activeElement)) { e.preventDefault(); back(line.at(-1)); }
  }

  function check(e) {
    e?.preventDefault();
    if (verdict) return;
    const given = x.do === 'build' ? join(line.map((t) => t.t)) : text;
    const v = given.trim() && mark(x, given);
    if (v) { note = ''; settle(v); } else if (!given.trim()) note = 'Put some words on the line first.';
    else miss(diagnose(x, given));
  }
  function choose(i) {
    if (verdict) return;
    picked = i;
    if (i !== x.answer) tries++;
    settle(i === x.answer ? 'exact' : 'shown');
  }
  async function next() {
    if (at + 1 >= queue.length) { ondone?.({ total: all.length, first: result.filter((r) => r === 'ok').length }); return; }
    at++;
    verdict = null; note = ''; tries = 0; hint = false; text = ''; picked = -1; line = [];
    await tick();
    if (x.do === 'type') input?.focus({ preventScroll: true }); else prompt?.focus({ preventScroll: true });
  }
  const praise = $derived(verdict === 'exact' ? 'Right!' : verdict === 'order' ? 'Right! The usual order is:' : verdict === 'casual' ? 'Right among friends! With all the tags:' : 'The answer:');
</script>

<svelte:window {onkeydown} />

<div class="run" bind:this={run}>
  <div class="top">
    <ol class="pips" aria-label="{result.filter(Boolean).length} of {all.length} answered">
      {#each result as r, i}<li class={r} class:now={queue[at] === i}></li>{/each}
    </ol>
    {#if at >= all.length}<span class="again">Once more</span>{/if}
  </div>

  {#key at}
    <div class="card" in:fly={{ x: calm() ? 0 : 40, duration: 320 }}>
      {#if x.do === 'pick'}
        <p class="q" bind:this={prompt} tabindex="-1">{@html x.q}</p>
        <div class="opts">
          {#each options as o (o.i)}
            <button class="opt" class:right={verdict && o.i === x.answer} class:wrong={verdict && picked === o.i && o.i !== x.answer} disabled={!!verdict} onclick={() => choose(o.i)}>{@html o.html}</button>
          {/each}
        </div>
      {:else}
        <p class="task">{x.do === 'build' ? 'Build it in Ringa' : 'Write it in Ringa'}</p>
        <p class="q" bind:this={prompt} tabindex="-1">{x.en}</p>
          <div bind:this={field}>
            {#if x.do === 'build'}
              <div class="line" class:good={verdict && verdict !== 'shown'} role="group" aria-label="Your sentence">
                {#if !verdict}
                  {#each line as t (t.id)}
                    <button class="tile {kind(t.t)}" onclick={() => back(t)} aria-label="Take back {t.t}" in:receive={{ key: t.id }} out:send={{ key: t.id }} animate:flip={{ duration: 250 }}>{label(t.t)}</button>
                  {/each}
                {:else}<b class="said" lang="art">{verdict === 'shown' ? x.ri : join(line.map((t) => t.t)).replace(/^./, (c) => c.toUpperCase())}</b>{/if}
              </div>
            {:else}
              <form onsubmit={check}>
                <input class="line" class:good={verdict && verdict !== 'shown'} bind:this={input} bind:value={text} readonly={!!verdict} aria-label="Your answer in Ringa" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" />
              </form>
            {/if}
          </div>
        {#if x.do === 'build' && !verdict}
          <div class="bank" role="group" aria-label="Tiles">
            {#each bankAll as t (t.id)}
              <span class="slot">
                <span class="tile ghost {kind(t.t)}" aria-hidden="true">{label(t.t)}</span>
                {#if !line.some((l) => l.id === t.id)}
                  <button class="tile {kind(t.t)}" onclick={() => put(t)} aria-label={t.t} in:receive={{ key: t.id }} out:send={{ key: t.id }}>{label(t.t)}</button>
                {/if}
              </span>
            {/each}
          </div>
        {/if}
      {/if}

      <div class="say" aria-live="polite">
        {#if note && !verdict}<p class="note" in:slide={{ duration: 200 }}>{@html note}</p>{/if}
        {#if hint && !verdict && words.length}
          <p class="hint" in:slide={{ duration: 200 }}>{#each words as [r, en], i}{#if i}<span class="dot">·</span>{/if}<span class="hw"><b lang="art">{r}</b> {en}</span>{/each}</p>
        {/if}
        {#if verdict}
          <div class="answer" class:shown={verdict === 'shown'} in:slide={{ duration: 260 }}>
            {#if x.do === 'pick'}
              <p><b class="v">{verdict === 'exact' ? 'Right!' : 'Not that one.'}</b> {@html x.why}</p>
            {:else}
              <p class="v">{praise}</p>
              {#if verdict !== 'exact'}<p class="ri" lang="art">{x.ri}</p>{/if}
              <p class="sh brush" aria-hidden="true">{convert(x.ri)}</p>
              <Gloss g={x.g} />
            {/if}
          </div>
        {/if}
      </div>

      <div class="ctl">
        {#if verdict}
          <button class="btn" bind:this={nextBtn} onclick={next}>{at + 1 >= queue.length ? 'Finish' : 'Next'}</button>
        {:else if x.do !== 'pick'}
          <button class="btn" onclick={check}>Check</button>
          <span class="help">
            {#if words.length && !hint}<button class="chip" onclick={() => (hint = true)}>Hint</button>{/if}
            {#if x.do === 'build' && line.length}<button class="chip" onclick={() => { line = []; note = ''; }}>Clear</button>{/if}
            <button class="chip" onclick={() => { note = ''; settle('shown'); }}>Show answer</button>
          </span>
        {/if}
      </div>
    </div>
  {/key}
</div>

<style>
  .run { position: relative; padding: clamp(16px, 2.6vw, 30px); background: var(--sheet); border-radius: 18px 6px 20px 8px; }
  .run::before { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; background: var(--blue); transform: translate(8px, 9px) rotate(.4deg); opacity: .75; }
  .top { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; min-height: 22px; }
  .pips { flex: 1; display: flex; gap: 5px; list-style: none; margin: 0; padding: 0; }
  .pips li { flex: 1; max-width: 54px; height: 8px; border-radius: 99px; background: var(--faint); transition: background-color .3s, transform .4s var(--ease-spring); }
  .pips .now { background: var(--line); transform: scaleY(1.6); }
  .pips .ok { background: var(--green); }
  .pips .later { background: var(--yellow); }
  .again { font: 500 13px var(--mono); color: var(--muted); }

  .task { margin: 0 0 4px; color: var(--muted); font-size: 15px; }
  .q { margin: 0 0 16px; font: 400 clamp(22px, 2.6vw, 30px)/1.25 var(--display); outline: none; text-wrap: balance; }
  .q :global(b) { font-weight: 400; color: var(--blue); }
  .q :global(i) { font-style: normal; text-decoration: underline; text-decoration-color: var(--pink-ink); text-decoration-thickness: 3px; text-underline-offset: 4px; }

  .opts { display: grid; gap: 10px; justify-items: start; }
  .opt { max-width: 100%; padding: 10px 18px; text-align: left; border: 2px solid var(--line); border-radius: 14px 14px 14px 4px; background: var(--paper); font-weight: 700; cursor: pointer; transition: transform .2s var(--ease-spring), border-color .2s, opacity .3s; }
  .opt:not(:disabled):hover { transform: translateX(6px); border-color: var(--ink); }
  .opt:disabled { cursor: default; }
  .opt:disabled:not(.right, .wrong) { opacity: .5; }
  .opt.right { border-color: var(--yellow); color: var(--on-yellow); background: linear-gradient(var(--yellow), var(--yellow)) no-repeat left / 100% 100% var(--paper); animation: marker .5s var(--ease-out) both; }
  .opt.right :global(b) { color: inherit; }
  .opt.wrong { text-decoration: line-through; text-decoration-color: var(--pink); text-decoration-thickness: 3px; }
  @keyframes marker { from { background-size: 0% 100%, auto; } }

  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; width: 100%; min-height: 62px; padding: 8px 2px; border: 0; border-bottom: 3px solid var(--ink); border-radius: 0; background: transparent; transition: border-color .3s; }
  input.line { font: 700 clamp(20px, 2.4vw, 26px) var(--text); outline-offset: 4px; }
  .line.good { border-color: var(--green); }
  .said { font-size: clamp(20px, 2.4vw, 26px); line-height: 1.3; }
  .bank { display: flex; flex-wrap: wrap; gap: 10px 8px; margin-top: 18px; min-height: 48px; }
  .slot { display: grid; }
  .slot > * { grid-area: 1 / 1; }
  .tile { min-height: 44px; min-width: 44px; padding: 7px 15px; border: 0; border-radius: 10px; background: var(--paper); box-shadow: inset 0 0 0 2px var(--ink); color: var(--ink); font: 700 18px/1.3 var(--text); cursor: pointer; }
  button.tile:hover { background: var(--yellow-tint); }
  .tile.tag { background: var(--pink-ink); box-shadow: none; color: #1d1a3a; border-radius: 99px 99px 99px 4px; }
  button.tile.tag:hover { background: color-mix(in srgb, var(--pink-ink) 80%, var(--yellow)); }
  /* prefixes plug into the next tile, -ji into the one before */
  .tile.pre { background: var(--blue-tint); box-shadow: inset 0 0 0 2px var(--blue); color: var(--blue); border-radius: 10px 0 0 10px; padding-right: 9px; }
  .tile.suf { background: var(--blue-tint); box-shadow: inset 0 0 0 2px var(--blue); color: var(--blue); border-radius: 0 10px 10px 0; padding-left: 9px; }
  .line .pre { margin-right: -10px; }
  .line .suf { margin-left: -10px; }
  .tile.ghost { visibility: visible; background: transparent; box-shadow: inset 0 0 0 2px var(--faint); color: transparent; cursor: default; }

  .say { min-height: 14px; }
  .note, .hint { margin: 16px 0 0; }
  .note { font-weight: 700; }
  .note :global(b) { color: var(--pink); }
  .note :global(i) { font-style: normal; text-decoration: underline; }
  .hint { color: var(--muted); }
  .hint b { color: var(--ink); }
  .hw { white-space: nowrap; }
  .dot { margin: 0 .5em; }
  .answer { margin-top: 16px; }
  .answer p { margin: 0 0 8px; }
  .answer .v { font-weight: 700; color: var(--green); }
  .answer.shown .v { color: var(--pink); }
  .answer .ri { font-size: 21px; font-weight: 700; line-height: 1.35; }
  .answer .sh { font-size: clamp(28px, 3.4vw, 38px); line-height: 1.4; color: var(--blue); overflow-wrap: anywhere; }
  .ctl { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-top: 20px; }
  .help { display: inline-flex; flex-wrap: wrap; gap: 6px; }
</style>
