<script>
  import { onMount, tick } from 'svelte';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import PageHead from '#lib/components/PageHead.svelte';
  import Sh from '#lib/components/Sh.svelte';
  import LanguageMap from '#lib/origins/LanguageMap.svelte';
  import WordTrail from '#lib/origins/WordTrail.svelte';
  import KnownWords from '#lib/origins/KnownWords.svelte';
  import { origins, family, kindOf, isGroup } from '#lib/origins/model.js';
  import { closest } from '#lib/origins/align.js';
  import { PLACES, FAMILIES, EXTRA } from '#lib/origins/places.js';
  import { countWords } from '#lib/count.js';
  import { link, calm } from '#lib/site.js';

  let { data } = $props();
  // the dictionary does not change while the page is open
  // svelte-ignore state_referenced_locally
  const names = data.names;
  // svelte-ignore state_referenced_locally
  const O = origins(data.entries);
  const fmt = (n) => n.toLocaleString('en');
  const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;
  const tally = (list) => { const c = countWords(list); return [c.words || !c.affixes ? plural(c.words, 'word', 'words') : '', c.affixes ? plural(c.affixes, 'prefix or suffix', 'prefixes and suffixes') : ''].filter(Boolean).join(' and '); };
  const realLangs = O.langs.filter((l) => !isGroup(l.code)).length;
  const families = ['gem', 'gmq', 'roa', 'sla'].filter((c) => O.byCode.has(c)).map((c) => names[c]);
  const top = O.langs[0].words;

  /* what is open: nothing (all languages), a language (maybe narrowed to words shared with another,
     or to words that list no other language), one of the groups without a language, or a word */
  let lang = $state(null);
  let pair = $state(null);          // a second code, or 'only'
  let extra = $state(null);
  let word = $state(null);          // index into O.all
  let hover = $state(null);
  let allBars = $state(false);
  let shown = $state(12);
  let q = $state('');
  let stage, panel;

  const view = $derived(word != null ? 'w' + word : lang ? 'l' + lang : extra ? 'x' + extra : 'all');
  const entry = $derived(word != null ? O.all[word] : null);
  const shared = $derived.by(() => {
    const m = new Map();
    if (!lang) return m;
    for (const { code } of O.langs) m.set(code, countWords(O.byCode.get(lang).filter((e) => e.codes.includes(code))).words);
    return m;
  });
  const partners = $derived(lang ? O.langs.filter((l) => l.code !== lang && shared.get(l.code)).sort((a, b) => shared.get(b.code) - shared.get(a.code)).slice(0, 5) : []);
  const alone = $derived(lang ? O.byCode.get(lang).filter((e) => e.codes.length === 1) : []);
  const words = $derived.by(() => {
    if (extra) return O.byExtra.get(extra);
    if (!lang) return [];
    let list = pair === 'only' ? alone : O.byCode.get(lang);
    if (pair && pair !== 'only') list = list.filter((e) => e.codes.includes(pair));
    const near = (e) => closest(e.etymology[lang], e.word)?.close ?? 0;
    return [...list].sort((a, b) => near(b) - near(a) || a.word.localeCompare(b.word));
  });
  const homonyms = $derived(entry ? O.all.filter((e) => e.word === entry.word && e.i !== entry.i) : []);

  /* search: English or Ringa */
  const strip = (h) => h.replace(/<[^>]+>/g, '');
  const norm = (s) => strip(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const hay = O.all.map((e) => [norm(e.word), norm(e.meaning)]);
  const hits = $derived.by(() => {
    const t = norm(q.trim());
    if (!t) return [];
    const at = new RegExp(`(^|[^a-z])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`);
    return O.all.map((e, i) => { const [w, m] = hay[i]; return [w === t ? 6 : m === t ? 5 : m.startsWith(t) && at.test(m) ? 4 : at.test(m) ? 3 : w.startsWith(t) ? 2 : m.includes(t) ? 1 : 0, e]; })
      .filter((x) => x[0]).sort((a, b) => b[0] - a[0] || a[1].word.length - b[1].word.length).slice(0, 6).map((x) => x[1]);
  });

  const hash = () => word != null ? '#word=' + encodeURIComponent(entry.word) + (homonyms.length ? '&n=' + O.all.filter((e) => e.word === entry.word).indexOf(entry) : '')
    : lang ? '#lang=' + lang + (pair ? '&with=' + pair : '') : extra ? '#lang=' + extra : '';
  function save() { history.replaceState(history.state, '', hash() || location.pathname + location.search); }
  function clear() { lang = pair = extra = word = null; shown = 12; }
  function openAll() { clear(); save(); }
  function openLang(code, other = null) {
    if (!O.byCode.has(code)) return;
    clear(); lang = code; pair = other; save();
  }
  function toggleLang(code) { if (lang === code) openAll(); else openLang(code); }
  function openExtra(code) { clear(); extra = code; save(); }
  async function openWord(i, { from = null } = {}) {
    clear(); word = i; q = ''; save();
    if (!from) return;
    await tick();
    stage.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  }
  function setPair(p) { pair = pair === p ? null : p; shown = 12; save(); }
  // anything opened from low down in a long list starts at the top of the panel again
  async function up(fn) {
    fn(); await tick();
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  }
  function random() {
    const pool = O.all.filter((e) => e.codes.length > 1 && e.i !== word);
    openWord(pool[Math.floor(Math.random() * pool.length)].i);
  }
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    const l = p.get('lang'), w = p.get('word');
    if (w) {
      const same = O.all.filter((e) => e.word === w), e = same[+p.get('n') || 0] ?? same[0];
      if (e) { clear(); word = e.i; }
    } else if (l && O.byCode.has(l)) {
      const other = p.get('with');
      clear(); lang = l; pair = other === 'only' || O.byCode.has(other) ? other : null;
    } else if (l && O.byExtra.has(l)) { clear(); extra = l; }
  }
  onMount(() => {
    readHash();
    addEventListener('hashchange', readHash);
    return () => removeEventListener('hashchange', readHash);
  });

  const enter = () => (calm() ? { duration: 0 } : { y: 14, duration: 320, easing: cubicOut });
  const about = (code) => ({ old: 'Nobody grows up speaking it today', group: 'A whole family, where the dictionary does not say which language' })[kindOf(code)];
  const inks = [['blue', 'Germanic'], ['pink', 'Romance and Latin'], ['green', 'Slavic'], ['yellow', 'Everything else']];
  const bars = $derived(allBars ? O.langs : O.langs.slice(0, 9));
