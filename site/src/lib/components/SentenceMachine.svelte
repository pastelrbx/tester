<script>
  /* The home page's sentence machine: an English sentence rearranges itself into
     Ringa order (object, subject, verb), and the particles stamp onto the nouns.
     The movement is the lesson: the same words, in a new order, tagged. */
  import { flip } from 'svelte/animate';
  import { fly, scale } from 'svelte/transition';
  import { backOut, cubicOut } from 'svelte/easing';
  import { onMount } from 'svelte';
  import { convert } from '#lib/shibo.js';
  import { calm } from '#lib/site.js';

  // token: [id, English, Ringa, gloss, role]; role o/s/v/a (adjective, adverb...), p = particle, x = only in English
  const SENTENCES = [
    { en: 'I eat an apple.', ri: 'Apo obu mi su eda.',
      t: [['i', 'I', 'mi', 'I', 's'], ['e', 'eat', 'eda', 'eat', 'v'], ['a', 'an apple', 'Apo', 'apple', 'o'], ['p1', '', 'obu', 'OBJ', 'p'], ['p2', '', 'su', 'SUBJ', 'p']],
      enOrder: ['i', 'e', 'a'], riOrder: ['a', 'p1', 'i', 'p2', 'e'] },
    { en: 'The black cat sleeps.', ri: 'Kato suvato su doma.',
      t: [['the', 'The', '', '', 'x'], ['b', 'black', 'suvato', 'black', 'a'], ['c', 'cat', 'Kato', 'cat', 's'], ['d', 'sleeps', 'doma', 'sleep', 'v'], ['p1', '', 'su', 'SUBJ', 'p']],
      enOrder: ['the', 'b', 'c', 'd'], riOrder: ['c', 'b', 'p1', 'd'] },
    { en: 'The child eats bread!', ri: 'Pan obu kindu su eda!',
      t: [['the', 'The', '', '', 'x'], ['k', 'child', 'kindu', 'child', 's'], ['e', 'eats', 'eda', 'eat', 'v'], ['b', 'bread!', 'Pan', 'bread', 'o'], ['p1', '', 'obu', 'OBJ', 'p'], ['p2', '', 'su', 'SUBJ', 'p']],
      enOrder: ['the', 'k', 'e', 'b'], riOrder: ['b', 'p1', 'k', 'p2', 'e'] },
    { en: "I didn't see the dog.", ri: 'Hundo obu mi su nyuzoveda.',
      t: [['i', 'I', 'mi', 'I', 's'], ['v', "didn't see", 'nyuzoveda', 'NOT-PAST-see', 'v'], ['the', 'the', '', '', 'x'], ['h', 'dog', 'Hundo', 'dog', 'o'], ['p1', '', 'obu', 'OBJ', 'p'], ['p2', '', 'su', 'SUBJ', 'p']],
      enOrder: ['i', 'v', 'the', 'h'], riOrder: ['h', 'p1', 'i', 'p2', 'v'] },
    { en: 'At the café, I drink tea.', ri: 'In-kafe tema, cha obu mi su dirinka.',
      t: [['k', 'At the café,', 'In-kafe', 'at-café', 'a'], ['i', 'I', 'mi', 'I', 's'], ['d', 'drink', 'dirinka', 'drink', 'v'], ['c', 'tea', 'cha', 'tea', 'o'], ['p0', '', 'tema,', 'TOPIC', 'p'], ['p1', '', 'obu', 'OBJ', 'p'], ['p2', '', 'su', 'SUBJ', 'p']],
      enOrder: ['k', 'i', 'd', 'c'], riOrder: ['k', 'p0', 'c', 'p1', 'i', 'p2', 'd'] },
  ];

  let n = $state(0);
  let ringa = $state(false);
  let timer;
  const s = $derived(SENTENCES[n]);
  const byId = $derived(Object.fromEntries(s.t.map((t) => [t[0], t])));
  const shown = $derived((ringa ? s.riOrder : s.enOrder).map((id) => byId[id]));

  // a particle lands like a rubber stamp
  function stamp(node, { delay = 0 } = {}) {
    return { delay, duration: 420, css: (t) => {
      const e = backOut(t);
      return `transform: scale(${1.9 - .9 * e}) rotate(${(1 - t) * -12}deg); opacity: ${Math.min(1, t * 2.2)}`;
    } };
  }

  function go(k) {
    clearTimeout(timer);
    n = (k + SENTENCES.length) % SENTENCES.length;
    ringa = false;
    if (!calm()) timer = setTimeout(() => (ringa = true), 900);
    else ringa = true;
  }
  onMount(() => {
    if (calm()) ringa = true;
    else timer = setTimeout(() => (ringa = true), 1100);
    return () => clearTimeout(timer);
  });
  const roleName = { o: 'object', s: 'subject', v: 'verb', a: '', p: 'particle', x: '' };
