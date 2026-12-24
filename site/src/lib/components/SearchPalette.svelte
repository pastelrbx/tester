<script>
  /* Quick search, on every page: Ctrl/Cmd+K, "/" or the Search button in the header.
     The matching is in #lib/search.js, the index comes from /search.json when it is first needed. */
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import { PAGES, link, esc, calm } from '#lib/site.js';
  import { convert, hasShibo, toLatin } from '#lib/shibo.js';
  import { createSearch, norm } from '#lib/search.js';
  import { palette } from '#lib/app-state.svelte.js';

  let dialog, input, listEl;
  let q = $state('');
  let at = $state(0);                 // the highlighted row
  let engine = $state.raw(null);
  let failed = $state(false);
  let loading;

  // these pages read what to show from the address when they open, so a result on the page that is already open restarts it
  const FROM_HASH = ['/dictionary', '/translator', '/suggest'];

  async function load() {
    failed = false;
    loading ??= fetch(link('/search.json')).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    try { engine ??= createSearch(await loading); } catch { loading = undefined; failed = true; }
  }

  const typed = $derived(q.trim());
  const shibo = $derived(hasShibo(typed));
  const term = $derived(shibo ? toLatin(typed) : typed);
  const found = $derived(engine && term ? engine(term) : null);

  /* everything the arrow keys walk through, in the order it is shown */
  const groups = $derived.by(() => {
    if (!term) return [{ name: 'Go to', rows: PAGES.map(([h, t]) => ({ kind: 'page', t, h })) }];
    if (!found) return [];
    const { words, topics, pages, total, ringa } = found;
    const top = (l) => l[0]?.score ?? 0;
    const out = [
      { name: 'Words', score: top(words), rows: words.map((w) => ({ kind: 'word', ...w, h: '/dictionary#' + encodeURIComponent(w.word) })) },
      { name: 'Topics', score: top(topics), rows: topics.map((t) => ({ kind: 'topic', ...t })) },
      { name: 'Pages', score: top(pages), rows: pages.map((p) => ({ kind: 'page', ...p })) },
    ].filter((g) => g.rows.length).sort((a, b) => b.score - a.score);
    const more = [];
    const code = encodeURIComponent(term);
    if (total > words.length) more.push({ kind: 'do', t: `Every match for “${term}” in the dictionary`, h: '/dictionary#' + code });
    more.push({ kind: 'do', t: `Translate “${term}” ${ringa || shibo ? 'to English' : 'to Ringa'}`, h: `/translator#${ringa || shibo ? 'ri' : 'en'}=${code}` });
    if (!words.length && !shibo) more.push({ kind: 'do', t: `Suggest a word for “${term}”`, h: '/suggest#meaning=' + code });
    out.push({ name: words.length || topics.length || pages.length ? 'More' : 'Nothing found. You can', rows: more });
    return out;
  });
  const rows = $derived.by(() => {
    let n = 0;
    return groups.map((g) => ({ ...g, rows: g.rows.map((r) => ({ ...r, n: n++ })) }));
  });
  const count = $derived(rows.reduce((n, g) => n + g.rows.length, 0));

  $effect(() => { term; at = 0; });

  $effect(() => {
    if (palette.open && !dialog.open) {
      dialog.showModal();
      input.select();
      load();
    } else if (!palette.open && dialog.open) dialog.close();
  });

  function mark(s) {
    const t = norm(term);
    const plain = norm(s);
    const i = t.length > 1 && plain.length === s.length ? plain.indexOf(t) : -1;
    return i < 0 ? esc(s) : `${esc(s.slice(0, i))}<mark>${esc(s.slice(i, i + t.length))}</mark>${esc(s.slice(i + t.length))}`;
  }

  async function move(to) {
    at = (to + count) % count;
    await tick();
    listEl.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }

  function onkeydown(e) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (count) move(at + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (count) move(at - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const el = listEl.querySelector('[aria-selected="true"]');
      if (!el) return;
      if (e.ctrlKey || e.metaKey) window.open(el.href, '_blank', 'noopener'); else el.click();
    }
  }

  function choose(e, row) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;       // a new tab: the browser's own business
    palette.open = false;
    const [route, hash] = row.h.split('#');
    if (page.route.id === route && FROM_HASH.includes(route)) {
      e.preventDefault();
      e.stopPropagation();
      if (hash) location.hash = hash; else history.replaceState(history.state, '', location.pathname);
      palette.turn++;
      scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    }
  }

  onMount(() => {
    const onKey = (e) => {
      const typing = e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.open = !palette.open; }
      else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]')) { e.preventDefault(); palette.open = true; }
    };
    // the on-screen keyboard covers part of the window: keep the list above it
    const vv = window.visualViewport;
    const fit = () => dialog?.style.setProperty('--room', `${Math.round(vv.height)}px`);
    fit();
    vv.addEventListener('resize', fit);
    document.addEventListener('keydown', onKey);
    return () => { vv.removeEventListener('resize', fit); document.removeEventListener('keydown', onKey); };
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Escape closes a dialog by itself) -->
<dialog bind:this={dialog} aria-label="Search Ringa" onclose={() => (palette.open = false)} onclick={(e) => { if (e.target === dialog) palette.open = false; }}>
  <div class="sheet">
    <div class="box">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
      <input bind:this={input} bind:value={q} {onkeydown} type="text" role="combobox" aria-expanded={count > 0} aria-controls="qs-list" aria-autocomplete="list"
        aria-activedescendant={count ? 'qs-' + at : undefined} aria-label="Search words, topics and pages" placeholder="Search words, grammar, pages" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" />
      <button class="close" onclick={() => (palette.open = false)} aria-label="Close search">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m2.5 2.5 11 11m0-11-11 11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
      </button>
    </div>
    {#if shibo}<p class="info">Read as <b>{term}</b></p>{/if}
    {#if failed && term}
      <p class="info">The search list did not load. <button class="retry" onclick={load}>Try again</button></p>
    {:else if term && !engine}
      <p class="info">Loading the words…</p>
    {/if}
    <div class="list" id="qs-list" role="listbox" aria-label="Results" bind:this={listEl}>
      {#each rows as g (g.name)}
        <div role="group" aria-label={g.name}>
          <p class="name" aria-hidden="true">{g.name}</p>
          {#each g.rows as r (r.n)}
            <a id="qs-{r.n}" role="option" tabindex="-1" aria-selected={r.n === at} class="row {r.kind}" href={link(r.h)} onclick={(e) => choose(e, r)} onpointermove={() => (at = r.n)}>
              {#if r.kind === 'word'}
                <span class="main"><b>{@html mark(r.word)}</b> <small>{r.pos}</small><span class="m">{@html mark(r.meaning)}</span></span>
                <span class="sh" aria-hidden="true">{convert(r.word.replace(/-/g, ''))}</span>
              {:else}
                <span class="main"><span class="t">{#if r.kind === 'do'}{r.t}{:else}{@html mark(r.t)}{/if}</span></span>
                {#if r.p}<span class="where">{r.p}</span>{/if}
              {/if}
            </a>
          {/each}
        </div>
      {/each}
    </div>
    <p class="keys" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> choose</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span><span class="hint">English, Ringa or Shibo. Small typos are fine.</span></p>
    <p class="visually-hidden" role="status">{term && found ? `${count} results` : ''}</p>
  </div>
</dialog>

<style>
  dialog { position: fixed; inset: 0; margin: 0 auto; width: min(680px, 100vw); max-width: none; height: var(--room, 100dvh); max-height: none; padding: clamp(10px, 11vh, 110px) 16px 24px; border: 0; background: none; color: var(--ink); overflow: hidden; }
  dialog::backdrop { background: color-mix(in srgb, #15152a 62%, transparent); }
  .sheet { display: flex; flex-direction: column; max-height: 100%; background: var(--sheet); border-radius: 18px 6px 18px 6px; box-shadow: 0 0 0 2.5px var(--ink), 9px 9px 0 1px var(--pink-ink); overflow: hidden; }

  .box { flex: none; display: flex; align-items: center; gap: 12px; padding: 0 10px 0 18px; border-bottom: 2.5px solid var(--ink); }
  .box > svg { flex: none; color: var(--blue); }
  .box input { flex: 1; width: 100%; height: 64px; padding: 0; border: 0; outline: none; background: none; font: 700 20px var(--text); font-family: var(--text), var(--shibo); }
  .box input::placeholder { color: var(--muted); font-weight: 500; opacity: 1; }
  .close { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: none; cursor: pointer; }
  .close:hover { background: var(--faint); }

  .info { flex: none; margin: 0; padding: 12px 20px 0; color: var(--muted); font-size: 15px; }
  .retry { padding: 0; border: 0; background: none; color: var(--blue); font-weight: 700; text-decoration: underline; cursor: pointer; }
  .list { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; padding: 6px 10px 12px; }
  .name { margin: 0; padding: 10px 10px 4px; font: 500 13px var(--mono); color: var(--pink); }

  .row { display: flex; align-items: center; gap: 6px 16px; min-height: 44px; padding: 7px 12px; border-radius: 12px 4px 12px 4px; color: var(--ink); text-decoration: none; }
  .row[aria-selected="true"] { background: var(--yellow); color: var(--on-yellow); }
  .main { flex: 1; overflow-wrap: anywhere; line-height: 1.35; }
  .word b { font: 400 21px/1.15 var(--display); }
  .word small { margin-left: 6px; font: 500 12px var(--mono); color: var(--muted); }
  .word .m { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; font-size: 15.5px; }
  .word .sh { flex: none; max-width: 42%; font-size: 30px; line-height: 1.2; color: var(--blue); text-align: right; overflow-wrap: anywhere; }
  .t { font-weight: 700; }
  .where { flex: none; font: 500 13px var(--mono); color: var(--muted); }
  .do .t { color: var(--blue); }
  .row[aria-selected="true"] :is(small, .where, .t, .sh) { color: var(--on-yellow); }
  .row :global(mark) { background: none; color: inherit; text-decoration: underline; text-decoration-color: var(--pink-ink); text-decoration-thickness: 3px; text-underline-offset: 3px; }

  .keys { flex: none; display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 0; padding: 9px 20px; border-top: 2px dashed var(--line); color: var(--muted); font-size: 13.5px; }
  .hint { margin-left: auto; }
  kbd { display: inline-block; min-width: 1.7em; padding: 0 5px; border: 1.5px solid var(--line); border-radius: 5px; font: 500 12px/1.6 var(--mono); text-align: center; }

  @media (prefers-reduced-motion: no-preference) {
    /* the sheet drops in and its pink plate slides out from under it */
    dialog[open] .sheet { animation: press .38s var(--ease-spring) both; }
    dialog[open]::backdrop { animation: dim .2s both; }
  }
  @keyframes press { from { opacity: 0; transform: translateY(-22px) rotate(-.7deg); box-shadow: 0 0 0 2.5px var(--ink), 0 0 0 1px var(--pink-ink); } }
  @keyframes dim { from { opacity: 0; } }

  /* no keyboard: the shortcuts say nothing */
  @media (hover: none), (max-width: 560px) { .keys { display: none; } }
  @media (max-width: 560px) { dialog { padding: 10px 18px 18px 10px; } .box { padding-left: 14px; } .box input { height: 58px; font-size: 18px; } .where { display: none; } }
</style>
