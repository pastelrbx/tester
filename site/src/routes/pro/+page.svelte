<script>
  /* Ringa Pro: a joke product page for a language that is free. It has its own look (a mouth) and
     its own header and footer; see `bare` in +layout.svelte. The claims are in lib/pro/pitch.js. */
  import '@fontsource-variable/archivo/wdth.css';
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { link, calm } from '#lib/site.js';
  import Sh from '#lib/components/Sh.svelte';
  import Mouth from '#lib/pro/Mouth.svelte';
  import Waitlist from '#lib/pro/Waitlist.svelte';
  import { mouth, speak, quiet } from '#lib/pro/mouth.svelte.js';
  import { PROGRAMS, benchmarks, TABLE, STATEMENT, BLANKS, DAY, uptime, QUOTES, PLANS } from '#lib/pro/pitch.js';

  let { data } = $props();
  const PITCH = 'Ringa obu jumi su tara.';

  /* the flight into the mouth: 0 at the top of the page, 1 when the throat fills the screen */
  let dive, stage, zoom = $state(0);
  onMount(() => {
    let frame;
    const look = () => { frame = 0; const far = dive.offsetHeight - innerHeight; zoom = getComputedStyle(stage).position !== 'sticky' ? 0 : Math.min(1, Math.max(0, scrollY / far)); };
    const ask = () => (frame ||= requestAnimationFrame(look));
    look();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask); quiet(); };
  });

  let copied = $state(false);
  async function copy() { try { await navigator.clipboard.writeText('open mouth'); copied = true; setTimeout(() => (copied = false), 1600); } catch { /* not allowed */ } }

  /* benchmarks */
  const TESTS = $derived(benchmarks(data.words));
  let test = $state(0);
  const b = $derived(TESTS[test]);
  const bars = new Tween([0, 1], { duration: 700, easing: cubicOut });
  $effect(() => { const top = Math.max(b.ringa, b.english); bars.set([b.ringa / top, b.english / top], calm() ? { duration: 0 } : {}); });
  const num = (n) => n.toLocaleString('en');

  /* the editor */
  let file = $state(0), ran = $state(-1);
  const prog = $derived(PROGRAMS[file]);
  const tokens = $derived(prog.ringa.split(' '));
  function pick(i) { quiet(); file = i; ran = -1; }
  function run() { ran = file; speak(prog.ringa); }
  const kind = (w) => (/^(su|obu|na|po)\b/.test(w) ? 'part' : /^(zo|nyu)/.test(w) ? 'verb' : '');

  /* the statement: blanks first, then whatever comes out of the drum */
  let words = $state({});
  function fill() {
    words = Object.fromEntries(Object.entries(BLANKS).map(([k, all]) => { const rest = all.filter((w) => w !== words[k]); return [k, rest[Math.floor(Math.random() * rest.length)]]; }));
  }

  /* uptime */
  const cells = Array.from({ length: 48 }, (_, i) => DAY.find(([a, z]) => i / 2 >= a && i / 2 < z));
  let hour = $state(30);
  const clock = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;

  let yearly = $state(false);
</script>

<svelte:head>
  <title>Ringa Pro: the language that runs on mouth</title>
  <meta name="description" content="Zero irregular verbs, zero native speakers, *insert buzzword*. Join the waitlist for the language that runs on mouth." />
</svelte:head>