</script>

<figure class="machine">
  <figcaption class="cap">
    <span>Same words, Ringa order</span>
    <span class="n">{n + 1}/{SENTENCES.length}</span>
  </figcaption>

  <div class="stage" aria-hidden="true">
    {#each shown as t, i (s.en + t[0])}
      <span class="tok r-{t[4]}" class:ri={ringa}
        animate:flip={{ duration: 650, easing: cubicOut }}
        in:stamp={{ delay: t[4] === 'p' ? 380 + i * 60 : 0 }}
        out:scale={{ duration: 220, start: .6 }}>
        {#if ringa}
          <span class="sh">{convert(t[2].replace(/[,!.]/g, ''))}</span>
          <b>{t[2]}</b>
          <small>{t[3]}</small>
        {:else}
          <b>{t[1]}</b>
          {#if roleName[t[4]]}<small>{roleName[t[4]]}</small>{/if}
        {/if}
      </span>
    {/each}
  </div>
  <p class="visually-hidden" aria-live="polite">{ringa ? s.ri : s.en}</p>

  <div class="line">
    {#key n + String(ringa)}
      <p in:fly={{ y: 8, duration: 300, delay: 250 }}>{#if ringa}<b>{s.ri}</b> <span class="muted">“{s.en}”</span>{:else}<b>{s.en}</b>{/if}</p>
    {/key}
  </div>

  <div class="ctl">
    <button class="chip" aria-pressed={ringa} onclick={() => { clearTimeout(timer); ringa = !ringa; }}>{ringa ? 'Back to English' : 'Rearrange into Ringa'}</button>
    <span class="arrows">
      <button class="chip" aria-label="Previous sentence" onclick={() => go(n - 1)}>←</button>
      <button class="chip" onclick={() => go(n + 1)}>Next sentence →</button>
    </span>
  </div>
</figure>

<style>
  .machine { position: relative; margin: 0; padding: clamp(18px, 2.6vw, 28px); background: var(--sheet); border-radius: 18px 6px 20px 8px; }
  .machine::before { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; background: var(--pink-ink); transform: translate(10px, 10px) rotate(.8deg); opacity: .8; }
  .cap { display: flex; justify-content: space-between; gap: 12px; font: 500 13px var(--mono); color: var(--muted); margin-bottom: 14px; }
  .stage { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 8px; min-height: 152px; align-content: flex-end; padding: 6px 0 4px; }
  .tok { display: inline-flex; flex-direction: column; align-items: flex-start; padding: 8px 12px 7px; border-radius: 10px; background: var(--paper); border-top: 5px solid var(--line); }
  .tok b { font: 700 19px/1.2 var(--text); white-space: nowrap; }
  .tok small { font: 500 12px/1.3 var(--mono); color: var(--muted); white-space: nowrap; }
  .tok .sh { font-size: 30px; line-height: 1.15; color: var(--blue); }
  .r-o { border-top-color: var(--pink-ink); }
  .r-s { border-top-color: var(--blue); }
  .r-v { border-top-color: var(--green); }
  .r-a { border-top-color: var(--yellow); }
  .r-x { opacity: .55; border-top-style: dashed; }
  .r-p { background: var(--pink-ink); color: #1d1a3a; border-top-color: transparent; border-radius: 999px 999px 999px 4px; transform-origin: 30% 70%; }
  .r-p b { font-size: 16px; }
  .r-p small, .r-p .sh { color: #1d1a3a; opacity: .75; }
  .line { min-height: 3.4em; margin-top: 14px; padding-top: 12px; border-top: 2px dashed var(--line); }
  .line p { margin: 0; font-size: 17px; }
  .ctl { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-top: 10px; }
  .arrows { display: inline-flex; gap: 6px; }
</style>
