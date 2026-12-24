<script>
  import { onMount, tick } from 'svelte';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import PageHead from '#lib/components/PageHead.svelte';
  import Say from '#lib/components/Say.svelte';
  import { convert, convert as sh, hasShibo, toLatin } from '#lib/shibo.js';
  import { link, esc, calm } from '#lib/site.js';
  import { countWords } from '#lib/count.js';

  let { data } = $props();

  const strip = (h) => h.replace(/<[^>]+>/g, '');
  const norm = (s) => strip(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const L = data.entries.map((e, i) => ({ ...e, i, sh: convert(e.word.replace(/-$/, '')), hay: [norm(e.word), norm(e.meaning), norm(e.etym)] }));
  const sections = [...new Set(L.map((e) => e.section))];
  // a word is shown in its home section and in any section that cross-references it (kato under Sex & intimacy)
  const inSec = (e, s) => e.section === s || (e.also || []).includes(s);
  // counted with the same rule as the home page and the translator (#lib/count.js): homonyms once, affixes apart
  const fmt = (n) => n.toLocaleString('en');
  const counts = Object.fromEntries(['All', ...sections].map((s) => [s, countWords(s === 'All' ? L : L.filter((e) => inSec(e, s))).words]));

  const PAGE = 60;
  let q = $state('');
  let sec = $state('All');
  let list = $state(false);
  let shown = $state(PAGE);
  let spot = $state(-1);           // the random word, shown with a stamp
  let copied = $state(-1);
  let input, sentinel;

  function score(e, t) {
    if (!t) return 1;
    const [w, m, et] = e.hay;
    if (w === t) return 100;
    if (w.startsWith(t)) return 80;
    if (new RegExp(`(^|[^a-z])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(m)) return 70;
    if (m.includes(t)) return 50;
    if (w.includes(t)) return 40;
    if (et.includes(t)) return 20;
    return 0;
  }

  // Shibo typed or pasted into the box is read back into letters, so “hayo” in Shibo finds hayo
  const typed = $derived(q.trim());
  const isSh = $derived(hasShibo(typed));
  const term = $derived(norm(isSh ? toLatin(typed) : typed));
  const rows = $derived.by(() => {
    let r = L.filter((e) => sec === 'All' || inSec(e, sec)).map((e) => [score(e, term), e]).filter((x) => x[0] > 0);
    if (term) r.sort((a, b) => b[0] - a[0] || a[1].word.localeCompare(b[1].word));
    return r.map((x) => x[1]);
  });
  const found = $derived(countWords(rows));   // what the count line says

  // a new search starts from the top of the list again
  $effect(() => { term; sec; shown = PAGE; });
  // the key that makes the first cards of a new result fly in
  const gen = $derived(term + '|' + sec);

  function hl(html, t) {
    if (!t) return html;
    const re = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    return html.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, txt) => tag || txt.replace(re, (x) => `<mark>${x}</mark>`));
  }

  function setQ(v, push = false) {
    q = v;
    history.replaceState(history.state, '', v ? '#' + encodeURIComponent(v) : location.pathname);
  }
  async function random() {
    const e = L[Math.floor(Math.random() * L.length)];
    sec = 'All';
    setQ(e.word);
    spot = e.i;
    await tick();
    document.getElementById('w-' + e.i)?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  async function copy(e) {
    try { await navigator.clipboard.writeText(e.sh); copied = e.i; setTimeout(() => copied === e.i && (copied = -1), 1300); } catch {}
  }

  onMount(() => {
    if (location.hash) q = decodeURIComponent(location.hash.slice(1));
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && shown < rows.length) shown += PAGE; }, { rootMargin: '600px' });
    io.observe(sentinel);
    return () => io.disconnect();
  });
  const enter = (i) => (calm() || i > 11 ? { duration: 0 } : { y: 18, duration: 380, delay: i * 28, easing: cubicOut });
</script>

<svelte:head>
  <title>Dictionary · Ringa</title>
  <meta name="description" content="Search the Ringa dictionary in English or Ringa, with etymologies and Shibo spellings." />
</svelte:head>

<PageHead title="Every Ringa word" shibo="buku">
  Search in English or in Ringa, in letters or in Shibo. Click a word for its own page, with example sentences. Press the speaker to hear it, and again to hear it slowly. Click a Shibo spelling to copy it.
</PageHead>

<div class="tools-row">
  <div class="wrap">
    <div class="search">
      <label class="box">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
        <input bind:this={input} type="search" value={q} oninput={(e) => setQ(e.currentTarget.value)} placeholder="Try “water”, “kato”, Shibo text or “German”…" autocomplete="off" spellcheck="false" aria-label="Search the dictionary" />
      </label>
      <div class="seg" role="group" aria-label="Layout">
        <button class="chip" aria-pressed={!list} onclick={() => (list = false)}>Cards</button>
        <button class="chip" aria-pressed={list} onclick={() => (list = true)}>List</button>
      </div>
      <button class="btn ghost small" onclick={random}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" class="die"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2.2" /><circle cx="8.5" cy="8.5" r="1.6" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /></svg>
        Random word
      </button>
    </div>
    <div class="chips" role="group" aria-label="Sections">
      {#each ['All', ...sections] as s}
        <button class="chip" aria-pressed={sec === s} onclick={() => (sec = s)}>{s}<i>{fmt(counts[s])}</i></button>
      {/each}
    </div>
  </div>
</div>

<div class="wrap results">
  <p class="count" aria-live="polite">
    <b>{fmt(found.words)}</b> {found.words === 1 ? 'word' : 'words'}{#if found.affixes}{' '}and <b>{found.affixes}</b> {found.affixes === 1 ? 'prefix or suffix' : 'prefixes and suffixes'}{/if}{#if term}{' '}matching “{#if isSh}<span class="sh">{typed}</span>{:else}{typed}{/if}”{/if}{#if isSh && term}{' '}(read as <b>{term}</b>){/if}{#if sec !== 'All'}{' '}in {sec}{/if}
  </p>

  {#if rows.length}
    <div class="entries" class:list>
      {#each rows.slice(0, shown) as e, n (gen + e.i)}
        <article class="entry" class:spot={spot === e.i} id="w-{e.i}" in:fly={enter(n)}>
          <div class="w"><a href={link('/word/' + e.word)} title="Open the page of {e.word}">{@html hl(esc(e.word), term)}</a><Say text={e.word} class="hear" /><span class="pos">{e.posName}</span></div>
          <button class="g sh" title="Copy the Shibo spelling" aria-label="Copy the Shibo spelling of {e.word}" onclick={() => copy(e)}>
            {e.sh}
            {#if copied === e.i}<span class="copied" in:fly={{ y: 6, duration: 200 }}>copied</span>{/if}
          </button>
          <div class="body">
            <div class="m">{@html hl(e.meaning, term)}</div>
            {#if e.etym}<div class="e">from {@html hl(e.etym.replace(/^from /, ''), term)}</div>{/if}
            {#if e.related?.length}
              <div class="rel">See also: {#each e.related as r, k}{k ? ', ' : ''}<button class="lk" onclick={() => { setQ(r); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }}>{r}</button>{/each}</div>
            {/if}
          </div>
        </article>
      {/each}
    </div>
  {:else}
    <div class="empty" in:fly={{ y: 10, duration: 300 }}>
      <span class="sh" aria-hidden="true">{sh('nyu')}</span>
      <p>No word for that yet. Ringa coins new words by running an international root through the sound filter: see <a href={link('/learn/sounds')}>lesson 1</a>.</p>
      <a class="btn pink" href={link('/suggest') + (term ? '#meaning=' + encodeURIComponent(term) : '')}>Suggest a word{term ? ` for “${term}”` : ''}</a>
    </div>
  {/if}
  <div bind:this={sentinel} class="sentinel" aria-hidden="true"></div>
  {#if shown < rows.length}
    <p class="more"><button class="btn ghost small" onclick={() => (shown += PAGE * 4)}>Show more ({rows.length - shown} left)</button></p>
  {/if}
</div>

<style>
  .tools-row { padding: 6px 0 10px; }
  .search { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
  .box { position: relative; flex: 1 1 280px; display: flex; align-items: center; }
  .box svg { position: absolute; left: 16px; color: var(--muted); pointer-events: none; }
  .box input { width: 100%; height: 56px; padding: 0 18px 0 50px; border: 0; border-radius: 16px 6px 16px 6px; background: var(--sheet); box-shadow: inset 0 0 0 2.5px var(--ink); font: 500 18px var(--text), var(--shibo); font-family: var(--text), var(--shibo); transition: box-shadow .2s, border-radius .4s var(--ease-spring); }
  .box input:focus { outline: none; box-shadow: inset 0 0 0 3px var(--blue), 6px 6px 0 var(--pink-ink); border-radius: 6px 16px 6px 16px; }
  .seg { display: inline-flex; gap: 4px; }
  .die { transition: transform .5s var(--ease-spring); }
  .btn:hover .die { transform: rotate(180deg); }
  .chips { display: flex; gap: 6px; margin-top: 14px; overflow-x: auto; padding: 2px 2px 10px; scrollbar-width: thin; mask-image: linear-gradient(90deg, #000 92%, transparent); }
  .chips .chip { flex: none; }

  .results { padding-bottom: 30px; }
  .count { color: var(--muted); margin: 18px 0 16px; }
  .count b { color: var(--ink); }
  .entries { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 330px), 1fr)); gap: 14px; }
  .entry { position: relative; display: grid; grid-template: auto 1fr / minmax(0, 1fr) auto; gap: 2px 14px; padding: 16px 18px; background: var(--sheet); border-radius: 4px 14px 4px 14px; transition: transform .3s var(--ease-spring), background-color .2s; }
  .entry:nth-child(3n+2) { border-radius: 14px 4px 14px 4px; }
  .entry:hover { transform: translateY(-3px) rotate(-.4deg); }
  .entry.spot { animation: spot 1.1s var(--ease-out); background: var(--yellow-tint); }
  @keyframes spot { 0% { transform: scale(1.06) rotate(-2deg); box-shadow: 0 0 0 6px var(--yellow); } 100% { transform: none; box-shadow: 0 0 0 0 var(--yellow); } }
  .w { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; font: 400 25px/1.15 var(--display); overflow-wrap: anywhere; }
  .w a { color: inherit; text-decoration-color: var(--line); }
  .w a:hover { text-decoration-color: var(--pink-ink); }
  .w :global(.hear) { width: 32px; height: 32px; }
  .pos { font: 500 12px var(--mono); color: var(--muted); }
  .g { position: relative; grid-row: span 2; align-self: start; padding: 0; border: 0; background: none; cursor: copy; font-size: 38px; line-height: 1.15; color: var(--blue); text-align: right; max-width: min(220px, 48vw); overflow-wrap: anywhere; transition: transform .3s var(--ease-spring); }
  .g:hover { transform: scale(1.08) rotate(-3deg); }
  .g:active { transform: scale(.94); }
  .copied { position: absolute; right: 0; top: 100%; font: 700 12px var(--text); color: var(--on-yellow); background: var(--yellow); padding: 1px 8px; border-radius: 999px; white-space: nowrap; }
  .body { grid-column: 1 / 2; }
  .m { font-weight: 700; }
  .e { color: var(--muted); font-size: 14.5px; margin-top: 2px; }
  .rel { font-size: 14px; color: var(--muted); margin-top: 6px; }
  .lk { padding: 0; border: 0; background: none; color: var(--blue); font-weight: 700; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  .entry :global(mark) { background: var(--yellow); color: var(--on-yellow); border-radius: 3px; padding: 0 1px; }

  .entries.list { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .list .entry { grid-template: auto / minmax(0, 12rem) minmax(0, 1fr) auto; align-items: baseline; border-radius: 0; background: none; border-bottom: 2px dashed var(--line); padding: 12px 4px; }
  .list .entry:hover { transform: none; background: var(--sheet); }
  .list .w { font-size: 21px; }
  .list .pos { flex-basis: 100%; }
  .list .g { grid-row: auto; grid-column: 3; font-size: 30px; }
  .list .body { grid-column: 2; grid-row: 1; }

  .empty { text-align: center; padding: 40px 20px; background: var(--sheet); border-radius: 16px; }
  .empty .sh { display: block; font-size: 70px; line-height: 1.2; color: var(--pink); }
  .empty p { max-width: 50ch; margin: 10px auto 20px; color: var(--muted); }
  .sentinel { height: 1px; }
  .more { text-align: center; margin: 26px 0 0; }
  @media (max-width: 640px) {
    .list .entry { grid-template: auto auto / minmax(0, 1fr) auto; }
    .list .body { grid-column: 1 / -1; grid-row: auto; }
    .list .g { grid-column: 2; grid-row: 1; }
  }
</style>
