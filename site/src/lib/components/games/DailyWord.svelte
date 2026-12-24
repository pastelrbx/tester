<script>
  /* Voruto, the word of the day. Three beats, six tries; the head (consonant) and the stem
     (vowel) of every sign are marked on their own, because that is how a Shibo sign is built.
     Rules and word choice: #lib/games.js. */
  import { onMount } from 'svelte';
  import Sh from '#lib/components/Sh.svelte';
  import Pad from './Pad.svelte';
  import { link, strip, calm } from '#lib/site.js';
  import { BEATS, TRIES, EMPTY, NO_STATS, beats, glyph, halves, mark, solved, keyMarks, wordOfDay, dayNumber, shareText,
    record, streakNow, press, type, erase, settle, load, save } from '#lib/games.js';

  let { words, busy = false } = $props();    // busy: the sprint is using the keyboard
  const pool = $derived(words.filter((w) => w.beats.length === BEATS));
  const KEY = 'ringa-daily';
  const SAY = { hit: 'right', near: 'elsewhere', miss: 'no' };

  let day = $state(0);                       // 0 until the browser knows the date
  let practice = $state(false);
  let entry = $state.raw(null);
  let guesses = $state.raw([]);
  let hint = $state(false);
  let typing = $state.raw(EMPTY);
  let stats = $state.raw(NO_STATS);
  let note = $state('');
  let shake = $state(false);
  let fresh = $state(-1);                    // the row being uncovered right now
  let settling = $state(false);              // the last row is still uncovering
  let shared = $state('');
  let left = $state('');
  let playEl, resultEl = $state();

  const marks = $derived(entry ? guesses.map((g) => mark(g, entry.beats)) : []);
  const won = $derived(marks.length > 0 && solved(marks.at(-1)));
  const over = $derived(won || guesses.length >= TRIES);
  const keys = $derived(entry ? keyMarks(settling || fresh >= 0 ? guesses.slice(0, -1) : guesses, entry.beats) : undefined);
  const run = $derived(streakNow(stats, day));

  function rowAt(r) {
    if (r < guesses.length) return guesses[r];
    if (r > guesses.length || over) return [];
    return typing.pend ? [...typing.beats, { pend: typing.pend }] : typing.beats;
  }

  function begin() {
    practice = false; note = ''; typing = EMPTY; fresh = -1; settling = false; shared = '';
    day = dayNumber();
    const kept = load(KEY, {});
    stats = { ...NO_STATS, ...kept.stats };
    // a game already started keeps its word, even if the dictionary changed since
    const same = kept.day === day && pool.find((w) => w.word === kept.word);
    entry = same || pool.find((w) => w.word === wordOfDay(pool.map((w) => w.word), day));
    guesses = same ? kept.guesses : [];
    hint = same ? !!kept.hint : false;
  }
  function keep() {
    if (practice) return;
    // another tab may have finished this day already: count it once
    stats = load(KEY, {}).stats ?? stats;
    if (over) stats = record(stats, day, won);
    save(KEY, { day, word: entry.word, guesses, hint, stats });
  }
  function another() {
    practice = true; note = ''; typing = EMPTY; fresh = -1; hint = false; guesses = []; shared = '';
    let next;
    do next = pool[Math.floor(Math.random() * pool.length)]; while (next === entry);
    entry = next;
    playEl.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }

  function refuse(why) {
    note = why;
    shake = false;
    requestAnimationFrame(() => (shake = true));
  }
  function enter() {
    if (!entry || over) return;
    const t = settle(typing);
    if (t.beats.length < BEATS) return refuse(t.pend ? `“${t.pend}” still needs a vowel.` : `The word has ${BEATS} signs.`);
    if (guesses.some((g) => g.join() === t.beats.join())) return refuse('You tried that one already.');
    guesses = [...guesses, t.beats];
    typing = EMPTY;
    fresh = guesses.length - 1;
    keep();
    const row = fresh, finished = over;
    settling = finished;
    const spelt = pool.find((w) => w.beats.join() === t.beats.join());
    note = spelt && !finished ? `${spelt.word} is a real word: ${strip(spelt.meanings[0])}.` : '';
    setTimeout(() => {
      if (fresh === row) fresh = -1;
      if (!finished) return;
      settling = false;
      requestAnimationFrame(() => resultEl?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }));
    }, calm() ? 0 : finished && won ? 1500 : 950);
  }
  function edit(next) { if (!over && entry) { note = ''; typing = next; } }

  /* the keyboard belongs to the puzzle unless something else is being used */
  function onkeydown(e) {
    if (busy || over || !entry || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (e.target.closest?.('input, textarea, select, dialog, [role="dialog"]') || document.querySelector('dialog[open], [aria-modal="true"]')) return;
    if (e.key === 'Enter') { if (!e.target.closest?.('a, button, summary')) { e.preventDefault(); enter(); } }
    else if (e.key === 'Backspace') { e.preventDefault(); edit(erase(typing)); }
    else if (/^[a-z']$/i.test(e.key)) edit(type(typing, e.key));
  }

  function clock() {
    if (!day) return;
    // a new day: move on, unless a game is still being played
    if (!practice && dayNumber() !== day && (over || !guesses.length)) return begin();
    const now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const min = Math.ceil((next - now) / 6e4), h = Math.floor(min / 60);
    left = h ? `${h} h ${min % 60} min` : `${min} min`;
  }
  onMount(() => {
    begin(); clock();
    const t = setInterval(clock, 2e4);
    document.addEventListener('visibilitychange', clock);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', clock); };
  });

  let text = $state('');                     // shown for copying by hand when the browser blocks it
  async function share() {
    const t = shareText({ day, guesses, answer: entry.beats, hint, url: location.origin + location.pathname });
    text = '';
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(t); shared = 'Copied'; setTimeout(() => (shared = ''), 1800); } catch { text = t; }
  }
</script>

<svelte:window {onkeydown} />

<div class="daily" bind:this={playEl}>
  <div class="info">
    <h2 id="voruto">{practice ? 'Practice word' : 'Voruto, the daily word'}</h2>
    <p class="how">Guess the Ringa word. It is three Shibo signs long, and any three signs make a legal guess.</p>
    <p class="clue">
      {#if entry}
        <span>Topic: <b>{entry.topic}</b></span>
        {#if hint}<span class="means">It means <b class="hl">{strip(entry.meanings[0])}</b></span>
        {:else if !over}<button class="chip" onclick={() => { hint = true; if (guesses.length) keep(); }}>Show the meaning</button>{/if}
      {:else}<span>&nbsp;</span>{/if}
    </p>
    <div class="legend" aria-label="What the colours mean">
      <p><span class="sw"><i class="hit"></i></span> right, and in the right sign</p>
      <p><span class="sw"><i class="near"></i></span> in the word, but in another sign</p>
      <p><span class="sw"><i class="miss"></i></span> not in the word</p>
    </div>
    <details>
      <summary onclick={(e) => { if (e.detail) e.currentTarget.blur(); /* so Enter still sends the guess */ }}>How the signs are marked</summary>
      <p>A Shibo sign is a <b>head</b>, the consonant, and a <b>stem</b>, the vowel. The left half of a tile marks the head and the right half marks the stem. If <i>ka</i> is green on the left only, the sign starts with k but has another vowel.</p>
      <p>A sign with no consonant has a small ring for a head, shown as ○. The final <i>-n</i> is a sign of its own, so <i>suten</i> is su, te, n.</p>
      <p>Everyone gets the same word on the same date. A new one comes at your midnight. Showing the meaning puts a 💡 on your result and does not hurt your streak.</p>
    </details>
  </div>

  <div class="play">
    <div class="board" role="group" aria-label="Your guesses">
      {#each { length: TRIES } as _, r}
        {@const row = rowAt(r)}
        {@const now = r === guesses.length && !over}
        <div class="row" class:now class:shake={now && shake} class:fresh={fresh === r} class:hop={won && fresh === r} onanimationend={(e) => { if (e.animationName.includes('shake')) shake = false; }}>
          {#each { length: BEATS } as _, i}
            {@const b = row[i]}
            {@const m = marks[r]?.[i]}
            {#if b && b.pend}
              <div class="tile typed"><span class="lat"><i>{b.pend}</i><i>_</i></span></div>
            {:else if b}
              <div class="tile {m ? 'done' : 'typed'}" style="--i:{i}" role="img"
                aria-label={m ? (b === 'n' ? `final n: ${SAY[m[0]]}` : `${b}: ${b.length > 1 ? halves(b)[0] : 'no consonant'} ${SAY[m[0]]}, ${halves(b)[1]} ${SAY[m[1]]}`) : b}>
                {#if m}<span class="half {m[0]}"></span><span class="half right {m[1]}"></span>{/if}
                <span class="sh">{glyph(b)}</span>
                <span class="lat">{#if b === 'n'}<i class="whole">-n</i>{:else}<i>{halves(b)[0] || '○'}</i><i>{halves(b)[1]}</i>{/if}</span>
              </div>
            {:else}<div class="tile" class:next={now && i === row.length && !typing.pend}></div>{/if}
          {/each}
        </div>
      {/each}
    </div>

    <p class="note" aria-live="polite">{note}</p>

    {#if entry && over && !settling}
      <div class="result" bind:this={resultEl}>
        <div class="word">
          <Sh text={entry.word} tag="p" class="big brush" />
          <div>
            <h3>{entry.word}</h3>
            <p class="meaning">{@html entry.meanings.join(' / ')}</p>
          </div>
        </div>
        <p class="etym">{@html entry.etyms[0]}</p>
        <p class="score" aria-live="polite">
          {#if practice}{won ? `Found in ${guesses.length}.` : 'Not this time.'} Practice words do not count.
          {:else}{won ? `Found in ${guesses.length} of ${TRIES}.` : 'Not this time.'}
            {#if run > 0}<b>{run} {run === 1 ? 'day' : 'days'} in a row</b>{stats.best > run ? `, your best is ${stats.best}` : ''}.{/if}
            {stats.won} won out of {stats.played} played. Next word in {left}.{/if}
        </p>
        <div class="btns">
          {#if !practice}<button class="btn" onclick={share}>{shared || 'Share the result'}</button>{/if}
          <button class="btn ghost" onclick={another}>{practice ? 'Another word' : 'Practise with another word'}</button>
          {#if practice}<button class="btn ghost" onclick={begin}>Back to the daily word</button>{/if}
        </div>
        {#if text}<textarea class="copyme" readonly rows={guesses.length + 2} aria-label="Your result, ready to copy" onfocus={(e) => e.currentTarget.select()}>{text}</textarea>{/if}
        <p class="more"><a href="{link('/dictionary')}#{entry.word}">Look up {entry.word} in the dictionary</a></p>
      </div>
    {:else}
      <Pad onkey={(k) => edit(press(typing, k))} onback={() => edit(erase(typing))} pend={typing.pend} marks={keys}>
        <button class="btn" onclick={enter}>Guess</button>
      </Pad>
    {/if}
  </div>
</div>

<style>
  .daily { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 480px); gap: 20px clamp(28px, 6vw, 90px); align-items: start; }
  .info h2 { margin-bottom: .3em; }
  .how { max-width: 44ch; }
  .clue { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; min-height: 40px; margin: 0 0 18px; }
  .means { line-height: 1.7; }
  .legend p { display: flex; align-items: center; gap: 10px; margin: 0 0 6px; font-size: 15.5px; }
  .sw { position: relative; flex: none; width: 22px; height: 22px; border-radius: 6px; overflow: hidden; }
  .sw i { position: absolute; inset: 0; }
  details { margin-top: 18px; max-width: 52ch; }
  summary { cursor: pointer; font-weight: 700; color: var(--blue); }
  details p { margin: .7em 0 0; font-size: 15.5px; }

  /* inks: solid = right here, halftone dots = elsewhere, bare paper = no. Readable without colour too. */
  .hit { background: var(--g-hit); }
  .near { background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--g-near), #1d1a3a 26%) 1.5px, transparent 1.9px) 0 0 / 7px 7px var(--g-near); }
  .miss { background: var(--g-miss); }

  .play { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .board { --h: clamp(40px, calc((100svh - 330px) / 6), 66px); display: grid; gap: 6px; justify-content: center; }
  .row { display: grid; grid-template-columns: repeat(3, clamp(76px, calc(var(--h) * 1.55), 104px)); gap: 6px; }
  .tile { position: relative; isolation: isolate; display: grid; grid-template-rows: minmax(0, 1fr) auto; height: var(--h); border-radius: 12px 4px 12px 4px; overflow: hidden; box-shadow: inset 0 0 0 2px var(--line); }
  .tile:nth-child(even) { border-radius: 4px 12px 4px 12px; }
  .tile.next { box-shadow: inset 0 0 0 2.5px var(--blue); }
  .tile.typed { box-shadow: inset 0 0 0 2.5px var(--ink); background: var(--sheet); }
  .tile .sh { align-self: center; text-align: center; font-size: calc(var(--h) * .52); line-height: 1; transform: translateY(.16em); color: var(--blue); }
  .tile .lat { display: grid; grid-template-columns: 1fr 1fr; font: 700 clamp(12px, calc(var(--h) * .22), 14px)/1.25 var(--mono); padding-bottom: 3px; }
  .tile .lat i { font-style: normal; text-align: center; }
  .tile .whole { grid-column: 1 / -1; }
  .tile.typed .lat:only-child { grid-row: 1 / -1; align-self: center; font-size: 22px; }
  .half { position: absolute; z-index: -1; inset: 0 50% 0 0; }
  .half.right { inset: 0 0 0 50%; }
  .tile.done { box-shadow: none; }
  .tile.done .sh, .tile.done .lat { color: var(--on-yellow); }
  .tile.done::after { content: ""; position: absolute; z-index: -1; left: calc(50% - 1px); top: 0; bottom: 0; width: 2px; background: var(--paper); opacity: .55; }

  .note { min-height: 1.5em; margin: 0; text-align: center; font-size: 15px; line-height: 1.5; }

  .result { padding: 20px clamp(16px, 3vw, 26px) 22px; background: var(--sheet); border-radius: 22px 8px 22px 8px; scroll-margin: 16px; }
  .word { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 22px; }
  .word :global(.big) { margin: 0; font-size: 62px; line-height: 1.25; color: var(--blue); }
  .word h3 { margin: 0; font-size: 34px; }
  .meaning { margin: 0; font-weight: 700; }
  .etym { margin: 12px 0; font-size: 15px; color: var(--muted); }
  .score { margin: 0 0 16px; }
  .btns { display: flex; flex-wrap: wrap; gap: 12px 14px; }
  .copyme { width: 100%; margin-top: 14px; padding: 10px 12px; border: 2px solid var(--ink); border-radius: 10px; background: var(--paper); font: 500 14px/1.4 var(--mono); resize: none; }
  .more { margin: 16px 0 0; font-size: 15px; }

  @media (prefers-reduced-motion: no-preference) {
    /* the two halves are inked one after the other, head first */
    .fresh .half { animation: ink .34s calc(var(--i) * 210ms) var(--ease-out) both; }
    .fresh .half.right { animation-delay: calc(var(--i) * 210ms + 110ms); }
    .hop .tile { animation: hop .5s calc(var(--i) * 90ms + 850ms) var(--ease-spring); }
    .typed { animation: pop .18s var(--ease-spring); }
    .shake { animation: shake .36s; }
  }
  @keyframes ink { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0); } }
  @keyframes hop { 40% { transform: translateY(-14px) rotate(-3deg); } }
  @keyframes pop { from { transform: scale(.92); } }
  @keyframes shake { 20%, 60% { transform: translateX(-7px); } 40%, 80% { transform: translateX(7px); } }

  @media (max-width: 860px) {
    .daily { grid-template-columns: minmax(0, 1fr); }
    .info h2 { font-size: 27px; }
    .how, .clue { margin-bottom: 10px; }
    .legend { display: flex; flex-wrap: wrap; gap: 2px 16px; }
    .legend p { font-size: 13.5px; gap: 7px; margin: 0; }
    .sw { width: 17px; height: 17px; border-radius: 4px; }
    details { margin-top: 8px; font-size: 15px; }
  }
</style>
