<script>
  import { PAGES, link, REPO } from '#lib/site.js';
  import { convert } from '#lib/shibo.js';
  import { install, watchInstall, askInstall } from '#lib/app-state.svelte.js';
  import { onMount } from 'svelte';

  let ios = $state(false);
  let saved = $state(false);          // the offline copy is on this device
  onMount(() => {
    ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    navigator.serviceWorker?.ready.then(() => (saved = true));
    return watchInstall();
  });
</script>

<footer class="foot">
  <div class="wrap">
    <p class="big" aria-hidden="true"><span class="sh">{convert('ringa')}</span></p>
    <div class="cols">
      <p class="about"><b>Ringa</b> is a small constructed language that sounds like Japanese and borrows its words from everywhere. <b>Shibo</b> is its script. Everything here is built from the data in the repository, and <a href="{link('/downloads')}#free">free to use</a> for anything, no credit needed.</p>
      <nav aria-label="Footer">
        {#each PAGES as [href, label]}<a href={link(href)}>{label}</a>{/each}
        <a href="{REPO}/tree/main/data">Source on GitHub</a>
        <a href={link('/pro')}>Ringa Pro™ <span class="new">now with *insert buzzword*</span></a>
      </nav>
    </div>
    {#if saved}
      <p class="app">
        <span>This site is saved on your device and works offline.</span>
        {#if install.prompt}
          <button class="btn small" onclick={askInstall}>Install as an app</button>
        {:else if ios && !install.installed}
          <span>To install it, open the Share menu and choose Add to Home Screen.</span>
        {/if}
      </p>
    {/if}
  </div>
</footer>

<style>
  .foot { margin-top: clamp(40px, 6vw, 80px); padding: 0 0 40px; overflow: hidden; }
  .big { margin: 0; font-size: clamp(90px, 22vw, 260px); line-height: 1; color: var(--blue); opacity: .9; padding-bottom: .08em; pointer-events: none; white-space: nowrap; }
  .big .sh { display: inline-block; mix-blend-mode: var(--overprint); }
  .cols { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 24px 48px; padding-top: 22px; border-top: 3px solid var(--ink); }
  .about { color: var(--muted); font-size: 15px; max-width: 48ch; margin: 0; }
  .about b, .about a { color: var(--ink); }
  nav { display: flex; flex-wrap: wrap; gap: 6px 18px; align-content: flex-start; }
  nav a { color: var(--ink); font-weight: 700; font-size: 15px; text-decoration: none; }
  nav a:hover { color: var(--blue); text-decoration: underline; }
  .new { display: inline-block; margin-left: 4px; padding: 1px 8px; border-radius: 4px 9px 5px 8px; background: var(--yellow); color: var(--on-yellow); font-size: 13px; }
  .app { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; margin: 24px 0 0; color: var(--muted); font-size: 15px; }
  @media (max-width: 720px) { .cols { grid-template-columns: minmax(0, 1fr); } }
</style>
