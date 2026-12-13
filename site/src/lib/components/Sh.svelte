<script>
  /* Ringa text in the Shibo script. Decorative by default (the Latin is next to it). */
  import { convert } from '#lib/shibo.js';
  let { text, class: cls = '', label = false, tag = 'span' } = $props();
  const glyphs = $derived(convert(text));
</script>

{#if label}
  <svelte:element this={tag} class="sh {cls}" role="img" aria-label={text} title={text}>{glyphs}</svelte:element>
{:else}
  <svelte:element this={tag} class="sh {cls}" aria-hidden="true" title={text}>{glyphs}</svelte:element>
{/if}
