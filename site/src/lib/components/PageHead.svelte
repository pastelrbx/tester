<script>
  /* Page title, its Shibo spelling on a line of its own (never under the title's
     descenders), and the lede. The title prints with the two-plate "register" effect. */
  import Sh from './Sh.svelte';
  let { title, shibo, children } = $props();
</script>

<header class="pagehead">
  <div class="wrap">
    <h1 class="print">{title}</h1>
    {#if shibo}<Sh text={shibo} tag="p" class="shline brush" />{/if}
    {#if children}<p class="lede">{@render children()}</p>{/if}
  </div>
</header>
