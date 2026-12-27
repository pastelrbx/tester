<script>
  import PageHead from '#lib/components/PageHead.svelte';
  import DailyWord from '#lib/components/games/DailyWord.svelte';
  import ShiboSprint from '#lib/components/games/ShiboSprint.svelte';

  let { data } = $props();
  let sprinting = $state(false);
</script>

<svelte:head>
  <title>Games · Ringa</title>
  <meta name="description" content="Voruto, a daily Ringa word puzzle played in syllables, and Shibo sprint, a one-minute reading race. Free, in the browser." />
</svelte:head>

<PageHead title="Games" shibo="supiru">
  A new word every day, and a one-minute race through the script. <a href="#sprint">Go to Shibo sprint</a>
</PageHead>

<div class="games">
  <section class="wrap" aria-labelledby="voruto"><DailyWord words={data.words} busy={sprinting} /></section>
  <section class="wrap second" aria-labelledby="sprint"><ShiboSprint words={data.words} bind:active={sprinting} /></section>
</div>

<style>
  /* the marking inks: always light enough for dark ink on top, in both themes */
  .games { --g-hit: #5fd391; --g-near: var(--yellow); --g-miss: light-dark(#cfd0c7, #8f8da8); }
  .second { margin-top: clamp(56px, 8vw, 110px); }
  @media (max-width: 860px) {
    :global(main:has(.games) .pagehead) { padding: 16px 0 14px; }
    :global(main:has(.games) .pagehead h1) { font-size: 40px; }
    :global(main:has(.games) .pagehead .shline) { display: none; }
    :global(main:has(.games) .pagehead .lede) { margin-top: 8px; font-size: 16px; }
  }
</style>