</script>

<svelte:head>
  <title>Where the words come from · Ringa</title>
  <meta name="description" content="A map of the languages behind Ringa's vocabulary. Pick a language to see its words, or follow one word from its sources to Ringa." />
</svelte:head>

<PageHead title="Where the words come from" shibo="voruto">
  Every word in the Ringa dictionary lists where it comes from, and that adds up to {realLangs} languages. Pick a language to see its words, or follow one word from its sources to Ringa.
</PageHead>

<section class="wrap" id="map" aria-label="Map of the source languages">
  <div class="finder">
    <div class="find">
      <input type="search" bind:value={q} placeholder="Follow a word: castle, kato…" aria-label="Find a word in English or Ringa" autocomplete="off" spellcheck="false"
        onkeydown={(e) => { if (e.key === 'Enter' && hits[0]) openWord(hits[0].i); if (e.key === 'Escape') q = ''; }} />
      {#if q.trim()}
        <ul class="hits">
          {#each hits as e (e.i)}<li><button onclick={() => openWord(e.i)}><b>{e.word}</b> <span>{strip(e.meaning)}</span></button></li>{:else}<li class="no">No Ringa word for that yet.</li>{/each}
        </ul>
      {/if}
    </div>
    <button class="btn small" onclick={random}>Random word</button>
  </div>

  <div class="stage" bind:this={stage}>
    <div class="left">
      <LanguageMap langs={O.langs} {names} picked={lang} {shared} lit={entry ? entry.codes : extra ? [] : null} onpick={toggleLang} onhover={(c) => (hover = c)} />
      <div class="band">
        {#if hover}
          {@const l = O.langs.find((x) => x.code === hover)}
          <p><b>{names[hover]}</b>: {plural(l.words, 'word', 'words')}{#if lang && lang !== hover}, {fmt(shared.get(hover))} shared with {names[lang]}{/if}</p>
        {:else if entry}
          {#key word}<p class="press"><b>{entry.word}</b> <Sh text={entry.word.replace(/-/g, '')} /></p>{/key}
        {:else if lang}
          <p><b>{names[lang]}</b>: {plural(countWords(O.byCode.get(lang)).words, 'word', 'words')}. The solid part of each other circle is what they share.</p>
        {:else}
          <p>Bigger circle, more words. Outlined ones are too small to draw to scale.</p>
        {/if}
      </div>
    </div>

    <div class="panel" bind:this={panel}>
      {#key view}
        <div in:fly={enter()}>
          {#if view !== 'all'}<button class="back" onclick={() => up(openAll)}><span aria-hidden="true">←</span> All languages</button>{/if}

          {#if entry}
            <h2 class="word">{entry.word} <Sh text={entry.word.replace(/-/g, '')} class="glyph" /></h2>
            <p class="mean">{@html entry.meaning} <span class="pos">{entry.posName}</span></p>
            <WordTrail {entry} {names} onlang={(c) => up(() => openLang(c))} />
            {#if homonyms.length}
              <p class="also">Also spelled <i>{entry.word}</i>: {#each homonyms as h, k}{k ? '; ' : ''}<button class="lk" onclick={() => openWord(h.i)}>{strip(h.meaning)}</button>{/each}</p>
            {/if}
            <p class="also"><a href={link('/dictionary') + '#' + encodeURIComponent(entry.word)}>Open {entry.word} in the dictionary</a></p>

          {:else if lang}
            {@const l = O.langs.find((x) => x.code === lang)}
            <h2>{names[lang]}</h2>
            <p class="mean">
              Listed for <b>{tally(l.list)}</b>, {Math.max(1, Math.round((100 * l.words) / O.total))}% of the dictionary.
              {#if !isGroup(lang) && FAMILIES[PLACES[lang]?.[0]]?.name}Family: {FAMILIES[PLACES[lang][0]].name}.{/if}
              {#if about(lang)}{about(lang)}.{/if}
            </p>
            {#if partners.length}
              <p class="label" id="shares">Show only words shared with</p>
              <div class="chips" role="group" aria-labelledby="shares">
                {#each partners as p (p.code)}<button class="chip" aria-pressed={pair === p.code} onclick={() => setPair(p.code)}>{names[p.code]}<i>{fmt(shared.get(p.code))}</i></button>{/each}
                {#if alone.length}<button class="chip" aria-pressed={pair === 'only'} onclick={() => setPair('only')}>No other language<i>{fmt(alone.length)}</i></button>{/if}
              </div>
            {/if}
            {@render rows(words, lang)}

          {:else if extra}
            <h2>{EXTRA[extra].name}</h2>
            <p class="mean"><b>{tally(words)}</b>. {EXTRA[extra].note}</p>
            {@render rows(words, null)}

          {:else}
            <h2>Listed most often</h2>
            <p class="mean">Most words list several languages, so these add up to far more than the {fmt(O.total)} words there are.</p>
            <ul class="inks">{#each inks as [ink, name]}<li><span class="dot {ink}"></span>{name}</li>{/each}</ul>
            <ol class="bars">
              {#each bars as l (l.code)}
                <li><button onclick={() => up(() => openLang(l.code))} onpointerenter={() => (hover = l.code)} onpointerleave={() => (hover = null)}>
                  <span class="n">{names[l.code]}</span><span class="bar"><span class={family(l.code).ink} style="width:{Math.max(0.6, (100 * l.words) / top)}%"></span></span><span class="c">{fmt(l.words)}</span>
                </button></li>
              {/each}
            </ol>
            <button class="chip" onclick={() => (allBars = !allBars)}>{allBars ? 'Show fewer' : `Show all ${O.langs.length}`}</button>
            {#if O.extras.length}
              <p class="also">Not from one language:
                {#each O.extras as x, k}{k ? ', ' : ' '}<button class="lk" onclick={() => up(() => openExtra(x.code))}>{EXTRA[x.code].name.toLowerCase().replace('ringa', 'Ringa')}</button> ({tally(x.list)}){/each}.
              </p>
            {/if}
          {/if}
        </div>
      {/key}
    </div>
  </div>
</section>

{#snippet rows(list, code)}
  {#if code}<p class="label">Closest spelling first</p>{/if}
  <ul class="words">
    {#each list.slice(0, shown) as e (e.i)}
      <li><button onclick={() => up(() => openWord(e.i))}>
        {#if code}<span class="src">{closest(e.etymology[code], e.word)?.form}</span><span class="arrow" aria-label="gives">→</span>{/if}
        <b>{e.word}</b><span class="en">{strip(e.meaning)}</span>
      </button></li>
    {/each}
  </ul>
  {#if list.length > shown}<button class="chip" onclick={() => (shown += 48)}>Show more<i>{fmt(list.length - shown)} left</i></button>{/if}
{/snippet}

<section class="wrap known" id="known">
  <h2>How much do you already know?</h2>
  <p class="muted lead">Tick the languages you know. English is on already, since you are reading it.</p>
  <KnownWords data={O} {names} onword={(i) => openWord(i, { from: 'dots' })} />
</section>

<section class="wrap how" id="how">
  <h2>How to read this</h2>
  <p>The languages and source words are the ones in the dictionary. A language is counted when the dictionary lists one of its words for the Ringa word, so a word with six languages counts for all six. The dictionary does not say which one came first.{#if families.length} Some words are listed under a whole family ({families.join(', ')}); if you tick a language from that family above, they count too.{/if}</p>
  <p>The letter tiles are worked out on this page by comparing spellings. They show how far a source is from the Ringa word, not how the word was made. Circles start at each language's home and move apart until they fit, so read the map as a rough guide to geography.</p>
</section>

<style>
  .finder { position: relative; z-index: 5; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 16px; }
  .find { position: relative; flex: 1 1 220px; max-width: 460px; }
  .find input { width: 100%; height: 50px; padding: 0 16px; border: 0; border-radius: 14px 6px 14px 6px; background: var(--sheet); box-shadow: inset 0 0 0 2.5px var(--ink); font-size: 17px; }
  .find input:focus { outline: none; box-shadow: inset 0 0 0 3px var(--blue), 5px 5px 0 var(--pink-ink); }
  .hits { position: absolute; top: calc(100% + 8px); left: 0; right: 0; list-style: none; margin: 0; padding: 6px; background: var(--sheet); border-radius: 6px 14px 6px 14px; box-shadow: 0 0 0 2.5px var(--ink), 6px 6px 0 var(--line); }
  .hits button { display: flex; gap: 10px; width: 100%; min-height: 42px; padding: 8px 10px; border: 0; border-radius: 6px; background: none; text-align: left; cursor: pointer; align-items: baseline; }
  .hits button:hover, .hits button:focus-visible { background: var(--yellow-tint); }
  .hits span { color: var(--muted); font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .no { padding: 8px 10px; color: var(--muted); }

  .stage { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 24px 40px; align-items: start; scroll-margin-top: 12px; }
  .band { display: flex; align-items: center; justify-content: center; min-height: 62px; padding: 8px 18px; background: var(--ink); color: var(--paper); border-radius: 0 0 6px 22px; text-align: center; }
  .band p { margin: 0; font-size: 15px; line-height: 1.4; }
  .band .press { font: 400 28px/1.15 var(--display); }
  .band .press :global(.sh) { margin-left: .35em; color: var(--yellow); }
  @media (min-width: 900px) { .left { position: sticky; top: 14px; } }
  @media (prefers-reduced-motion: no-preference) { .press { animation: stamp .5s .35s var(--ease-spring) both; } }
  @keyframes stamp { from { opacity: 0; transform: scale(1.5) rotate(-4deg); } }

  .panel { scroll-margin-top: 14px; }
  .panel h2 { margin-bottom: .2em; overflow-wrap: anywhere; }
  .word :global(.glyph) { margin-left: .15em; color: var(--blue); font-size: 1.05em; }
  .back { margin: 0 0 8px; padding: 6px 0; border: 0; background: none; color: var(--blue); font-weight: 700; cursor: pointer; }
  .back:hover { text-decoration: underline; text-underline-offset: 3px; }
  .mean { margin-bottom: 16px; }
  .pos { font: 500 12.5px var(--mono); color: var(--muted); }
  .also { margin: 14px 0 0; font-size: 15.5px; }
  .lk { padding: 0; border: 0; background: none; color: var(--blue); font-weight: 700; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; text-align: left; }
  .label { margin: 0 0 8px; font-weight: 700; font-size: 14.5px; color: var(--muted); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 18px; }

  .inks { display: flex; flex-wrap: wrap; gap: 4px 16px; list-style: none; margin: 0 0 12px; padding: 0; font-size: 14.5px; }
  .inks li { display: inline-flex; align-items: center; gap: 7px; }
  .dot { width: 13px; height: 13px; border-radius: 50%; }
  .blue { background: var(--blue); } .pink { background: var(--pink-ink); } .green { background: var(--green); } .yellow { background: var(--yellow); }
  .bars { list-style: none; margin: 0 0 14px; padding: 0; }
  .bars button { display: grid; grid-template-columns: 7.2em minmax(0, 1fr) 2.6em; gap: 10px; align-items: center; width: 100%; min-height: 38px; padding: 4px 6px; margin: 0 -6px; border: 0; border-radius: 8px; background: none; text-align: left; cursor: pointer; }
  .bars button:hover { background: var(--faint); }
  .n { font-weight: 700; font-size: 15.5px; line-height: 1.2; overflow-wrap: anywhere; }
  .bar span { display: block; height: 16px; border-radius: 3px 8px 8px 3px; transform-origin: left; }
  .c { text-align: right; font-size: 15px; font-variant-numeric: tabular-nums; }
  @media (prefers-reduced-motion: no-preference) { .bar span { animation: grow .7s var(--ease-out) both; } }
  @keyframes grow { from { transform: scaleX(0); } }

  .words { list-style: none; margin: 0 0 14px; padding: 0; }
  .words button { display: flex; flex-wrap: wrap; gap: 0 9px; align-items: baseline; width: 100%; padding: 8px 4px; border: 0; border-bottom: 2px dashed var(--line); background: none; text-align: left; cursor: pointer; }
  .words button:hover { background: var(--sheet); }
  .words b { font-size: 18px; }
  .src { color: var(--muted); }
  .arrow { color: var(--pink); font-weight: 700; }
  .en { flex: 1 1 8em; font-size: 14.5px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .known { padding-top: clamp(48px, 7vw, 90px); }
  .lead { margin-bottom: 16px; }
  .how { padding-top: clamp(40px, 6vw, 70px); }
  .how p { max-width: 68ch; }

  @media (max-width: 899px) {
    .stage { grid-template-columns: minmax(0, 1fr); }
  }
</style>
