<script>
  /* The word of the day: a leaf of a tear-off calendar. The word is chosen in the browser, from the
     visitor's own date (#lib/word-of-day.js), so the page holds its place until then. */
  import { onMount } from 'svelte';
  import { convert } from '#lib/shibo.js';
  import { link } from '#lib/site.js';
  import { loadWord, wordRoute } from '#lib/words.js';
  import { dayNumber, wordsUntil } from '#lib/word-of-day.js';

  let now = $state(null);
  let word = $state(null);
  let before = $state([]);
  const ex = $derived(word?.ex.find((e) => e.e.length < 90));
  const name = (d, o) => d.toLocaleDateString('en', o);

  async function turn() {
    const today = new Date();
    if (now && dayNumber(now) === dayNumber(today)) return;
    const list = (await import('#lib/generated/daily.json')).default;
    const words = wordsUntil(list, dayNumber(today));
    word = await loadWord(words.at(-1));
    before = words.slice(-4, -1).reverse().map((w, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i - 1);
      return { w, day: i ? name(d, { weekday: 'long' }) : 'Yesterday' };
    });
    now = today;
  }
  onMount(() => {
    turn();
    const back = () => document.visibilityState === 'visible' && turn();     // a tab left open overnight
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  });
</script>

<section class="wod" aria-labelledby="wod">
  <div class="wrap">
    <h2 id="wod">Word of the day</h2>
    <div class="row">
      {#if word}
        {#key word.w}
          <p class="leaf"><span class="month">{name(now, { month: 'long' })}</span><b>{now.getDate()}</b><span>{name(now, { weekday: 'long' })}</span></p>
          <a class="main" href={link(wordRoute(word.w))}>
            <span class="sh brush" aria-hidden="true">{convert(word.w)}</span>
            <span class="w">{word.w}</span>
            <span class="m">{@html word.s.map((s) => s.m).join(' / ')}</span>
          </a>
          <div class="side">
            {#if ex}
              <p><b>{ex.r}</b><br />{ex.e}</p>
            {:else if word.s[0].ety.length}
              <p>From {#each word.s[0].ety.slice(0, 3) as [langs, form], i}{i ? ', ' : ''}{langs[0]} <b class="form">{@html form}</b>{/each}</p>
            {/if}
            {#if before.length}
              <p class="before">{#each before as b, i}{i ? ' · ' : ''}{b.day}: <a href={link(wordRoute(b.w))}>{b.w}</a>{/each}</p>
            {/if}
          </div>
        {/key}
      {:else}
        <noscript><p>The word of the day needs JavaScript. <a href={link('/dictionary')}>The dictionary</a> has all the words.</p></noscript>
      {/if}
    </div>
  </div>
</section>

<style>
  .wod { padding: clamp(24px, 4vw, 48px) 0; background: var(--yellow-tint); }
  h2 { font-size: clamp(24px, 3vw, 34px); margin-bottom: .6em; }
  .row { display: grid; grid-template-columns: auto minmax(0, 1.1fr) minmax(0, 1fr); gap: 20px clamp(24px, 4vw, 56px); align-items: center; min-height: 172px; }
  .leaf { position: relative; display: grid; justify-items: center; width: 132px; margin: 0; padding: 0 0 12px; background: var(--sheet); border-radius: 4px 4px 14px 4px; transform: rotate(-3deg); font: 500 14px/1.3 var(--text); }
  .leaf .month { width: 100%; padding: 6px 0; border-radius: 4px 4px 0 0; background: var(--pink-ink); color: #1d1a3a; text-align: center; font-weight: 700; }
  .leaf b { font: 400 68px/1.15 var(--display); }
  .main { display: grid; justify-items: start; color: var(--ink); text-decoration: none; }
  .main .sh { font-size: clamp(46px, 6vw, 72px); line-height: 1.15; color: var(--blue); transition: transform .4s var(--ease-spring); transform-origin: left; }
  .main:hover .sh { transform: rotate(-2deg) scale(1.05); }
  .w { font: 400 clamp(30px, 3.6vw, 42px)/1.15 var(--display); text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 5px; text-decoration-color: var(--pink-ink); }
  .m { margin-top: 8px; font-weight: 700; }
  .side p { margin: 0 0 10px; }
  .side .form :global(i) { font-style: normal; }
  .before { font-size: 15px; color: var(--muted); }
  @media (prefers-reduced-motion: no-preference) { .leaf { animation: leaf .6s var(--ease-spring) both; transform-origin: 50% 0; } }
  @keyframes leaf { from { transform: rotate(9deg) translateY(-16px); opacity: 0; } }
  @media (max-width: 860px) {
    .row { grid-template-columns: auto minmax(0, 1fr); min-height: 270px; }
    .side { grid-column: 1 / -1; }
  }
  @media (max-width: 460px) {
    .leaf { width: 96px; }
    .leaf b { font-size: 48px; }
    .row { gap: 18px; }
  }
</style>
