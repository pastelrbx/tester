<script>
  import { onMount } from 'svelte';
  import { link } from '#lib/site.js';
  import { say } from '#lib/voice.js';
  let { data } = $props();
  /* Syllables and example words on the Sounds page are buttons (tools/build_docs.py makes them) */
  function hear(e) {
    const b = e.target.closest('button[data-say]');
    if (!b) return;
    b.dataset.on = '';
    const done = () => delete b.dataset.on;
    say(b.dataset.say, { onend: done }).catch(done);
  }
  /* Safari does not let the keyboard into a box that scrolls sideways, so a table or example that is
     too wide for the window becomes a stop for the Tab key */
  let article;
  function reach() {
    for (const box of article.querySelectorAll('.table-wrap, pre')) {
      if (box.scrollWidth > box.clientWidth + 1) box.tabIndex = 0; else box.removeAttribute('tabindex');
    }
  }
  $effect(() => { data.page.html; reach(); });
  onMount(() => { document.fonts?.ready.then(() => article && reach()); });
  const href = (slug) => link(slug ? `/ringa/${slug}` : '/ringa/');
</script>

<svelte:window onresize={reach} />
<svelte:head>
  <title>{data.page.title} · Ringa reference</title>
</svelte:head>

<div class="wrap doc">
  <nav class="docnav" aria-label="Reference pages">
    <p class="dn-title">Reference</p>
    {#each data.nav as n}
      <a href={href(n.slug)} aria-current={n.slug === data.page.slug ? 'page' : undefined}>{n.label}</a>
    {/each}
    <a class="md" href={link('/ringa/' + data.page.source)}>Markdown source ↗</a>
  </nav>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (the buttons inside take the keys) -->
  <article class="prose" bind:this={article} onclick={hear}>
    {@html data.page.html}
  </article>
</div>

<style>
  .doc { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: clamp(24px, 4vw, 60px); align-items: start; padding-top: clamp(28px, 4vw, 52px); }
  .docnav { position: sticky; top: 18px; display: flex; flex-direction: column; gap: 2px; }
  .dn-title { font: 500 13px var(--mono); color: var(--pink); margin: 0 0 8px 10px; }
  .docnav a { padding: 7px 10px; border-radius: 10px; color: var(--ink); font-weight: 700; font-size: 15px; text-decoration: none; transition: background-color .2s, transform .25s var(--ease-spring); }
  .docnav a:hover { background: var(--faint); transform: translateX(3px); }
  .docnav a[aria-current="page"] { background: var(--yellow); color: var(--on-yellow); }
  .docnav .md { margin-top: 12px; font-size: 13.5px; color: var(--muted); }

  .prose { max-width: 820px; overflow-wrap: break-word; font-family: var(--text), var(--shibo); }
  .prose :global(h1) { font-size: clamp(34px, 5vw, 56px); text-shadow: .045em .04em 0 color-mix(in srgb, var(--pink-ink) 80%, transparent); margin-bottom: .6em; }
  .prose :global(h2) { font-size: clamp(26px, 3.2vw, 34px); margin-top: 1.6em; padding-top: .5em; border-top: 3px solid var(--ink); }
  .prose :global(h3) { margin-top: 1.4em; }
  .prose :global(h4) { font-size: 17px; margin: 1.3em 0 .4em; }
  .prose :global(ul), .prose :global(ol) { padding-left: 1.3em; }
  .prose :global(li) { margin: .25em 0; }
  .prose :global(blockquote) { margin: 1.2em 0; padding: 12px 18px; background: var(--yellow-tint); border-radius: 4px 14px 6px 12px; }
  .prose :global(blockquote p:last-child) { margin: 0; }
  .prose :global(pre) { overflow-x: auto; padding: 14px 16px; background: var(--sheet); border-radius: 10px; font-size: 14px; }
  .prose :global(pre code) { background: none; padding: 0; }
  .prose :global(img) { max-width: 100%; height: auto; border-radius: 10px; background: #fff; }
  .prose :global(hr) { border: 0; border-top: 2px dashed var(--line); margin: 2em 0; }
  .prose :global(table) { font-size: 15px; }
  .prose :global(td) { overflow-wrap: normal; }
  .prose :global(.table-wrap) { margin: 1em 0 1.4em; }
  .prose :global([data-say]) { padding: 3px 10px; border: 0; border-radius: 999px; background: var(--faint); color: var(--ink); font: inherit; font-weight: 700; line-height: 1.4; cursor: pointer; transition: background-color .2s, transform .25s var(--ease-spring); }
  .prose :global([data-say]:hover) { background: var(--yellow); color: var(--on-yellow); transform: translateY(-1px); }
  .prose :global([data-say][data-on]) { background: var(--pink-ink); color: #1d1a3a; }
  @media (max-width: 860px) {
    .doc { grid-template-columns: minmax(0, 1fr); }
    .docnav { position: static; flex-direction: row; flex-wrap: wrap; }
    .dn-title { width: 100%; }
  }
</style>
