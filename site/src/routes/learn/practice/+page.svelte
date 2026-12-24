<script>
  /* Practice across lessons: the word cards that are due, and a mix of sentences to build and write. */
  import { onMount, tick } from 'svelte';
  import PageHead from '#lib/components/PageHead.svelte';
  import Practice from '#lib/components/learn/Practice.svelte';
  import { convert } from '#lib/shibo.js';
  import { isDue, BOX_DAYS } from '#lib/practice.js';
  import { link, calm } from '#lib/site.js';
  import { progress, load, gradeCard } from '#lib/progress.svelte.js';

  let { data } = $props();
  onMount(load);

  const known = $derived(data.lessons.filter((l) => progress.done[l.id]));
  const deck = $derived(known.flatMap((l) => l.words));
  const due = $derived(deck.filter((w) => isDue(progress.cards[w.word])));

  // ---------- word cards
  const RUN = 15;
  let hand = $state([]);          // the cards of this run, first one on top
  let flipped = $state(false);
  let leaving = $state('');       // 'yes' | 'no' while the card flies to its pile
  let seen = $state(0), right = $state(0), total = $state(0);
  let phase = $state('idle');     // idle | cards | cardsdone | sentences | sentencesdone
  let cardBtn = $state();

  const mix = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

  // new words are met Ringa first; from the second box on you have to produce the Ringa yourself
  const side = (w) => ((progress.cards[w.word]?.b ?? 0) % 2 ? 'en' : 'ri');
  function deal(list) {
    hand = mix(list).slice(0, RUN).map((w) => ({ ...w, ask: side(w) }));
    total = hand.length; seen = 0; right = 0; flipped = false; leaving = '';
    phase = 'cards';
    tick().then(() => { cardBtn?.focus({ preventScroll: true }); cardBtn?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); });
  }
  const card = $derived(hand[0]);
  async function answer(yes) {
    if (!flipped || leaving) return;
    leaving = yes ? 'yes' : 'no';
    const c = card, again = c.again;
    if (!again) { gradeCard(c.word, yes); seen++; if (yes) right++; }
    await new Promise((r) => setTimeout(r, calm() ? 0 : 280));
    flipped = false; leaving = '';
    hand = yes ? hand.slice(1) : [...hand.slice(1), { ...c, again: true }];
    if (!hand.length) phase = 'cardsdone';
    await tick();
    cardBtn?.focus({ preventScroll: true });
  }
  function onkeydown(e) {
    if (phase !== 'cards' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '1') answer(false);
    if (e.key === '2') answer(true);
  }

  // ---------- the piles: how many words wait in each box
  const NAMES = ['today', '1 day', '3 days', '1 week', '2 weeks', '1 month'];
  const piles = $derived(BOX_DAYS.map((_, b) => deck.filter((w) => (progress.cards[w.word]?.b ?? 0) === b).length));
  const nextDue = $derived.by(() => {
    const t = Math.min(...deck.map((w) => progress.cards[w.word]?.due ?? Infinity));
    const d = Math.max(1, Math.round((t - Date.now()) / 86400000));
    return d === 1 ? 'tomorrow' : `in ${d} days`;
  });

  // ---------- sentences
  let items = $state([]), run = $state(0), score = $state(null);
  function sentences() {
    const pool = known.flatMap((l) => l.sentences);
    const missed = mix(pool.filter((x) => progress.missed[x.ri]));
    const rest = mix(pool.filter((x) => !progress.missed[x.ri]));
    const seen = new Set();
    items = [...missed.slice(0, 5), ...rest].filter((x) => !seen.has(x.ri) && seen.add(x.ri)).slice(0, 8);
    run++; phase = 'sentences';
  }
</script>

<svelte:window {onkeydown} />

<svelte:head>
  <title>Practise · Learn Ringa</title>
  <meta name="description" content="Review the Ringa words you have learned, just before you would forget them, and build sentences from every lesson you have finished." />
</svelte:head>

<div class="wrap crumb"><a href={link('/learn')}>← All lessons</a></div>
<PageHead title="Practise" shibo="purobe">
  Words come back just before you would forget them. Get one right and it stays away longer each time. For the whole dictionary there is an <a href="{link('/downloads')}#flashcards">Anki deck</a>.
</PageHead>

