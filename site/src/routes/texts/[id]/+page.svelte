<script>
  import TextReader from '#lib/components/TextReader.svelte';
  let { data } = $props();
</script>

<svelte:head>
  <title>{data.text.title} ({data.text.english}) · Ringa</title>
  <meta name="description" content="{data.text.intro} A Ringa text with English, word-by-word gloss and the Shibo script." />
</svelte:head>

<!-- a new text starts from a clean page: no open word, no running read-along -->
{#key data.text.id}<TextReader text={data.text} prev={data.prev} next={data.next} />{/key}
