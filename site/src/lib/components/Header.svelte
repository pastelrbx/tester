<script>
  /* Site header: brand, the page menu, the quick search button, the Shibo style switch and the theme switch.
     The layout is measured, not guessed from breakpoints: the menu sits on one row with
     the brand if it fits, else on a row of its own, else behind a Menu button. That holds
     at any zoom, font or window size, and when pages are added. */
  import { page } from '$app/state';
  import { PAGES, link, calm } from '#lib/site.js';
  import { convert } from '#lib/shibo.js';
  import { palette, paintBar } from '#lib/app-state.svelte.js';
  import { onMount, tick } from 'svelte';

  let mode = $state('row');          // 'row' | 'stack' | 'compact'
  let open = $state(false);
  let sans = $state(false);
  let mac = $state(false);
  let navEl, menuBtn;

  const current = $derived.by(() => {
    const here = (page.route.id || '/').replace(/^\/word\/.*/, '/dictionary');   // a word's page is part of the dictionary
    if (here.startsWith('/ringa')) return '/ringa/';
    if (here.startsWith('/learn')) return '/learn';
    if (here.startsWith('/texts')) return '/texts';
    return here;
  });

  async function fit() {
    if (!navEl) return;
    const fits = () => navEl.scrollWidth <= navEl.clientWidth + 1;
    mode = 'row'; await tick();
    if (fits()) return;
    mode = 'stack'; await tick();
    if (fits()) return;
    mode = 'compact';
  }

  onMount(() => {
    sans = document.documentElement.dataset.shiboFont === 'sans';
    mac = /Mac|iPhone|iPad/.test(navigator.platform);
    fit();
    let q = 0;
    const onResize = () => { cancelAnimationFrame(q); q = requestAnimationFrame(fit); };
    addEventListener('resize', onResize);
    document.fonts?.ready.then(fit);
    const onKey = (e) => { if (e.key === 'Escape' && open && !palette.open) { open = false; menuBtn?.focus(); } };
    document.addEventListener('keydown', onKey);
    return () => { removeEventListener('resize', onResize); document.removeEventListener('keydown', onKey); };
  });

  // close the menu after a navigation
  $effect(() => { page.url.pathname; open = false; });

  /* swap something on <html> inside a view transition, with the page itself held still */
  function flip(apply, from) {
    const root = document.documentElement;
    if (!document.startViewTransition || calm()) return apply();
    root.classList.add('vt-flip');
    const t = document.startViewTransition(apply);
    if (from) {
      const r = from.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      t.ready.then(() => root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' }));
    }
    t.finished.finally(() => root.classList.remove('vt-flip'));
  }

  function toggleTheme(e) {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    flip(() => {
      root.dataset.theme = dark ? 'light' : 'dark';
      paintBar(root.dataset.theme);
      try { localStorage.setItem('ringa-theme', root.dataset.theme); } catch {}
    }, e.currentTarget);
  }

  function toggleFont() {
    const root = document.documentElement;
    flip(() => {
      sans = !sans;
      root.dataset.shiboFont = sans ? 'sans' : 'regular';
      try { localStorage.setItem('ringa-shibo-font', root.dataset.shiboFont); } catch {}
    });
    fit();
  }
</script>

<header class="top {mode}" class:open>
  <div class="wrap bar">
    <a class="brand" href={link('/')} aria-label="Ringa home">
      <span class="stamp" aria-hidden="true"><span class="sh">{convert('ri')}</span></span>
      <span class="name">Ringa</span>
    </a>
    <nav class="nav" id="nav" aria-label="Main" bind:this={navEl}>
      {#each PAGES as [href, label]}
        <a href={link(href)} aria-current={href === current ? 'page' : undefined}>
          {label}
          {#if href === current}
            <svg class="mark" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8.5c14-5 27-5.6 41-3.2 13 2.2 27 3.4 55-2.8" /></svg>
          {/if}
        </a>
      {/each}
    </nav>
    <div class="tools">
      <button class="tool find" onclick={() => { open = false; palette.open = true; }} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K /" aria-label="Search" title="Search ({mac ? '⌘' : 'Ctrl '}K or /)">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6" /><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" /></svg>
        <span class="fl">Search</span>
      </button>
      <button class="menu" bind:this={menuBtn} aria-expanded={open} aria-controls="nav" onclick={() => (open = !open)}>
        <span class="bars" aria-hidden="true"></span><span class="menu-label">Menu</span>
      </button>
      <button class="tool font" aria-pressed={sans} onclick={toggleFont} title="Shibo script style" aria-label="Shibo style: {sans ? 'Sans' : 'Regular'}. Switch">
        <span class="sh" aria-hidden="true">{convert('shi')}</span><span class="tl">{sans ? 'Sans' : 'Regular'}</span>
      </button>
      <button class="tool theme" onclick={toggleTheme} aria-label="Switch light or dark">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2" /><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" /></svg>
      </button>
    </div>
  </div>
</header>

<style>
  .top { position: relative; z-index: 20; padding: 14px 0 6px; }
  .bar { display: flex; align-items: center; gap: 10px 26px; flex-wrap: nowrap; }
  .brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: var(--ink); flex: none; }
  .brand .name { font: 400 28px/1 var(--display); letter-spacing: -.01em; }
  .stamp { position: relative; display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; background: var(--pink-ink); transition: transform .5s var(--ease-spring); }
  .stamp::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--yellow); mix-blend-mode: var(--overprint); transform: translate(5px, -4px) scale(.72); transition: transform .5s var(--ease-spring); }
  .stamp .sh { position: relative; z-index: 1; font-size: 26px; line-height: 1; color: #1d1a3a; transform: translateY(-1px); }
  .brand:hover .stamp { transform: rotate(-14deg); }
  .brand:hover .stamp::after { transform: translate(-5px, 4px) scale(.72); }

  .nav { display: flex; align-items: center; gap: 2px; flex: 1 1 auto; overflow: hidden; }
  /* pushed right with an auto margin, not flex-end, so an overflow is measurable (scrollWidth) */
  .row .nav a:first-child { margin-left: auto; }
  .nav a { position: relative; flex: none; padding: 8px 10px 10px; color: var(--ink); text-decoration: none; font-weight: 700; font-size: 15.5px; white-space: nowrap; border-radius: 8px; transition: background-color .15s; }
  .nav a:hover { background: var(--faint); }
  .nav a[aria-current="page"] { color: var(--ink); }
  .mark { position: absolute; left: 6px; right: 6px; bottom: 1px; width: calc(100% - 12px); height: 9px; overflow: visible; view-transition-name: navmark; }
  .mark path { fill: none; stroke: var(--pink-ink); stroke-width: 4.5; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  @media (prefers-reduced-motion: no-preference) {
    .mark path { stroke-dasharray: 120; animation: draw .6s .1s var(--ease-out) both; }
  }
  @keyframes draw { from { stroke-dashoffset: 120; } to { stroke-dashoffset: 0; } }

  .tools { display: flex; align-items: center; gap: 8px; flex: none; margin-left: auto; }
  .tool { display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 12px; border: 2px solid var(--line); border-radius: 999px; background: transparent; cursor: pointer; font: 700 14px var(--text); transition: border-color .15s, transform .25s var(--ease-spring); }
  .tool:hover { border-color: var(--ink); }
  .tool:active { transform: scale(.94); }
  .tool .sh { font-size: 22px; line-height: 1; color: var(--blue); }
  .find { background: var(--ink); border-color: var(--ink); color: var(--paper); }
  .find svg { transition: transform .4s var(--ease-spring); }
  .find:hover svg { transform: rotate(-14deg) scale(1.12); }
  .theme { width: 40px; padding: 0; justify-content: center; }
  .theme svg { transition: transform .6s var(--ease-spring); }
  .theme:hover svg { transform: rotate(180deg); }
  .menu { display: none; align-items: center; gap: 8px; height: 40px; padding: 0 14px 0 12px; border: 0; border-radius: 999px; background: var(--ink); color: var(--paper); font: 700 14px var(--text); cursor: pointer; }
  .bars { position: relative; width: 16px; height: 2px; background: currentColor; border-radius: 2px; transition: background-color .2s; }
  .bars::before, .bars::after { content: ""; position: absolute; left: 0; width: 16px; height: 2px; background: currentColor; border-radius: 2px; transition: transform .3s var(--ease-spring); }
  .bars::before { transform: translateY(-5px); }
  .bars::after { transform: translateY(5px); }
  .open .bars { background: transparent; }
  .open .bars::before { transform: rotate(45deg); }
  .open .bars::after { transform: rotate(-45deg); }

  /* one row: the menu needs the room, so Search is its icon only */
  .row .fl, .compact .fl { display: none; }
  .row .find, .compact .find { width: 40px; padding: 0; justify-content: center; }

  /* nav on its own row */
  .stack .bar { flex-wrap: wrap; }
  .stack .nav { order: 3; flex: 1 0 100%; justify-content: flex-start; margin-inline: -10px; }

  /* nav behind the Menu button */
  .compact .bar { flex-wrap: wrap; }
  .compact .menu { display: inline-flex; }
  .compact .nav {
    order: 3; flex: 1 0 100%; flex-direction: column; align-items: stretch; gap: 0;
    justify-content: flex-start; max-height: 0; visibility: hidden; transition: max-height .45s var(--ease-out), visibility 0s .45s; }
  .compact.open .nav { max-height: 640px; visibility: visible; transition: max-height .5s var(--ease-out), visibility 0s; }
  .compact .nav a { font: 400 26px/1.2 var(--display); padding: 10px 2px; border-bottom: 2px dashed var(--line); border-radius: 0; }
  .compact .nav a:first-child { margin-top: 10px; }
  .compact .nav a:hover { background: none; color: var(--blue); }
  .compact .mark { left: 2px; right: auto; width: 4.5em; bottom: 4px; }
  @media (prefers-reduced-motion: no-preference) {
    .compact.open .nav a { animation: menu-in .45s var(--ease-out) both; }
    .compact.open .nav a:nth-child(2) { animation-delay: .03s; }
    .compact.open .nav a:nth-child(3) { animation-delay: .06s; }
    .compact.open .nav a:nth-child(4) { animation-delay: .09s; }
    .compact.open .nav a:nth-child(5) { animation-delay: .12s; }
    .compact.open .nav a:nth-child(6) { animation-delay: .15s; }
    .compact.open .nav a:nth-child(7) { animation-delay: .18s; }
    .compact.open .nav a:nth-child(8) { animation-delay: .21s; }
    .compact.open .nav a:nth-child(9) { animation-delay: .24s; }
  }
  @keyframes menu-in { from { opacity: 0; transform: translateX(-18px); } }

  @media (max-width: 420px) {
    .compact .menu-label { display: none; }
    .compact .menu { padding: 0 12px; }
    .compact .tl { display: none; }
    .tools { gap: 6px; }
    .tool { padding: 0 9px; }
    .theme { padding: 0; }
    .brand .name { font-size: 25px; }
  }
  /* the smallest phones: the stamp alone is the way home */
  @media (max-width: 350px) { .brand .name { display: none; } }
</style>
