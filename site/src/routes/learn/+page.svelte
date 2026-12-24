<script>
  /* The course map: a stamp card with one space per lesson, what to do next, and the review pile. */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import PageHead from '#lib/components/PageHead.svelte';
  import Stamp from '#lib/components/learn/Stamp.svelte';
  import { convert } from '#lib/shibo.js';
  import { isDue } from '#lib/practice.js';
  import { link } from '#lib/site.js';
  import { progress, load, reset } from '#lib/progress.svelte.js';

  let { data } = $props();
  const lessons = $derived(data.lessons);
  let just = $state('');           // the lesson stamped a moment ago: its stamp thumps down
  let asking = $state(false);

  // links from before the course had one page per lesson
  const OLD = ['sounds', 'word-order', 'topic', 'tense', 'not', 'describing', 'people', 'where', 'questions', 'the-one-that'];

  onMount(() => {
    const m = location.hash.match(/^#l(\d+)$/);
    if (m && OLD[m[1] - 1]) { goto(link('/learn/' + OLD[m[1] - 1]), { replaceState: true }); return; }
    load();
    try { just = sessionStorage.getItem('ringa-just') || ''; sessionStorage.removeItem('ringa-just'); } catch {}
  });

  const doneN = $derived(lessons.filter((l) => progress.done[l.id]).length);
  const next = $derived(lessons.find((l) => !progress.done[l.id]));
  const deck = $derived(lessons.filter((l) => progress.done[l.id]).flatMap((l) => l.words));
  const due = $derived(deck.filter((w) => isDue(progress.cards[w])));
  const top = $derived((due.length ? due : deck.length ? deck : ['hayo', 'kato', 'vata']).slice(0, 3));
  const tilt = (n) => [-9, 5, -4, 11, -12, 7][n % 6];
</script>

<svelte:head>
  <title>Learn Ringa · a free course in {lessons.length} short lessons</title>
  <meta name="description" content="Learn Ringa from zero in {lessons.length} short lessons: build sentences, get your answers checked, and review the words you know." />
</svelte:head>

<PageHead title="Learn Ringa" shibo="apuna">
  {lessons.length} short lessons, from the first sounds to whole stories. Each one teaches about ten words and lets you build your own sentences with them.
</PageHead>

<div class="wrap now">
  <section class="next">
    {#if next}
      <p class="where">{doneN ? `${doneN} of ${lessons.length} lessons stamped` : 'Start here'}</p>
      <h2>{next.number}. {next.title}</h2>
      <p>You will be able to {next.can}.</p>
      <a class="btn" href={link('/learn/' + next.id)}>{doneN ? 'Go on' : 'Start'} with lesson {next.number}</a>
    {:else}
      <p class="where">All {lessons.length} lessons stamped</p>
      <h2>You finished the course</h2>
      <p>Keep your words fresh with the review pile, and read as much as you can.</p>
      <a class="btn" href={link('/texts')}>Read the texts</a>
    {/if}
  </section>

  <a class="pile" href={link('/learn/practice')}>
    <span class="stack" aria-hidden="true">
      {#each top as w, i (w)}<span class="pc" style="--i:{i}"><span class="sh">{convert(w)}</span></span>{/each}
    </span>
    <span class="pt">
      <b>Review pile</b>
      <span>{!deck.length ? 'Words land here when you finish a lesson.' : due.length ? `${due.length} ${due.length === 1 ? 'word is' : 'words are'} waiting for you.` : 'Nothing due today. You can still practise.'}</span>
    </span>
  </a>
</div>

<div class="wrap">
  <div class="sheet">
    {#each data.parts as p}
      <section class="part ink{p.number}">
        <header><h2>{p.title}</h2><p>{p.about}</p></header>
        <ol start={lessons.find((l) => l.part === p.number).number}>
          {#each lessons.filter((l) => l.part === p.number) as l (l.id)}
            <li class:up={progress.ready && next?.id === l.id} class:stamped={!!progress.done[l.id]}>
              <a href={link('/learn/' + l.id)}>
                <Stamp word={l.stamp} ink={p.number} done={!!progress.done[l.id]} fresh={just === l.id} tilt={tilt(l.number)} />
                <span class="no" aria-hidden="true">{l.number}</span>
                <span class="t">{l.title}{#if progress.done[l.id]}<span class="visually-hidden"> (done)</span>{/if}</span>
              </a>
            </li>
          {/each}
        </ol>
      </section>
    {/each}
  </div>

  <p class="keep muted">
    Your stamps and words are saved in this browser only.
    {#if asking}
      <span class="ask">Erase them all? <button class="chip" onclick={() => { reset(); asking = false; }}>Erase</button> <button class="chip" onclick={() => (asking = false)}>Keep them</button></span>
    {:else if doneN || Object.keys(progress.cards).length}
      <button class="plain" onclick={() => (asking = true)}>Start over</button>
    {/if}
  </p>
</div>

<style>
  .now { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 28px clamp(28px, 5vw, 72px); align-items: center; margin-bottom: clamp(32px, 5vw, 60px); }
  .next h2 { margin-bottom: .3em; }
  .next p { max-width: 48ch; }
  .where { margin: 0 0 4px; font-weight: 700; color: var(--pink); }

  .pile { display: flex; align-items: center; gap: 26px; color: var(--ink); text-decoration: none; }
  .stack { position: relative; flex: none; width: 104px; height: 128px; }
  .pc { position: absolute; inset: 0; z-index: calc(3 - var(--i)); display: grid; place-items: center; border-radius: 10px; background: var(--sheet); box-shadow: inset 0 0 0 2px var(--ink); transform: translate(calc(var(--i) * 7px), calc(var(--i) * -4px)) rotate(calc(var(--i) * 5deg - 5deg)); transition: transform .4s var(--ease-spring); }
  .pc:first-child { background: var(--yellow); }
  .pc .sh { font-size: 30px; line-height: 1; color: var(--blue); }
  .pc:first-child .sh { color: var(--on-yellow); }
  .pc:not(:first-child) .sh { visibility: hidden; }
  .pile:hover .pc { transform: translate(calc(var(--i) * 16px), calc(var(--i) * -7px)) rotate(calc(var(--i) * 10deg - 8deg)); }
  .pt b { display: block; font: 400 24px/1.2 var(--display); }
  .pt span { color: var(--muted); }
  .pile:hover .pt b { text-decoration: underline; text-decoration-color: var(--pink-ink); text-decoration-thickness: 4px; text-underline-offset: 5px; }

  /* one printed card, perforated between the spaces */
  .sheet { background: var(--sheet); border-radius: 20px 7px 22px 9px; padding: 0 clamp(16px, 2.6vw, 32px); }
  .part { --c: var(--blue); display: grid; grid-template-columns: minmax(0, 190px) minmax(0, 1fr); gap: 0 28px; padding: 26px 0; border-bottom: 3px dashed var(--line); }
  .part:last-child { border-bottom: 0; }
  .ink2 { --c: var(--pink); } .ink3 { --c: var(--green); } .ink4 { --c: var(--ink); }
  .part h2 { font-size: 27px; color: var(--c); margin-bottom: .3em; }
  .part header p { margin: 0; font-size: 15px; line-height: 1.5; color: var(--muted); }
  .part ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .part li { border-left: 2px dashed var(--line); }
  .part a { position: relative; display: flex; flex-direction: column; align-items: center; gap: 12px; height: 100%; padding: 6px 8px; color: var(--ink); text-align: center; text-decoration: none; --stamp: 92px; }
  .no { position: absolute; top: 6px; left: 50%; display: grid; place-items: center; width: 92px; height: 92px; margin-left: -46px; font: 400 32px/1 var(--display); color: var(--muted); transition: color .2s, transform .3s var(--ease-spring); }
  .stamped .no { display: none; }
  .t { font-weight: 700; font-size: 15px; line-height: 1.3; text-wrap: balance; }
  .part a:hover .no { color: var(--c); transform: scale(1.2) rotate(-6deg); }
  .part a:hover .t { text-decoration: underline; text-decoration-color: var(--c); text-decoration-thickness: 3px; text-underline-offset: 4px; }
  .up .no { color: var(--on-yellow); }
  .up :global(.stamp:not(.done)) { background: var(--yellow); border-color: transparent; }

  .keep { margin: 18px 0 0; font-size: 15px; }
  .plain { border: 0; padding: 0; background: none; color: var(--blue); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .ask { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; }

  @media (max-width: 1080px) {
    .part { grid-template-columns: minmax(0, 1fr); gap: 18px; }
    .part li:first-child { border-left: 0; }
  }
  @media (max-width: 760px) {
    .now { grid-template-columns: minmax(0, 1fr); }
    .part ol { grid-template-columns: minmax(0, 1fr); }
    .part li { border-left: 0; border-top: 2px dashed var(--line); }
    .part a { flex-direction: row; gap: 18px; padding: 10px 0; text-align: left; --stamp: 64px; }
    .no { top: 10px; left: 0; width: 64px; height: 64px; margin: 0; font-size: 24px; }
    .t { font-size: 17px; }
  }
</style>