<div class="wrap">
  {#if progress.ready && !known.length}
    <div class="empty">
      <h2>Your pile is still empty</h2>
      <p>Finish a lesson and its words land here.</p>
      <a class="btn" href={link('/learn/sounds')}>Start lesson 1</a>
    </div>
  {:else}
    <div class="cols">
      <section aria-labelledby="cards">
        <h2 id="cards">Words</h2>
        {#if phase === 'cards' && card}
          <p class="count">{Math.min(seen + 1, total)} of {total}{#if card.again}, once more{/if}</p>
          <div class="table">
            {#if hand.length > 1}<span class="under" aria-hidden="true"></span>{/if}
            {#key card}
              <button class="card {leaving}" class:flipped bind:this={cardBtn} onclick={() => (flipped = !flipped)} aria-label={flipped ? `${card.word}: ${card.en.replace(/<[^>]+>/g, '')}` : card.ask === 'ri' ? `${card.word}. What does it mean?` : `${card.en.replace(/<[^>]+>/g, '')}. What is it in Ringa?`}>
                <span class="in">
                  <span class="face front" data-flipside={flipped || undefined}>
                    {#if card.ask === 'ri'}<span class="sh">{convert(card.word)}</span><b lang="art">{card.word}</b>{:else}<b class="long">{@html card.en}</b><small>in Ringa?</small>{/if}
                  </span>
                  <span class="face back" data-flipside={!flipped || undefined}>
                    {#if card.ask === 'ri'}<b class="long">{@html card.en}</b>{:else}<span class="sh">{convert(card.word)}</span><b lang="art">{card.word}</b>{/if}
                    <small class="from">{@html card.from}</small>
                  </span>
                </span>
              </button>
            {/key}
          </div>
          <div class="ctl">
            {#if flipped}
              <button class="btn pink" onclick={() => answer(false)}>Not yet</button>
              <button class="btn" onclick={() => answer(true)}>I knew it</button>
            {:else}
              <button class="btn ghost" onclick={() => (flipped = true)}>Turn the card</button>
            {/if}
          </div>
        {:else}
          <p>{#if phase === 'cardsdone'}<b>Done. You knew {right} of {total}.</b> {/if}
            {#if due.length}{due.length} {due.length === 1 ? 'word is' : 'words are'} waiting.{:else if deck.length}Nothing is due now. The next word comes back {nextDue}.{/if}</p>
          {#if due.length}<button class="btn" onclick={() => deal(due)}>{phase === 'cardsdone' ? 'Another round' : `Review ${Math.min(RUN, due.length)} words`}</button>
          {:else if deck.length}<button class="btn ghost" onclick={() => deal(deck)}>Practise anyway</button>{/if}
        {/if}
      </section>

      <section class="piles" aria-label="When your words come back">
        <h3>When they come back</h3>
        <ol>
          {#each piles as n, b}
            <li>
              <span class="n">{n}</span>
              <span class="st" style="--h:{Math.min(n, 60)}"></span>
              <small>{NAMES[b]}</small>
            </li>
          {/each}
        </ol>
      </section>
    </div>

    <section class="sent" aria-labelledby="sent">
      <h2 id="sent">Sentences</h2>
      {#if phase === 'sentences'}
        {#key run}<Practice {items} ondone={(s) => { score = s; phase = 'sentencesdone'; }} />{/key}
      {:else}
        <p>{#if phase === 'sentencesdone'}<b>{score.first} of {score.total} right the first time.</b>{:else}Eight sentences from the lessons you have finished. The ones you missed before come first.{/if}</p>
        <button class="btn" onclick={sentences}>{phase === 'sentencesdone' ? 'Eight more' : 'Mix me eight sentences'}</button>
      {/if}
    </section>
  {/if}
</div>

<style>
  .crumb { padding-top: 26px; margin-bottom: -14px; font-weight: 700; font-size: 15px; }
  .empty { max-width: 560px; }
  .cols { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 40px clamp(28px, 6vw, 90px); align-items: start; }
  .count { margin: 0 0 12px; font: 500 14px var(--mono); color: var(--muted); }
  .table { position: relative; width: min(100%, 400px); height: 264px; }
  .under { position: absolute; inset: 0; border-radius: 14px; background: var(--faint); box-shadow: inset 0 0 0 2px var(--line); transform: translate(6px, 6px) rotate(2deg); }
  .card { position: absolute; inset: 0; width: 100%; padding: 0; border: 0; background: none; cursor: pointer; perspective: 1100px; animation: deal .35s var(--ease-out); transition: transform .28s ease-in, opacity .28s; }
  @keyframes deal { from { transform: translate(6px, 6px) rotate(2deg); } }
  .card.yes { transform: translateX(60%) rotate(14deg); opacity: 0; }
  .card.no { transform: translateX(-60%) rotate(-14deg); opacity: 0; }
  .in { position: relative; display: block; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .55s var(--ease-spring); }
  .flipped .in { transform: rotateY(180deg); }
  .face { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 18px; border-radius: 14px; text-align: center; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
  .front { background: var(--sheet); box-shadow: inset 0 0 0 2px var(--ink); }
  .back { background: var(--yellow); color: var(--on-yellow); transform: rotateY(180deg); }
  .face .sh { font-size: 60px; line-height: 1.15; color: var(--blue); }
  .back .sh { color: var(--on-yellow); }
  .face b { font: 400 34px/1.15 var(--display); }
  .face .long { font-size: 28px; text-wrap: balance; }
  .face small { font-size: 14px; line-height: 1.4; color: var(--muted); }
  .back small { color: var(--on-yellow); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; }
  .ctl { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 22px; }

  .piles h3 { margin-bottom: 14px; }
  .piles ol { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; align-items: end; list-style: none; margin: 0; padding: 0; }
  .piles li { display: flex; flex-direction: column; justify-content: flex-end; text-align: center; }
  .n { font: 400 20px/1.3 var(--display); }
  /* a pile of cards seen from the side: one line per word */
  .st { display: block; height: calc(var(--h) * 4px + 3px); border-radius: 3px; background: repeating-linear-gradient(to top, var(--ink) 0 2px, var(--yellow) 2px 4px); transition: height .7s var(--ease-spring); }
  .piles small { margin-top: 6px; font-size: 13px; line-height: 1.25; color: var(--muted); }
  .sent { margin-top: clamp(44px, 6vw, 76px); }

  @media (max-width: 760px) { .cols { grid-template-columns: minmax(0, 1fr); } }
</style>
