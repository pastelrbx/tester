<script>
  /* The shelf of reading texts. Each text has its own page: texts/[id]/. */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import PageHead from '#lib/components/PageHead.svelte';
  import TextCover from '#lib/components/TextCover.svelte';
  import { LEVELS, readTexts } from '#lib/texts.js';
  import { link } from '#lib/site.js';
  let { data } = $props();
  let read = $state([]);

  onMount(() => {
    read = readTexts();
    // the texts used to sit on this one page: texts#graduation still finds its text
    const id = location.hash.slice(1);
    if (data.texts.some((t) => t.id === id)) goto(link('/texts/' + id), { replaceState: true });
  });
</script>

<svelte:head>
  <title>Read Ringa · stories, dialogues and poems · Ringa</title>
  <meta name="description" content="Stories, dialogues, poems, a song and a recipe in Ringa, from easy to hard, with English, word-by-word glosses and the Shibo script." />
</svelte:head>

<PageHead title="Read real Ringa" shibo="rese">
  Stories, dialogues, poems, a lullaby and a pancake recipe, from the first greetings to whole tales. Every text has the English beside it, a gloss under each word and the Shibo script when you want them.
</PageHead>

<div class="wrap">
  {#each LEVELS as [n, title, about]}
    {@const row = data.texts.filter((t) => t.level === n)}
    <section aria-labelledby="level-{n}">
      <header>
        <span class="num" aria-hidden="true">{n}</span>
        <div><h2 id="level-{n}">{title}</h2><p>{about}</p></div>
      </header>
      <ul>
        {#each row as t (t.id)}<li id={t.id}><TextCover text={t} shelved read={read.includes(t.id)} /></li>{/each}
      </ul>
    </section>
  {/each}
</div>

<style>
  section { padding: clamp(22px, 3vw, 34px) 0 clamp(34px, 5vw, 60px); border-top: 3px solid var(--ink); }
  header { display: flex; align-items: flex-start; gap: 18px; margin-bottom: clamp(18px, 2.5vw, 28px); }
  .num { flex: none; min-width: 1.35em; font: 400 clamp(44px, 5vw, 60px)/.95 var(--display); color: var(--pink-ink); text-align: center; }
  h2 { margin: 0; font-size: clamp(26px, 3vw, 36px); }
  header p { margin: 4px 0 0; color: var(--muted); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 42vw), 1fr)); gap: clamp(26px, 3vw, 38px) clamp(18px, 2.6vw, 34px); }
  @media (max-width: 340px) { ul { grid-template-columns: 1fr; } }
</style>
