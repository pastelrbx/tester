<script>
  import { onMount, tick } from 'svelte';
  import PageHead from '#lib/components/PageHead.svelte';
  import Sh from '#lib/components/Sh.svelte';
  import Gloss from '#lib/components/Gloss.svelte';
  import Practice from '#lib/components/learn/Practice.svelte';
  import Say from '#lib/components/Say.svelte';
  import { LEVELS } from '#lib/texts.js';
  import Stamp from '#lib/components/learn/Stamp.svelte';
  import { convert } from '#lib/shibo.js';
  import { link } from '#lib/site.js';
  import { progress, load, finishLesson } from '#lib/progress.svelte.js';

  let { data } = $props();
  const L = $derived(data.lesson);
  const cards = $derived(L.words.filter((w) => w.card).length);

  let run = $state(0);
  let score = $state(null);         // { id, total, first } once a lesson's practice is finished
  let hideEn = $state(false);
  let end = $state();
  let wordsH = $state(0), winH = $state(0);     // a long word list sticks by its lower edge, so all of it can be read

  onMount(load);
  async function ondone(s) {
    const fresh = !progress.done[L.id];
    score = { id: L.id, ...s };
    finishLesson(L.id);
    if (fresh) try { sessionStorage.setItem('ringa-just', L.id); } catch {}
    await tick();
    end?.focus({ preventScroll: true });
    end?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
</script>

<svelte:window bind:innerHeight={winH} />

<svelte:head>
  <title>{L.title} · Lesson {L.number} · Learn Ringa</title>
  <meta name="description" content="Ringa lesson {L.number}: {L.title}. After it you can {L.can}." />
</svelte:head>

<div class="wrap crumb">
  <a href={link('/learn')}>← All lessons</a>
  <span>Lesson {L.number} of {data.total}, {data.part.title}</span>
</div>
{#key L.id}
<PageHead title={L.title} shibo={L.stamp}>After this lesson you can {L.can}.</PageHead>

<div class="wrap cols">
  <aside class="words" aria-labelledby="words" bind:clientHeight={wordsH} style:top="{Math.min(18, winH - wordsH - 18)}px">
    <h2 id="words">New words</h2>
    <ul>
      {#each L.words as w}
        <li><details>
          <summary><b lang="art">{w.word}</b><Sh text={w.word} /><span class="en">{@html w.en}</span></summary>
          <div class="from"><Say text={w.word} class="hear" /><span>{@html w.from || ''}</span></div>
        </details></li>
      {/each}
    </ul>
    <p class="muted tapnote">Tap a word to hear it and see where it comes from.</p>
  </aside>

  <div class="body">
    {#each L.body as b}
      {#if b.p}
        <p class="text">{@html b.p}</p>
      {:else if b.ri}
        <figure class="ex">
          <Say text={b.ri} class="hear" />
          <p class="sh" aria-hidden="true">{convert(b.ri)}</p>
          <Gloss g={b.g} />
          <figcaption>{b.en}</figcaption>
        </figure>
      {:else if b.tip}
        <div class="tip"><b>{b.tip}</b>{@html b.text}</div>
      {:else if b.say}
        <div class="saybox" lang="art">
          {#each b.say as row}<p>{#each row.split(' ') as s}<span>{s}<Sh text={s} /></span>{/each}</p>{/each}
        </div>
      {:else if b.table}
        <div class="table-wrap"><table class="table">
          {#if b.table.some(Boolean)}<thead><tr>{#each b.table as h}<th>{h}</th>{/each}</tr></thead>{/if}
          <tbody>{#each b.rows as r}<tr>{#each r as c}<td>{@html c}</td>{/each}</tr>{/each}</tbody>
        </table></div>
      {:else if b.talk}
        <section class="talk" class:hide={hideEn}>
          <header><h2>{b.talk}</h2><button class="chip" aria-pressed={hideEn} onclick={() => (hideEn = !hideEn)}>Hide English</button></header>
          {#each b.lines as l}
            <div class="turn" class:story={!l.who}>
              {#if l.who}<span class="who">{l.who}</span>{/if}
              <div><p class="ri" lang="art">{l.ri}</p><p class="tr"><span>{l.en}</span></p></div>
              <Say text={l.ri} class="hear" />
            </div>
          {/each}
        </section>
      {/if}
    {/each}
  </div>
</div>

<section class="wrap practice" aria-labelledby="practice">
  <h2 id="practice">Your turn</h2>
  {#if score?.id === L.id}
    <div class="end" bind:this={end} tabindex="-1">
      <Stamp word={L.stamp} ink={L.part} fresh />
      <div>
        <h3>Lesson {L.number} stamped</h3>
        <p>{score.first === score.total ? `All ${score.total} right the first time.` : `${score.first} of ${score.total} right the first time, and the rest after another go.`}
          {cards} words from this lesson are now in your <a href={link('/learn/practice')}>review pile</a>.</p>
        <div class="go">
          {#if data.next}<a class="btn" href={link('/learn/' + data.next.id)}>Lesson {data.next.number}: {data.next.title}</a>
          {:else}<a class="btn" href={link('/texts')}>Read the texts</a>{/if}
          <button class="chip" onclick={() => { score = null; run++; }}>Practise again</button>
          {#if data.next}<a href="{link('/texts')}#level-{L.part}">Read: {LEVELS[L.part - 1][1]}</a>{/if}
        </div>
      </div>
    </div>
  {:else}
    {#key run}<Practice items={L.practice} {ondone} />{/key}
  {/if}
</section>

<nav class="wrap around" aria-label="Lessons before and after">
  {#if data.prev}<a href={link('/learn/' + data.prev.id)}><small>← Lesson {data.prev.number}</small>{data.prev.title}</a>{/if}
  {#if data.next}<a class="n" href={link('/learn/' + data.next.id)}><small>Lesson {data.next.number} →</small>{data.next.title}</a>{/if}
</nav>
{/key}

<style>
  .crumb { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 20px; padding-top: 26px; margin-bottom: -14px; font-weight: 700; font-size: 15px; }
  .crumb span { color: var(--muted); }

  .cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(250px, 320px); gap: clamp(28px, 5vw, 72px); align-items: start; }
  .words { grid-column: 2; grid-row: 1; position: sticky; }
  .words h2, .talk h2 { font-size: 24px; }
  .words ul { list-style: none; margin: 0; padding: 0; border-top: 3px solid var(--ink); }
  .words li { border-bottom: 2px dashed var(--line); }
  .words summary { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 12px; align-items: baseline; padding: 7px 0; cursor: pointer; list-style: none; line-height: 1.35; }
  .words summary::-webkit-details-marker { display: none; }
  .words summary:hover b { text-decoration: underline; text-decoration-color: var(--pink-ink); text-decoration-thickness: 3px; text-underline-offset: 3px; }
  .words summary :global(.sh) { font-size: 24px; line-height: 1.2; color: var(--blue); }
  .words .en { grid-column: 1 / -1; font-size: 15px; color: var(--muted); }
  .from { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; padding: 6px 10px; border-radius: 4px 10px 4px 10px; background: var(--blue-tint); font-size: 14px; line-height: 1.5; overflow-wrap: anywhere; }
  .tapnote { margin: 10px 0 0; font-size: 14px; }

  .body { grid-column: 1; grid-row: 1; }
  .text { max-width: 66ch; font-size: 18px; }
  .ex { margin: 22px 0 26px; padding: 16px clamp(16px, 2.4vw, 24px) 14px; background: var(--sheet); border-radius: 16px 5px 16px 5px; }
  .ex:nth-of-type(even) { border-radius: 5px 16px 5px 16px; }
  .ex .sh { margin: 0 0 6px; font-size: clamp(28px, 3.2vw, 36px); line-height: 1.35; color: var(--blue); overflow-wrap: anywhere; }
  .ex :global(.hear) { float: right; margin: 2px 0 6px 12px; }
  .ex :global(.ilg b) { font-size: 20px; }
  .ex figcaption { margin-top: 10px; padding-top: 8px; border-top: 2px dashed var(--line); color: var(--muted); }
  .body .tip { margin: 26px 0; font-size: 17px; }

  .saybox { margin: 22px 0; }
  .saybox p { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 8px; }
  .saybox span { display: inline-flex; align-items: center; gap: 8px; padding: 4px 12px; background: var(--sheet); border-radius: 10px; font-weight: 700; }
  .saybox :global(.sh) { padding: 0; font-size: 26px; line-height: 1.2; color: var(--blue); }

  .talk { margin: 34px 0 10px; }
  .talk header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 16px; padding-bottom: 10px; border-bottom: 3px solid var(--ink); }
  .talk h2 { margin: 0; }
  .turn { display: grid; grid-template-columns: 4.2em minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 2px dashed var(--line); }
  .turn.story { grid-template-columns: minmax(0, 1fr) auto; }
  .who { font: 500 14px/1.9 var(--mono); color: var(--pink); }
  .turn p { margin: 0; }
  .ri { font-size: 19px; font-weight: 700; line-height: 1.4; }
  .tr { color: var(--muted); }
  .tr span { transition: opacity .3s; }
  .hide .tr span { opacity: 0; }
  .hide .turn:hover .tr span { opacity: 1; }

  .practice { padding-top: clamp(40px, 6vw, 72px); }
  .end { display: flex; flex-wrap: wrap; align-items: center; gap: 24px 34px; padding: clamp(20px, 3vw, 36px); background: var(--yellow-tint); border-radius: 6px 20px 8px 18px; outline: none; --stamp: 150px; }
  .end > div { flex: 1 1 280px; }
  .end h3 { font-size: 30px; }
  .go { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; }

  .around { display: flex; justify-content: space-between; gap: 24px; padding-top: 44px; padding-bottom: 10px; }
  .around a { max-width: 46%; color: var(--ink); font: 400 20px/1.2 var(--display); text-decoration: none; }
  .around a:hover { color: var(--blue); }
  .around small { display: block; margin-bottom: 4px; font: 500 13px var(--mono); color: var(--muted); }
  .around .n { margin-left: auto; text-align: right; }

  @media (max-width: 900px) {
    .cols { grid-template-columns: minmax(0, 1fr); }
    .words, .body { grid-column: 1; grid-row: auto; }
    .words { position: static; }
    .words ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr)); gap: 0 24px; }
  }
</style>