<div class="pro">
  <header class="top">
    <a class="brand" href="#top"><Sh text="ringa" /> Ringa Pro</a>
    <nav aria-label="Ringa Pro">
      <a class="far" href="#benchmarks">Benchmarks</a>
      <a class="far" href="#code">Code</a>
      <a class="far" href="#pricing">Pricing</a>
      <a class="back" href={link('/')}>Back to the real Ringa</a>
    </nav>
  </header>

  <section class="dive" id="top" bind:this={dive}>
    <div class="stage" bind:this={stage}>
      <div class="pitch" style:transform="translateY({-zoom * 260}%)" inert={zoom > .5}>
        <h1><span>The language that</span> <span>runs on mouth</span></h1>
        <div class="under">
          <p>Smarter, faster and more efficient than whatever you are speaking now. Powered by <span class="slot">*insert buzzword*</span>.</p>
          <p class="acts">
            <a class="cta" href="#waitlist">Join the waitlist</a>
            <button class="cmd" onclick={copy} aria-label="Copy the install command: open mouth"><span>$</span> {copied ? 'copied to tongue' : 'open mouth'}</button>
          </p>
        </div>
      </div>
      <button class="mouth" onclick={() => speak(PITCH)} aria-label="{mouth.busy ? 'Stop' : 'Hear Ringa'}: {PITCH}" inert={zoom > .5}>
        <Mouth shape={mouth.shape} {zoom} />
      </button>
      <p class="caption" style:opacity={1 - zoom * 5} aria-hidden="true">
        {#if mouth.failed}The mouth did not load. Try again.
        {:else}{#each PITCH.split(' ') as w, i}<span class:lit={mouth.text === PITCH && mouth.word === i}>{w}</span>{' '}{/each}<small>{mouth.busy ? 'We speak Ringa.' : 'Press the mouth to run a demo'}</small>{/if}
      </p>
      <div class="dark" style:opacity={Math.max(0, (zoom - .42) / .16)}></div>
    </div>
  </section>

  <section class="throat bench" id="benchmarks">
    <div class="in">
      <h2>Up to ∞ times faster</h2>
      <p class="lede">We tested Ringa against English on a level playing field that we built, own and tilt.</p>
      <div class="lab">
        <div class="tests" role="group" aria-label="Choose a benchmark">
          {#each TESTS as t, i}<button aria-pressed={test === i} onclick={() => (test = i)}>{t.name}</button>{/each}
        </div>
        <div class="chart" aria-live="polite">
          <p class="better">{b.better}</p>
          {#each [['Ringa Pro', b.ringa, 0], ['English', b.english, 1]] as [who, n, i]}
            <div class="bar" class:us={i === 0}>
              <p><b>{who}</b> <span>{b.about && i ? 'about ' : ''}{num(n)}</span></p>
              <div class="track"><i style:width="max(6px, {bars.current[i] * 100}%)"></i></div>
            </div>
          {/each}
          <p class="fine"><b>Ringa wins.</b> {b.small}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="white" id="code">
    <div class="in">
      <h2>Write once, say anywhere</h2>
      <p class="lede">Ringa Pro compiles straight to air. Every program below is real Ringa, and it runs.</p>
      <div class="ide">
        <div class="files" role="group" aria-label="Choose a program">
          {#each PROGRAMS as p, i}<button aria-pressed={file === i} onclick={() => pick(i)}>{p.file}.ringa</button>{/each}
        </div>
        <div class="edit">
          <p class="src"><span class="ln">1</span><span>{#each tokens as w, i}<span class="tok {kind(w)}" class:lit={mouth.text === prog.ringa && mouth.word === i}>{w}</span>{' '}{/each}</span></p>
          <p class="cmt"><span class="ln">2</span><span>// {prog.note}</span></p>
          <button class="cta" onclick={run}>{mouth.busy && mouth.text === prog.ringa ? 'Stop' : 'Run'}</button>
        </div>
        <div class="out">
          <div class="mini"><Mouth shape={mouth.text === prog.ringa ? mouth.shape : 'rest'} /></div>
          <div aria-live="polite">
            <p class="ok">{ran === file ? prog.says : 'Press Run to compile'}</p>
            {#if ran === file}<p class="ms">{mouth.failed ? 'The sound did not load, so read it aloud yourself.' : 'Finished with 0 errors and 0 tables of verb endings'}</p>{/if}
          </div>
        </div>
        {#if prog.legacy}
          <p class="old"><span>english (legacy)</span> <span class="was">{prog.legacy}</span> <b class:fine={prog.error.startsWith('OK')}>{prog.error}</b></p>
        {:else}
          <p class="old"><span>english (legacy)</span> <span class="was">Not affected. The apple stays an apple.</span></p>
        {/if}
      </div>

      <h2 class="second" id="compare">An honest comparison</h2>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="scroll" tabindex="0" role="region" aria-label="Comparison table">
        <table>
          <thead><tr><td></td><th scope="col" class="us">Ringa Pro</th><th scope="col">English</th><th scope="col">JavaScript</th></tr></thead>
          <tbody>
            {#each TABLE as [what, a, e, j]}<tr><th scope="row">{what}</th><td class="us">{a}</td><td>{e}</td><td>{j}</td></tr>{/each}
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section class="pink" id="vision">
    <div class="in">
      <h2 class="small">A statement from our founder</h2>
      <blockquote class="say" aria-live="polite">
        {#each STATEMENT as part, i}{#if i % 2}{#key words[part]}<span class="slot">{words[part] || `*insert ${part}*`}</span>{/key}{:else}{part}{/if}{/each}
      </blockquote>
      <button class="cta" onclick={fill}>{words.verb ? 'Pivot' : 'Insert buzzwords'}</button>
    </div>
  </section>

  <section class="throat" id="uptime">
    <div class="in">
      <h2>{uptime().toFixed(1)}% uptime</h2>
      <p class="lede">Industry-leading, for a mouth. Here is yesterday.</p>
      <div class="day" role="group" aria-label="Yesterday, in half hours">
        {#each cells as [, , what, up], i}
          <button class:down={!up} aria-pressed={hour === i} aria-label="{clock(i / 2)}: {what}" onpointerenter={() => (hour = i)} onfocus={() => (hour = i)} onclick={() => (hour = i)}></button>
        {/each}
      </div>
      <p class="log"><b>{clock(hour / 2)}</b> {cells[hour][2]}</p>
    </div>
  </section>

  <section class="white" id="quotes">
    <div class="in">
      <h2>Trusted by nouns</h2>
      <div class="quotes">
        {#each QUOTES as [q, w, en], i}
          <figure class="q{i}"><blockquote>{q}</blockquote><figcaption><Sh text={w} /> <span><a href={link(`/word/${w}`)}>{w[0].toUpperCase() + w.slice(1)}</a>, {en}</span></figcaption></figure>
        {/each}
      </div>
    </div>
  </section>

  <section class="pink" id="pricing">
    <div class="in">
      <h2>Pricing that scales with you</h2>
      <p class="toggle" role="group" aria-label="Billing">
        <button aria-pressed={!yearly} onclick={() => (yearly = false)}>Monthly</button><button aria-pressed={yearly} onclick={() => (yearly = true)}>Yearly, save 20%</button>
      </p>
      <ul class="plans">
        {#each PLANS as [name, what, act, to]}
          <li>
            <h3>{name}</h3>
            <p class="price">{#key yearly}<b>0</b>{/key} <span>kr per mouth, per {yearly ? 'year' : 'month'}</span></p>
            <p class="what">{what}</p>
            <a class="go" href={to === 'list' ? '#waitlist' : link('/learn')}>{act}</a>
          </li>
        {/each}
      </ul>
    </div>
  </section>

  <section class="red" id="waitlist">
    <div class="in">
      <h2>Get early access to talking</h2>
      <Waitlist />
    </div>
  </section>

  <footer class="end">
    <div class="in">
      <p>Ringa Pro is a joke. <a href={link('/')}>Ringa</a> is a real, free language with {num(data.words)} words, and the Ringa on this page is correct. No apples were eaten by the benchmarks. *insert legal text*</p>
    </div>
  </footer>
</div>

<style>
  .pro {
    --lip: #ee3524; --throat: #2b050d; --tongue: #ffa3b5; --tooth: #fdfdff; --gold: #ffc62e;
    --blue: var(--throat);
    color-scheme: light;
    color: var(--throat); background: var(--tongue);
    font: 450 18px/1.5 "Archivo Variable", system-ui, sans-serif;
  }
  :global(body:has(.pro)) { background: #ffa3b5; }
  :global(body:has(.pro)::after) { display: none; }
  .pro :global(::selection) { background: var(--gold); color: var(--throat); }
  .pro a { color: inherit; text-decoration-color: currentColor; }
  .in { width: 100%; max-width: 1600px; margin-inline: auto; padding-inline: var(--gutter); }
  section[id] { scroll-margin-top: 0; }

  h1, h2, h3 { font-family: inherit; font-weight: 900; font-stretch: 125%; letter-spacing: -.045em; line-height: .98; }
  h1 { margin: 0; font-size: clamp(41px, min(7.6vw, 13.5vh), 132px); }
  h1 span { display: block; }
  h2 { margin: 0 0 .35em; font-size: clamp(38px, 6.4vw, 96px); }
  .lede { max-width: 44ch; margin: 0 0 clamp(32px, 4vw, 56px); font-size: clamp(18px, 1.7vw, 23px); line-height: 1.4; }

  .pro :global(.cta) { display: inline-flex; align-items: center; justify-content: center; min-height: 60px; padding: 0 30px; border: 0; border-radius: 30px; background: var(--throat); color: var(--tooth); font: 750 18px/1.1 inherit; font-family: inherit; text-decoration: none; cursor: pointer; transition: border-radius .25s, background-color .2s, transform .15s; }
  .pro :global(.cta:hover) { border-radius: 14px; }
  .pro :global(.cta:active) { transform: scale(.96); }
  .slot { display: inline; padding: .02em .2em; border-radius: .25em; background: var(--gold); color: var(--throat); box-decoration-break: clone; -webkit-box-decoration-break: clone; }

  .top { position: absolute; z-index: 5; inset: 0 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 18px var(--gutter); }
  .brand { font-weight: 850; font-stretch: 115%; font-size: 20px; letter-spacing: -.02em; white-space: nowrap; }
  .brand :global(.sh) { font-size: 24px; margin-right: 4px; }
  .top a { text-decoration: none; }
  .top nav { display: flex; gap: 28px; font-weight: 600; font-size: 16px; }
  .top nav a:hover { text-decoration: underline; }
  .top a { padding-block: 10px; }

  /* the dive */
  .dive { position: relative; }
  .stage { position: relative; height: 100vh; height: 100svh; min-height: 600px; overflow: hidden; }
  /* only where the screen is tall enough and motion is welcome; otherwise the page just scrolls on */
  @media (prefers-reduced-motion: no-preference) and (min-height: 600px) {
    .dive { height: 210vh; height: 210svh; }
    .stage { position: sticky; top: 0; }
    .bench { margin-top: -42vh; margin-top: -42svh; }      /* rises out of the dark, once the dark fills the screen */
  }
  .pitch { position: relative; z-index: 2; padding: clamp(82px, 12vh, 124px) var(--gutter) 0; will-change: transform; }
  .under { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px 48px; margin-top: clamp(16px, 2.6vh, 28px); }
  .under p { margin: 0; }
  .under > p:first-child { flex: 0 1 34em; font-size: clamp(18px, 1.6vw, 22px); line-height: 1.4; font-weight: 550; }
  .acts { display: flex; flex-wrap: wrap; gap: 10px; }
  .cmd { min-height: 60px; min-width: 208px; padding: 0 24px; border: 2.5px solid var(--throat); border-radius: 30px; background: none; font: 500 17px var(--mono); text-align: left; cursor: pointer; }
  .cmd:hover { background: var(--tooth); }
  .mouth { position: absolute; z-index: 1; left: 50%; bottom: clamp(70px, 10vh, 96px); width: min(760px, 90vw, 84vh); margin: 0; padding: 0; border: 0; background: none; transform: translateX(-50%); cursor: pointer; }
  .caption { position: absolute; z-index: 1; inset: auto 0 clamp(14px, 2.4vh, 24px); margin: 0; text-align: center; font-weight: 750; font-size: 20px; line-height: 1.25; pointer-events: none; }
  .caption small { display: block; font-weight: 500; font-size: 15px; }
  .caption span { padding: 0 .1em; border-radius: .2em; }
  .lit { background: var(--gold); color: var(--throat) !important; }
  .dark { position: absolute; z-index: 3; inset: 0; background: var(--throat); pointer-events: none; }

  .throat, .white, .pink, .red { padding-block: clamp(80px, 11vw, 168px); }
  .throat { background: var(--throat); color: #ffe3e7; --blue: var(--gold); }
  .white { background: var(--tooth); }
  .red { background: var(--lip); }
  .bench { position: relative; padding-top: clamp(24px, 3vw, 48px); }

  /* benchmarks */
  .lab { display: grid; grid-template-columns: minmax(220px, 1fr) minmax(0, 2.4fr); gap: 32px clamp(32px, 6vw, 96px); }
  .tests { display: flex; flex-direction: column; align-items: flex-start; }
  .tests button { width: 100%; padding: 11px 0; border: 0; background: none; text-align: left; font-size: 19px; font-weight: 550; color: #e2a5b0; cursor: pointer; transition: padding .25s, color .2s; }
  .tests button:hover { color: #fff; }
  .tests button[aria-pressed="true"] { color: var(--gold); font-weight: 800; padding-left: 12px; box-shadow: inset 4px 0 var(--gold); }
  .chart p { margin: 0; }
  .better { font-weight: 650; }
  .bar { margin-top: 22px; }
  .bar p { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; font-size: clamp(18px, 2vw, 24px); }
  .bar span { text-align: right; font-weight: 900; font-stretch: 125%; font-size: clamp(26px, 4vw, 54px); letter-spacing: -.04em; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .track { margin-top: 6px; height: clamp(40px, 5vw, 64px); }
  .track i { display: block; height: 100%; border-radius: 0 999px 999px 0; background: #7d2a3a; }
  .us .track i { background: var(--lip); }
  .us span { color: var(--gold); }
  .chart .fine { margin-top: 28px; max-width: 60ch; min-height: 4.6em; }
  .fine b { color: var(--gold); }

  /* the editor */
  .ide { display: grid; grid-template-columns: minmax(180px, .62fr) minmax(0, 1.7fr) minmax(0, 1fr); border-radius: 26px; overflow: hidden; background: var(--throat); color: #ffe3e7; --blue: var(--gold); }
  .files { display: flex; flex-direction: column; padding: 18px 0; background: #1d0309; font: 500 15px var(--mono); }
  .files button { padding: 10px 20px; border: 0; background: none; text-align: left; color: #e2a5b0; cursor: pointer; }
  .files button:hover { color: #fff; }
  .files button[aria-pressed="true"] { background: var(--throat); color: var(--gold); }
  .files button:focus-visible, .day button:focus-visible { outline-offset: -3px; }
  .edit { display: flex; flex-direction: column; align-items: flex-start; padding: 30px clamp(18px, 2.4vw, 34px); min-height: 330px; font-family: var(--mono); }
  .edit p { display: flex; gap: 18px; margin: 0; }
  .ln { flex: none; font: 500 15px/1 var(--mono); color: #b0707d; padding-top: .8em; }
  .src { font-size: clamp(22px, 2.5vw, 34px); line-height: 1.4; }
  .tok { border-radius: .2em; padding: 0 .06em; }
  .part { color: var(--tongue); }
  .verb { color: var(--gold); }
  .cmt { font-size: 16px; line-height: 1.6; color: #d79aa6; margin-top: 10px !important; }
  .edit .cta { margin: auto 0 0 33px; min-width: 130px; min-height: 52px; background: var(--lip); color: var(--throat); }
  .out { display: flex; flex-direction: column; justify-content: flex-end; gap: 18px; padding: 30px clamp(18px, 2vw, 30px); background: var(--tongue); color: var(--throat); }
  .out p { margin: 0; }
  .mini { width: min(230px, 80%); margin: auto; }
  .ok { font-weight: 850; font-size: clamp(20px, 1.9vw, 27px); line-height: 1.15; letter-spacing: -.02em; }
  .out .ms { margin-top: 6px; font-size: 15px; line-height: 1.35; }
  .old { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 4px 20px; margin: 0; padding: 16px 22px; background: #46101c; font: 500 15px/1.5 var(--mono); }
  .old > span:first-child { color: #e2a5b0; }
  .old b { color: #ff9b8f; font-weight: 500; }
  .old b.fine { color: #ffe3e7; }

  .second { margin-top: clamp(80px, 10vw, 150px); }
  .scroll { overflow-x: auto; }
  table { width: 100%; min-width: 660px; border-collapse: collapse; font-size: clamp(16px, 1.4vw, 19px); }
  th, td { padding: 18px 20px; text-align: left; vertical-align: top; }
  tbody tr { border-top: 2px solid var(--throat); }
  tbody th { padding-left: 0; font-weight: 550; }
  thead th { font-weight: 850; }
  .us { font-weight: 800; }
  td.us, th.us { background: var(--tongue); }
  thead .us { border-radius: 18px 18px 0 0; }
  tbody tr:last-child .us { border-radius: 0 0 18px 18px; }

  /* the statement */
  h2.small { font-size: clamp(20px, 2vw, 28px); letter-spacing: -.02em; margin-bottom: 1em; }
  .say { margin: 0 0 clamp(28px, 4vw, 48px); min-height: 5.1em; font-weight: 850; font-stretch: 110%; font-size: clamp(31px, 5.6vw, 84px); line-height: 1.14; letter-spacing: -.035em; }
  @media (prefers-reduced-motion: no-preference) {
    .say .slot, .price b { animation: pop .35s var(--ease-spring); }
  }
  @keyframes pop { from { background-color: var(--tooth); opacity: .3; } }

  /* uptime */
  .day { display: flex; height: clamp(96px, 14vw, 190px); touch-action: pan-y; }
  .day button { flex: 1; padding: 0; border: 0; border-right: 2px solid var(--throat); background: var(--tongue); cursor: pointer; transform-origin: 50% 100%; transition: transform .2s; }
  .day .down { background: var(--lip); transform: scaleY(.42); }
  .day button[aria-pressed="true"] { background: var(--gold); }
  .log { margin: 20px 0 0; font-size: clamp(19px, 2vw, 26px); font-weight: 550; }
  .log b { color: var(--gold); margin-right: 8px; font-variant-numeric: tabular-nums; }

  /* quotes */
  .quotes { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: clamp(40px, 5vw, 72px) 24px; margin-top: 20px; }
  figure { margin: 0; }
  .q0 { grid-column: 1 / 11; } .q1 { grid-column: 1 / 7; } .q2 { grid-column: 8 / 13; }
  figure blockquote { margin: 0 0 18px; font-weight: 750; font-size: clamp(22px, 2.3vw, 33px); line-height: 1.2; letter-spacing: -.02em; }
  .q0 blockquote { font-size: clamp(30px, 4.8vw, 70px); line-height: 1.05; letter-spacing: -.04em; font-weight: 850; }
  figcaption { display: flex; align-items: center; gap: 14px; }
  figcaption :global(.sh) { font-size: 38px; line-height: 1.2; color: var(--lip); }

  /* pricing */
  .toggle { display: inline-flex; margin: 0 0 clamp(24px, 3vw, 44px); padding: 5px; border-radius: 30px; background: var(--throat); }
  .toggle button { min-height: 44px; padding: 0 20px; border: 0; border-radius: 22px; background: none; color: var(--tongue); font-weight: 700; font-size: 16px; cursor: pointer; }
  .toggle button[aria-pressed="true"] { background: var(--tongue); color: var(--throat); }
  .toggle button:focus-visible { outline-color: var(--gold); }
  .plans { list-style: none; margin: 0; padding: 0; }
  .plans li { display: grid; grid-template-columns: 1.1fr 1.3fr 1.7fr auto; align-items: center; gap: 10px 32px; padding: 14px 0; border-top: 3px solid var(--throat); }
  h3 { margin: 0; font-size: clamp(22px, 2.1vw, 30px); letter-spacing: -.03em; }
  .plans p { margin: 0; }
  .price { display: flex; align-items: center; gap: 14px; font-size: 16px; line-height: 1.25; }
  .price b { flex: none; font-weight: 900; font-stretch: 125%; font-size: clamp(84px, 10vw, 148px); line-height: 1; letter-spacing: -.05em; }
  .price span { max-width: 9em; }
  .go { font-weight: 750; padding: 12px 0; }

  .end { padding: 34px 0 calc(34px + env(safe-area-inset-bottom, 0px)); background: var(--throat); color: #ffe3e7; --blue: var(--gold); }
  .end p { margin: 0; max-width: 70ch; font-size: 15px; }

  @media (max-width: 1000px) {
    .ide { grid-template-columns: minmax(0, 1fr); }
    .files { flex-direction: row; overflow-x: auto; padding: 0; }
    .files button { flex: none; padding: 16px; }
    .edit { min-height: 290px; }
    .out { flex-direction: row; align-items: center; justify-content: flex-start; min-height: 132px; }
    .mini { width: 110px; flex: none; margin: 0; }
    .plans li { grid-template-columns: 1fr 1fr; padding: 20px 0; }
  }
  @media (max-width: 720px) {
    .far { display: none; }
    .top nav { font-size: 15px; }
    h1 span { display: inline; }
    h1 { font-size: clamp(40px, min(13vw, 8.4vh), 84px); }
    .lab { grid-template-columns: minmax(0, 1fr); }
    .tests { flex-direction: row; flex-wrap: wrap; gap: 0 20px; }
    .tests button { width: auto; font-size: 17px; }
    .tests button[aria-pressed="true"] { padding-left: 0; box-shadow: inset 0 -3px var(--gold); }
    .q0, .q1, .q2 { grid-column: 1 / -1; }
    .cmd { min-width: 0; }
    .plans .what { grid-column: 1 / -1; }
    .day button { border-right-width: 1px; }
  }
  @media (max-width: 480px) {
    .acts :global(.cta), .cmd { min-height: 52px; padding-inline: 20px; font-size: 16px; }
    .cmd { width: 190px; }
  }
</style>
