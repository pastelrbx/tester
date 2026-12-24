<script>
  /* Two short notices at the bottom of the window: a new version of the site is out, and
     the connection is gone. The new version also arrives by itself: the next link that is
     followed loads it in full, so nobody stays on an old one. */
  import { onMount } from 'svelte';
  import { fly } from 'svelte/transition';
  import { updated } from '$app/state';
  import { beforeNavigate } from '$app/navigation';
  import { calm } from '#lib/site.js';

  let hidden = $state(false);        // the visitor closed the "new version" notice
  let offline = $state(false);
  let timer;

  // fetch the new version into the offline copy straight away
  $effect(() => {
    if (updated.current) navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
  });

  beforeNavigate((nav) => {
    if (!updated.current || nav.willUnload || !nav.to || (nav.type !== 'link' && nav.type !== 'goto')) return;
    if (nav.to.url.pathname === nav.from?.url.pathname) return;
    nav.cancel();
    location.href = nav.to.url.href;
  });

  onMount(() => {
    // a page that came from the offline copy may be behind: ask soon after opening, and when the connection is back
    const first = setTimeout(() => updated.check(), 3000);
    const gone = () => {
      if (!navigator.serviceWorker?.controller) return;      // nothing is saved yet, so do not promise it works
      offline = true;
      clearTimeout(timer);
      timer = setTimeout(() => (offline = false), 7000);
    };
    const back = () => { offline = false; updated.check(); };
    addEventListener('offline', gone);
    addEventListener('online', back);
    return () => { clearTimeout(first); clearTimeout(timer); removeEventListener('offline', gone); removeEventListener('online', back); };
  });

  const slip = () => (calm() ? { duration: 0 } : { y: 30, duration: 350 });
</script>

<div class="notices" role="status">
  {#if offline}
    <p class="note" transition:fly={slip()}>You are offline. Ringa still works; only sending a suggestion needs a connection.</p>
  {:else if updated.current && !hidden}
    <div class="note" transition:fly={slip()}>
      <span>There is a new version of this site.</span>
      <button class="go" onclick={() => location.reload()}>Load it</button>
      <button class="shut" onclick={() => (hidden = true)} aria-label="Close this notice">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m2.5 2.5 11 11m0-11-11 11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
      </button>
    </div>
  {/if}
</div>

<style>
  .notices { position: fixed; z-index: 60; inset: auto 16px calc(16px + env(safe-area-inset-bottom, 0px)); display: grid; justify-items: center; pointer-events: none; }
  .note { pointer-events: auto; display: flex; align-items: center; gap: 6px 14px; margin: 0; padding: 12px 16px 12px 20px; max-width: 560px; background: var(--ink); color: var(--paper); font-weight: 700; font-size: 15.5px; line-height: 1.4; border-radius: 6px 18px 6px 18px; box-shadow: 5px 5px 0 var(--pink-ink); }
  .go { flex: none; min-height: 36px; padding: 4px 14px; border: 0; border-radius: 999px; background: var(--yellow); color: var(--on-yellow); font-weight: 700; cursor: pointer; }
  .shut { flex: none; display: grid; place-items: center; width: 32px; height: 36px; margin-right: -8px; border: 0; background: none; cursor: pointer; }
  .note :focus-visible { outline-color: var(--pink-ink); }
</style>
