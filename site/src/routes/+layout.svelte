<script>
  import '@fontsource/bagel-fat-one/latin-400.css';
  import '@fontsource/zen-maru-gothic/latin-500.css';
  import '@fontsource/zen-maru-gothic/latin-700.css';
  import '@fontsource/zen-maru-gothic/latin-ext-500.css';
  import '@fontsource/zen-maru-gothic/latin-ext-700.css';
  import '@fontsource/m-plus-1-code/latin-500.css';
  import '#lib/styles/global.css';
  import Header from '#lib/components/Header.svelte';
  import Footer from '#lib/components/Footer.svelte';
  import SearchPalette from '#lib/components/SearchPalette.svelte';
  import Notices from '#lib/components/Notices.svelte';
  import { palette } from '#lib/app-state.svelte.js';
  import { onNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { calm } from '#lib/site.js';

  let { children } = $props();
  const bare = $derived(page.route.id === '/pro');      // the joke product page brings its own header and footer

  /* Page changes slide like a new sheet coming off the press (View Transitions API).
     Same-page hash links and reduced motion skip it. */
  onNavigate((nav) => {
    if (!document.startViewTransition || calm()) return;
    if (nav.from?.url.pathname === nav.to?.url.pathname) return;
    const root = document.documentElement;
    return new Promise((done) => {
      root.classList.add('vt-page');
      const t = document.startViewTransition(async () => { done(); await nav.complete; });
      t.finished.finally(() => root.classList.remove('vt-page'));
    });
  });
</script>

<a class="skip" href="#main">Skip to the content</a>
{#if !bare}<Header />{/if}
<main id="main" tabindex="-1">
  {#key palette.turn}{@render children()}{/key}
</main>
{#if !bare}<Footer />{/if}
<SearchPalette />
<Notices />

<style>
  .skip { position: absolute; left: 12px; top: -60px; z-index: 50; background: var(--yellow); color: var(--on-yellow); padding: 8px 14px; border-radius: 8px; font-weight: 700; }
  .skip:focus { top: 12px; }
  main { view-transition-name: page; outline: none; }
  :global(:root.vt-flip) main { view-transition-name: none; }
  :global(:root.vt-flip .mark) { view-transition-name: none; }
</style>
