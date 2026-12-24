<script>
  /* Shibo sprint: read as many signs as you can in a minute, by typing them on the pad or a
     keyboard. Missed signs are remembered in this browser and come back more often. */
  import { onMount, tick } from 'svelte';
  import Sh from '#lib/components/Sh.svelte';
  import Pad from './Pad.svelte';
  import { link, strip, calm } from '#lib/site.js';
  import { LEVELS, SPRINT_SECONDS, EMPTY, glyph, nextItem, sprintKey, erase, load, save } from '#lib/games.js';

  let { words, active = $bindable(false) } = $props();
  const KEY = 'ringa-sprint';

  let saved = $state.raw({ best: {}, missed: {}, level: 'first' });
  let level = $state.raw(LEVELS[0]);
  let phase = $state('idle');                // idle | ready (signs shown, clock waits for a key) | on | over
  let item = $state.raw(null), after = $state.raw(null);
  let typing = $state.raw(EMPTY);
  let ms = $state(SPRINT_SECONDS * 1000);
  let score = $state(0), combo = $state(0), top = $state(0);
  let helped = $state(false), wrongs = $state(0), oops = $state(0);
  let lastWord = $state.raw(null);
  let missedNow = $state.raw([]);
  let wasBest = $state(0);
  let rested = $state(false);                // the buttons wake up a moment after the bell, not under a typing thumb
  let timer, tickAt, stageEl;

  onMount(() => {
    saved = { ...saved, ...load(KEY, {}) };
    level = LEVELS.find((l) => l.id === saved.level) || LEVELS[0];
    const hide = () => { tickAt = document.hidden ? 0 : performance.now(); };   // the clock stops while the tab is away
    document.addEventListener('visibilitychange', hide);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', hide); active = false; };
  });

  function start(l = level) {
    clearInterval(timer);
    level = l;
    saved = { ...saved, level: l.id };
    save(KEY, saved);
    score = combo = top = 0; ms = SPRINT_SECONDS * 1000; lastWord = null; missedNow = []; typing = EMPTY; helped = false; wrongs = 0;
    item = nextItem(level, words, saved.missed);
    after = nextItem(level, words, saved.missed, item.beats.join());
    phase = 'ready'; active = true;
    tick().then(() => {
      const r = stageEl.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) stageEl.scrollIntoView({ block: r.height > innerHeight ? 'start' : 'end', behavior: calm() ? 'auto' : 'smooth' });
    });
  }
  function go() {
    phase = 'on';
    tickAt = performance.now();
    timer = setInterval(() => {
      if (!tickAt) return;
      const t = performance.now();
      ms = Math.max(0, ms - (t - tickAt));
      tickAt = t;
      if (!ms) finish();
    }, 100);
  }
  function finish() {
    clearInterval(timer);
    phase = 'over'; active = false; rested = false;
    setTimeout(() => (rested = true), 700);
    wasBest = saved.best[level.id] || 0;
    saved = { ...saved, best: { ...saved.best, [level.id]: Math.max(wasBest, score) } };
    save(KEY, saved);
  }
  function stop() { clearInterval(timer); phase = 'idle'; active = false; }

  function remember(b, by) {
    const n = Math.min(4, Math.max(0, (saved.missed[b] || 0) + by));
    const missed = { ...saved.missed, [b]: n };
    if (!n) delete missed[b];
    saved = { ...saved, missed };
    if (by > 0 && !missedNow.includes(b)) missedNow = [...missedNow, b];
  }
  function show() {
    if (helped || !item) return;
    if (phase === 'ready') go();
    helped = true; combo = 0;
    remember(item.beats[typing.beats.length], 2);
  }
  function key(k, typed) {
    if (phase !== 'ready' && phase !== 'on') return;
    if (phase === 'ready') go();
    const b = item.beats[typing.beats.length];
    const { s, result } = sprintKey(typing, item.beats, k, typed);
    typing = s;
    if (result === 'wrong') {
      combo = 0; wrongs++; oops++;
      if (wrongs >= 2) show();
    } else if (result === 'right') {
      if (!helped && !wrongs) remember(b, -1);
      if (!helped) { score++; combo++; top = Math.max(top, combo); }
      helped = false; wrongs = 0;
      if (s.beats.length === item.beats.length) {
        lastWord = item;
        item = after; typing = EMPTY;
        after = nextItem(level, words, saved.missed, item.beats.join());
      }
    }
  }
  function onkeydown(e) {
    if ((phase !== 'ready' && phase !== 'on') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select, dialog, [role="dialog"]') || document.querySelector('dialog[open], [aria-modal="true"]')) return;
    if (e.key === 'Escape') stop();
    else if (e.key === 'Backspace') { e.preventDefault(); typing = { ...typing, pend: '' }; }
    else if (e.key === '?') show();
    else if (/^[a-z']$/i.test(e.key)) key(e.key, true);
  }
</script>

<svelte:window {onkeydown} />

<div class="sprint">
  <div class="intro">
    <h2 id="sprint">Shibo sprint</h2>
    <p>Read as many signs as you can in {SPRINT_SECONDS} seconds. Type what each one says, the head first and then the stem. The clock waits for your first key.</p>
    <div class="levels" role="group" aria-label="Start a sprint">
      {#each LEVELS as l}
        <button class="level" class:on={level.id === l.id && phase !== 'idle'} onclick={(e) => { if (e.detail) e.currentTarget.blur(); start(l); }}>
          <span class="sh" aria-hidden="true">{#each l.signs ? (l.id === 'first' ? ['ka', 'mi'] : ['zo', 'chu']) : ['ka', 'fe'] as b}{glyph(b)}{/each}</span>
          <span class="t"><b>{l.name}</b><small>{l.about}</small></span>
          <span class="best">{saved.best[l.id] ? `best ${saved.best[l.id]}` : 'start'}</span>
        </button>
      {/each}
    </div>
    <p class="muted new">New to Shibo? The <a href={link('/script')}>script page</a> explains every shape, and you can <a href={link('/write')}>write them by hand</a>.</p>
  </div>

  <div class="stage" bind:this={stageEl} class:idle={phase === 'idle'} class:off={phase === 'idle' || phase === 'over'}>
    {#if phase === 'idle'}
      <p class="faded sh" aria-hidden="true">{glyph('shi')}{glyph('bo')}</p>
      <p class="pick">Pick a level to start.</p>
    {:else if phase === 'over'}
      <div class="end" aria-live="polite">
        <p class="count"><b>{score}</b> {score === 1 ? 'sign' : 'signs'} read</p>
        <p>{#if score > wasBest && wasBest}<span class="hl">New best!</span> It was {wasBest}.{:else if score > wasBest}Your first score for {level.name}.{:else}Your best is {wasBest}.{/if}
          {#if top > 2}Longest run without a slip: {top}.{/if}</p>
        {#if missedNow.length}
          <p class="missh">These will come back more often:</p>
          <ul>{#each missedNow.slice(0, 8) as b}<li><span class="sh" aria-hidden="true">{glyph(b)}</span>{b === 'n' ? '-n' : b}</li>{/each}</ul>
        {/if}
        <div class="btns"><button class="btn" aria-disabled={!rested} onclick={() => rested && start()}>Go again</button></div>
      </div>
    {:else}
      <div class="bar" role="timer" aria-label="{Math.ceil(ms / 1000)} seconds left"><i class:low={ms < 1e4} style="transform:scaleX({ms / 1000 / SPRINT_SECONDS})"></i></div>
      <div class="top"><span>{Math.ceil(ms / 1000)} s</span><span class="run" class:show={combo > 2}>{combo} in a row</span><span><b>{score}</b> read</span></div>
      <div class="read">
        {#key item}
          <p class="now" class:long={item.beats.length > 3}>
            {#each item.beats as b, i}
              {@const at = typing.beats.length}
              <span class="sign" class:read-ok={i < at} class:at={i === at}>
                {#key i === at ? oops : 0}<span class="sh" class:oops={i === at && wrongs > 0} role="img" aria-label="Shibo sign">{glyph(b)}</span>{/key}
                <small>{#if i < at || (i === at && helped)}{b === 'n' ? '-n' : b}{:else if i === at}{typing.pend || ' '}{:else}&nbsp;{/if}</small>
              </span>
            {/each}
          </p>
        {/key}
        <p class="next sh" aria-hidden="true">{#each after.beats as b}{glyph(b)}{/each}</p>
      </div>
      <p class="said" aria-live="polite">{#if lastWord?.meaning}<Sh text={lastWord.word} /> <b>{lastWord.word}</b>: {strip(lastWord.meaning)}{:else}&nbsp;{/if}</p>
      <Pad onkey={(k) => key(k, false)} onback={() => (typing = { ...typing, pend: '' })} pend={typing.pend}>
        <button class="btn ghost" onclick={show}>Tell me</button>
      </Pad>
    {/if}
  </div>
</div>

<style>
  .sprint { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 480px); gap: 24px clamp(28px, 6vw, 90px); align-items: start; }
  .intro h2 { margin-bottom: .3em; }
  .intro > p { max-width: 46ch; }
  .levels { display: grid; max-width: 440px; border-top: 2px solid var(--ink); }
  .level { display: grid; grid-template-columns: 76px minmax(0, 1fr) auto; align-items: center; gap: 12px; min-height: 64px; padding: 8px 6px; border: 0; border-bottom: 2px dashed var(--line); background: none; text-align: left; cursor: pointer; transition: background-color .15s; touch-action: manipulation; }
  .level:hover, .level.on { background: var(--yellow-tint); }
  .level .sh { font-size: 34px; line-height: 1.2; color: var(--blue); white-space: nowrap; transition: transform .35s var(--ease-spring); }
  .level:hover .sh { transform: rotate(-6deg) scale(1.08); }
  .level b { display: block; font: 400 20px/1.2 var(--display); }
  .level small { color: var(--muted); font-size: 14px; }
  .level .best { font: 500 14px var(--mono); color: var(--pink); white-space: nowrap; }
  .new { margin: 14px 0 0; font-size: 15px; }

  .stage { min-height: 460px; display: flex; flex-direction: column; gap: 8px; scroll-margin: 10px; }
  .stage.off { justify-content: center; align-items: center; padding: 24px; background: var(--sheet); border-radius: 22px 8px 22px 8px; }
  .faded { margin: 0; font-size: 130px; line-height: 1.2; color: var(--blue); opacity: .28; }
  .pick { margin: 0; font-weight: 700; }
  .bar { height: 12px; border-radius: 6px; background: var(--faint); overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--blue); transform-origin: left; transition: transform .1s linear, background-color .3s; }
  .bar i.low { background: var(--pink-ink); }
  .top { display: grid; grid-template-columns: 1fr auto 1fr; font: 500 15px var(--mono); }
  .top > :last-child { text-align: right; }
  .run { color: var(--green); opacity: 0; transition: opacity .2s; }
  .run.show { opacity: 1; }
  .read { position: relative; display: grid; place-items: center; padding: 30px 0 0; }
  .now { display: flex; justify-content: center; margin: 0; }
  .sign { display: flex; flex-direction: column; align-items: center; }
  .sign .sh { font-size: clamp(84px, 15svh, 124px); line-height: 1.15; color: var(--ink); transition: color .15s; }
  .long .sign .sh { font-size: clamp(66px, 12svh, 92px); }
  .sign.at .sh { color: var(--blue); }
  .sign.read-ok .sh { color: var(--line); }
  .sign small { min-height: 1.4em; font: 700 20px/1.4 var(--mono); color: var(--pink); white-space: pre; }
  .sign.read-ok small { color: var(--green); }
  .next { position: absolute; right: 0; top: 0; margin: 0; font-size: 28px; line-height: 1.2; color: var(--muted); opacity: .6; }
  .said { min-height: 1.5em; margin: 0; text-align: center; font-size: 15px; line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .said :global(.sh) { font-size: 19px; color: var(--blue); }
  .end { text-align: center; }
  .count { margin: 0 0 6px; font-size: 20px; font-weight: 700; }
  .count b { display: block; font: 400 104px/1 var(--display); text-shadow: .045em .04em 0 color-mix(in srgb, var(--pink-ink) 80%, transparent); }
  .missh { margin: 0 0 6px; color: var(--muted); font-size: 15px; }
  .end ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 16px; margin: 0 0 18px; padding: 0; list-style: none; }
  .end li { display: flex; flex-direction: column; align-items: center; font: 700 15px var(--mono); }
  .end li .sh { font-size: 40px; line-height: 1.2; color: var(--blue); }

  @media (prefers-reduced-motion: no-preference) {
    .now { animation: feed .22s var(--ease-out); }
    .oops { animation: oops .3s; }
    .count b { animation: thump .5s var(--ease-spring); }
  }
  @keyframes feed { from { transform: translateX(46px); opacity: 0; } }
  @keyframes oops { 25%, 75% { transform: translateX(-8px); } 50% { transform: translateX(8px); } }
  @keyframes thump { from { transform: scale(1.7) rotate(-6deg); opacity: 0; } }

  @media (max-width: 860px) {
    .sprint { grid-template-columns: minmax(0, 1fr); }
    .stage.idle { display: none; }
  }
</style>
