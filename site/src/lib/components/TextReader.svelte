<script>
  /* The reading page of one text. The lines are real text; every word also carries its
     dictionary entry, so a click (or Read along) can look at one word at a time. */
  import { onMount, onDestroy } from 'svelte';
  import { fly } from 'svelte/transition';
  import { backOut } from 'svelte/easing';
  import TextArt from './TextArt.svelte';
  import TextCover from './TextCover.svelte';
  import Sh from './Sh.svelte';
  import Say from './Say.svelte';
  import { convert } from '#lib/shibo.js';
  import { phrases } from '#lib/speech.js';
  import { say, hush } from '#lib/voice.js';
  import { link, calm } from '#lib/site.js';
  import { KIND, LEVELS, markRead, minutes, readTexts, shelf } from '#lib/texts.js';
  let { text, prev, next } = $props();

  /* ---- what is shown: remembered for the next text ---- */
  const TOGGLES = [['shibo', 'Shibo'], ['gloss', 'Word by word'], ['english', 'English']];
  let on = $state({ gloss: false, shibo: false, english: true });
  let peek = $state({});
  let read = $state(false);
  let ready = $state(false);         // the read stamp thumps only when you press it, not on load
  onMount(() => {
    try {
      const s = JSON.parse(localStorage.getItem('ringa-text-toggles') || '{}');
      on = { gloss: !!s.gloss, shibo: !!s.shibo, english: !s.hideEn };
      aloud = !s.mute;
    } catch { /* keep the defaults */ }
    read = readTexts().includes(text.id);
    shelf.last = text.id;
  });
  function toggle(k) {
    on[k] = !on[k];
    peek = {};
    remember();
  }
  function remember() {
    try { localStorage.setItem('ringa-text-toggles', JSON.stringify({ gloss: on.gloss, shibo: on.shibo, hideEn: !on.english, mute: !aloud })); } catch { /* not saved */ }
  }
  function stamp() { ready = true; read = !read; markRead(text.id, read); }

  /* ---- words: one running number through the whole text ---- */
  let count = 0;
  const blocks = text.blocks.map((b) => ({ ...b, lines: b.lines.map((l) => ({ ...l, key: count, words: l.words.map((w) => ({ ...w, i: count++ })) })) }));
  const words = blocks.flatMap((b) => b.lines.flatMap((l) => l.words));
  // a refrain is printed again, so number the recipe's steps and nothing else
  const shOf = (w) => convert((w.a || '').replace(/[^.,?!]/g, '') + w.t + (w.z || '').replace(/:/g, ',').replace(/…/g, '.').replace(/[^.,?!]/g, ''));
  const kind = (w) => (/^[A-Z?]+$/.test(w.g) && w.g.length > 1 || w.g === 'Q' ? 'p' : '');
  const PRE = { nyu: 'not', zo: 'past', zi: 'future', ju: 'plural' };
  const parts = (w) => [
    ...(w.l ? [['in-', 'in, at']] : []), ...(w.p || []).map((p) => [p + '-', PRE[p]]), [w.r, ''],
    ...(w.s ? [['-' + w.s, w.s === 'ji' ? 'to do with' : 'ordinal']] : []),
  ];

  let pick = $state(-1);             // the word in the dock
  const w = $derived(pick >= 0 ? words[pick] : null);
  function tap(e) {
    const el = e.target.closest?.('[data-i]');
    if (!el || String(getSelection())) return;
    const i = +el.dataset.i;
    pause();
    pick = pick === i && !along ? -1 : i;
    along = false;
  }

  /* ---- read along: the voice reads line by line and a marker runs over the words with it.
     With the sound off, or if the voice cannot be loaded, the marker keeps its own time, beat by beat. ---- */
  const lines = blocks.flatMap((b) => b.lines.map((l) => l.words));
  let aloud = $state(true), broken = $state(false);
  let pace = $state(0);              // ms the marker takes over the word being said
  let along = $state(false), playing = $state(false), slow = $state(true);
  let at = $state(-1), timer, turn = 0;
  const beat = $derived(slow ? 300 : 175);
  function show(i) {
    at = i;
    pick = i;
    const el = document.querySelector(`[data-i="${at}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 90 || r.bottom > innerHeight - 220) scrollBy({ top: r.top - innerHeight * .35, behavior: calm() ? 'auto' : 'smooth' });
    }
  }
  const over = () => { playing = false; at = -1; };
  /** say the rest of the line that word at + 1 is in, then go on with the next line */
  async function speak() {
    if (at + 1 >= words.length) return over();
    const mine = ++turn;
    const line = lines.find((l) => l.at(-1).i > at).filter((x) => x.i > at);
    // the voice counts the words it says; a number or a dash is none of them
    const said = line.flatMap((x) => phrases(x.t).flatMap((p) => p.words.map(() => x.i)));
    const last = line.at(-1).i;
    const next = () => { if (mine === turn && playing) { at = last; timer = setTimeout(speak, slow ? 550 : 350); } };
    if (!said.length) return next();
    try {
      await say(line.map((x) => (x.a || '') + x.t + (x.z || '')).join(' '), {
        slow,
        onword(k, x) { if (mine === turn && playing) { pace = (x.end - x.start) * 1000; show(said[k] ?? last); } },
        onend(whole) { if (whole) next(); else if (mine === turn) playing = false; },
      });
    } catch {
      if (mine === turn && playing) { broken = true; step(); }
    }
  }
  function step() {
    if (at + 1 >= words.length) return over();
    pace = 0;
    show(at + 1);
    const z = words[at].z || '';
    const rest = /[.!?]/.test(z) ? 3 : z ? 1.5 : 0;
    timer = setTimeout(step, (words[at].b + rest) * beat);
  }
  function play() {
    clearTimeout(timer);
    along = true;
    playing = true;
    if (aloud) { broken = false; speak(); } else step();
  }
  function pause() { clearTimeout(timer); turn++; if (playing) hush(); playing = false; }
  /** a control changed in the middle of a word: start again from that word */
  function again(change) {
    const going = playing;
    pause();
    change();
    if (going) { at = Math.max(-1, at - 1); play(); }
  }
  function start() { at = -1; play(); }
  function close() { pause(); along = false; at = -1; pick = -1; }
  function key(e) { if (e.key === 'Escape' && (along || pick >= 0)) close(); }
  onDestroy(pause);

  const thump = () => (!ready || calm() ? { duration: 0 } : { duration: 420, css: (t) => `transform: rotate(-9deg) scale(${1 + (1 - backOut(t)) * 1.6}); opacity: ${Math.min(1, t * 3)}` });
</script>

<svelte:window onkeydown={key} />

{#snippet word(w)}<span class="w {kind(w)}" class:on={pick === w.i} class:run={along && at === w.i} data-i={w.i} style:--d="{pace && at === w.i ? pace : w.b * beat}ms">{#if on.shibo}<span class="ws sh" aria-hidden="true">{shOf(w)}</span>{/if}<span class="wr">{w.a || ''}<mark>{w.t}</mark>{w.z || ''}</span>{#if on.gloss}<small>{w.n ? w.t : w.g}</small>{/if}</span>{' '}{/snippet}

{#snippet english(l)}
  {#if on.english}<span class="en">{l.en}</span>
  {:else}<button class="en hide" class:peek={peek[l.key]} aria-expanded={!!peek[l.key]} aria-label={peek[l.key] ? l.en : 'Show the English'} onclick={() => (peek[l.key] = !peek[l.key])}><span>{l.en}</span></button>{/if}
{/snippet}

<article class="wrap" class:stacked={on.shibo || on.gloss}>
  <header class="top">
    <div class="art" data-cover style:view-transition-name="text-cover"><TextArt id={text.id} live /></div>
    <div class="ttl">
      <a class="back" href={link('/texts')}>All texts</a>
      <h1 class="print" lang="art-x-ringa">{text.title}</h1>
      <Sh text={text.title} tag="p" class="shline brush" />
      <p class="eng">{text.english}</p>
      <p class="intro">{text.intro}</p>
      <dl>
        <div><dt>Kind</dt><dd>{KIND[text.kind]}, {minutes(text.beats)} min</dd></div>
        <div><dt>Level</dt><dd>{text.level}, {LEVELS[text.level - 1][1].toLowerCase()}</dd></div>
        {#if text.practises}<div><dt>Good for</dt><dd>{text.practises}</dd></div>{/if}
      </dl>
    </div>
  </header>

  <div class="bar">
    <div class="set" role="group" aria-label="Show">
      {#each TOGGLES as [k, label]}<button class="chip" aria-pressed={on[k]} onclick={() => toggle(k)}>{label}</button>{/each}
    </div>
    <button class="btn small" onclick={start}><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 1l9 5-9 5z" fill="currentColor" /></svg>Read along</button>
    <p class="hint">Click any word to see what it means and hear it.</p>
  </div>

  <!-- the click is a shortcut to what "Word by word" shows from the keyboard -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_no_static_element_interactions -->
  <div class="body {text.kind}" onclick={tap}>
    {#each blocks as b}
      <section class={b.list || ''} class:refrain={b.refrain}>
        {#if b.heading}<h2><span lang="art-x-ringa">{b.heading.ri}</span> <span class="hen">{b.heading.en}</span></h2>{/if}
        {#if b.list}
          <svelte:element this={b.list === 'steps' ? 'ol' : 'ul'}>
            {#each b.lines as l}<li><span class="ri" lang="art-x-ringa">{#each l.words as x (x.i)}{@render word(x)}{/each}</span>{@render english(l)}</li>{/each}
          </svelte:element>
        {:else}
          {#each b.lines as l, n}
            <div class="line who-{l.who || ''}" class:same={l.who && b.lines[n - 1]?.who === l.who}>
              {#if l.who && b.lines[n - 1]?.who !== l.who}<span class="name">{text.names[l.who]}</span>{/if}
              <p><span class="ri" lang="art-x-ringa">{#each l.words as x (x.i)}{@render word(x)}{/each}</span>{@render english(l)}</p>
            </div>
          {/each}
        {/if}
      </section>
    {/each}
  </div>

  <footer>
    <div class="done">
      {#if read}<span class="stamp" in:thump>Read</span>{/if}
      <button class="btn {read ? 'ghost' : ''}" onclick={stamp}>{read ? 'Take the stamp off' : 'Stamp it as read'}</button>
    </div>
    <nav aria-label="More texts">
      {#if next}<TextCover text={next} label="Read next" />{/if}
      {#if prev}<TextCover text={prev} label="The one before" />{/if}
    </nav>
  </footer>
</article>

{#if w || along}
  <div class="dock" role="region" aria-label={along ? 'Read along' : 'Word'} transition:fly={{ y: 60, duration: calm() ? 0 : 260 }}>
    {#if w}
      <span class="big sh" aria-hidden="true">{convert(w.t)}</span>
      {#if !along}<Say text={w.t} class="hear" />{/if}
      <div class="info" aria-live={playing ? 'off' : 'polite'}>
        <p class="wd"><b lang="art-x-ringa">{w.t.toLowerCase() === w.t || w.n ? w.t : w.t.toLowerCase()}</b>
          {#if !w.n && (w.p || w.s || w.l)}<span class="split">{#each parts(w) as [a, m], i}{i ? ' + ' : ''}<b>{a}</b>{#if m}&nbsp;<i>{m}</i>{/if}{/each}</span>{/if}</p>
        {#if w.n}<p class="mean">{text.names?.[w.t] ? `The name of ${text.names[w.t]}` : 'A name'}</p>
        {:else}<p class="mean">{w.m.join(' / ')}</p>{/if}
      </div>
    {/if}
    <div class="ctl">
      {#if along}
        <button class="chip" onclick={() => (playing ? pause() : play())}>{playing ? 'Pause' : at < 0 ? 'Again' : 'Go on'}</button>
        <button class="chip" aria-pressed={slow} onclick={() => again(() => (slow = !slow))}>Slow</button>
        <button class="chip" aria-pressed={aloud && !broken} title={broken ? 'The voice did not load. Press to try again' : 'Read aloud'} onclick={() => again(() => { aloud = broken || !aloud; broken = false; remember(); })}>Sound</button>
      {:else if w && !w.n}<a class="chip" href="{link('/dictionary')}#{encodeURIComponent(w.r)}">Dictionary</a>{/if}
      <button class="chip x" aria-label="Close" onclick={close}>×</button>
    </div>
  </div>
{/if}

<style>
  .wrap { padding-top: clamp(24px, 4vw, 52px); }
  .top { display: grid; grid-template-columns: minmax(0, 380px) minmax(0, 1fr); gap: clamp(24px, 4.5vw, 64px); align-items: center; margin-bottom: clamp(26px, 4vw, 48px); }
  .art { aspect-ratio: 1; border-radius: 4px 16px 16px 4px; overflow: hidden; }
  .back { display: inline-block; margin-bottom: 14px; font-weight: 700; }
  h1 { margin: 0; font-size: clamp(38px, 5.6vw, 70px); overflow-wrap: break-word; }
  .ttl :global(.shline) { margin: .35em 0 0; padding-top: .1em; font-size: clamp(26px, 3.4vw, 40px); line-height: 1.35; color: var(--blue); overflow-wrap: anywhere; }
  .eng { margin: 10px 0 0; font: 400 clamp(20px, 2vw, 25px)/1.25 var(--display); }
  .intro { margin: 8px 0 0; max-width: 54ch; color: var(--muted); }
  dl { display: flex; flex-wrap: wrap; gap: 8px 28px; margin: 18px 0 0; }
  dt { font: 500 13px/1.4 var(--mono); color: var(--muted); }
  dd { margin: 0; font-weight: 700; line-height: 1.4; }

  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; padding: 14px 0; border-block: 3px solid var(--ink); }
  .set { display: flex; flex-wrap: wrap; gap: 8px; }
  .hint { margin: 0; font-size: 15px; color: var(--muted); }

  /* ---- the text ---- */
  .body { max-width: 760px; margin: clamp(26px, 4vw, 46px) auto 0; }
  section + section { margin-top: clamp(26px, 3.6vw, 42px); }
  .ri { display: block; font-size: clamp(20px, 1.9vw, 23px); font-weight: 700; line-height: 1.6; }
  .line p { margin: 0; }
  .line + .line { margin-top: 15px; }
  .en { display: block; font-size: 16.5px; line-height: 1.5; color: var(--muted); }
  .w { cursor: pointer; }
  mark { color: inherit; border-radius: .28em .12em .32em .16em; padding: .06em .14em; margin: 0 -.14em; background: linear-gradient(var(--yellow), var(--yellow)) no-repeat left / 0 100%; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
  .w:hover mark { background-color: var(--yellow-tint); }
  .w.on mark { background-size: 100% 100%; color: var(--on-yellow); }
  .w.run mark { background-color: color-mix(in srgb, var(--yellow) 58%, transparent); animation: mark var(--d) linear both; }
  @keyframes mark { from { background-size: 0 100%; } to { background-size: 100% 100%; } }

  /* Shibo and gloss sit in one column with their word */
  .stacked .ri { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 15px; line-height: 1.3; padding-bottom: 5px; }
  .stacked .w { display: flex; flex-direction: column; align-items: flex-start; max-width: 100%; }
  .ws { font-size: 1.62em; line-height: 1.25; font-weight: 400; color: var(--blue); white-space: nowrap; }
  .w small { font: 500 13px/1.35 var(--mono); color: var(--muted); }
  .w.p small { color: var(--pink); }
  @media (prefers-reduced-motion: no-preference) {
    .ws { animation: brush .7s var(--ease-out) both; }
    .w small { animation: drop .4s var(--ease-spring) both; }
  }
  @keyframes drop { from { opacity: 0; transform: translateY(-6px); } }

  .en.hide { border: 0; padding: 0; background: none; font-family: inherit; font-weight: inherit; text-align: left; cursor: pointer; }
  .hide span { filter: blur(6px); background: var(--faint); border-radius: 6px; transition: filter .3s; }
  .hide.peek span { filter: none; background: none; }

  /* dialogue: two voices, two sides */
  .dialogue .line { width: fit-content; max-width: min(88%, 600px); margin-top: 20px; }
  .dialogue .line.same { margin-top: 7px; }
  .dialogue .line p { padding: 11px 18px 12px; background: var(--sheet); border-radius: 5px 20px 20px 20px; }
  .dialogue .who-B { margin-left: auto; }
  .dialogue .who-B p { background: var(--blue-tint); border-radius: 20px 5px 20px 20px; }
  .name { display: block; margin: 0 4px 4px; font-size: 14px; font-weight: 700; color: var(--muted); }
  .name::first-letter { text-transform: uppercase; }
  .who-B .name { text-align: right; }

  /* poems and songs: verses, set larger */
  .poem .ri, .song .ri { font-size: clamp(23px, 2.5vw, 30px); line-height: 1.4; }
  .poem .line + .line, .song .line + .line { margin-top: 9px; }
  .poem, .song { width: fit-content; max-width: 100%; }
  .refrain { padding-left: clamp(18px, 4vw, 44px); }
  h2 { font-size: clamp(23px, 2.5vw, 30px); margin-bottom: .55em; }
  .hen { margin-left: .3em; font: 500 16px var(--text); color: var(--muted); }

  /* recipe: what you need on a card, then big numbered steps */
  .items { padding: clamp(18px, 3vw, 30px); background: var(--yellow-tint); border-radius: 5px 20px 5px 20px; }
  .items ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); gap: 12px 28px; }
  .steps ol { list-style: none; margin: 0; padding: 0; counter-reset: s; }
  .steps li { position: relative; counter-increment: s; padding-left: 62px; min-height: 52px; }
  .steps li + li { margin-top: 20px; }
  .steps li::before { content: counter(s); position: absolute; left: 0; top: -3px; width: 44px; font: 400 44px/1 var(--display); color: var(--pink-ink); text-align: center; }

  /* letter: on its own sheet, with a stamp */
  .letter { position: relative; padding: clamp(22px, 5vw, 56px); background: var(--sheet); border-radius: 3px; }
  .letter::before { content: ""; float: right; width: 74px; height: 88px; margin: 0 0 12px 18px; background: radial-gradient(circle at 50% 38%, var(--yellow) 0 15px, transparent 16px), linear-gradient(#2a55c0 0 0) bottom / 100% 34% no-repeat, #ff5aac; outline: 5px dotted var(--sheet); outline-offset: -3px; transform: rotate(4deg); }

  footer { display: grid; justify-items: center; gap: clamp(34px, 5vw, 56px); margin-top: clamp(40px, 6vw, 72px); padding-top: clamp(28px, 4vw, 44px); border-top: 3px solid var(--ink); }
  .done { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 14px 26px; min-height: 56px; }
  .stamp { padding: 4px 20px; border: 4px solid var(--green); border-radius: 10px; color: var(--green); font: 400 30px/1.2 var(--display); transform: rotate(-9deg); }
  nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 30px clamp(24px, 5vw, 60px); }
  nav > :global(.cover) { width: min(200px, 38vw); }

  /* ---- the dock: the word you clicked, or the read-along controls ---- */
  .dock { position: fixed; z-index: 40; left: 50%; bottom: max(14px, env(safe-area-inset-bottom, 0px)); translate: -50% 0; width: min(680px, calc(100vw - 24px)); display: flex; align-items: center; gap: 10px 20px; padding: 14px 16px 14px 20px; background: var(--ink); color: var(--paper); border-radius: 6px 20px 6px 20px; }
  .big { flex: none; max-width: 40%; font-size: 36px; line-height: 1.25; color: light-dark(#8eaaff, #2a55c0); overflow-wrap: anywhere; }
  .dock :global(.hear) { background: color-mix(in srgb, var(--paper) 18%, transparent); color: var(--paper); }
  .dock :global(.hear:hover) { background: var(--yellow); color: var(--on-yellow); }
  .dock :global(.hear[data-mode='playing']) { background: var(--pink-ink); color: #1d1a3a; }
  .info { flex: 1; }
  .info p { margin: 0; line-height: 1.4; }
  .wd { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 12px; }
  .wd > b { font: 400 22px/1.3 var(--display); }
  .split { font: 500 13.5px/1.4 var(--mono); }
  .split i { font-style: normal; opacity: .75; }
  .mean { font-size: 15.5px; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; }
  .ctl { flex: none; display: flex; gap: 8px; margin-left: auto; }
  .ctl .chip { color: var(--paper); border-color: color-mix(in srgb, var(--paper) 45%, transparent); text-decoration: none; }
  .ctl .chip:hover { border-color: var(--paper); }
  .ctl .chip[aria-pressed='true'] { background: var(--paper); color: var(--ink); }
  .x { padding-inline: 11px; font-size: 19px; }

  @media (max-width: 760px) {
    .top { grid-template-columns: minmax(0, 1fr); }
    .art { width: min(300px, 74vw); }
    .dock { flex-wrap: wrap; }
    .ctl { width: 100%; justify-content: flex-end; }
    .steps li { padding-left: 48px; }
    .steps li::before { width: 34px; font-size: 36px; }
  }
</style>
