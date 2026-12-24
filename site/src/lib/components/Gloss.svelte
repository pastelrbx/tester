<script>
  /* "Apo:apple|obu:OBJ|mi:I" -> word-by-word gloss. All-caps glosses are grammar:
     particles (OBJ, SUBJ...) in pink, prefixes (PAST-eat) in blue. */
  let { g, class: cls = '' } = $props();
  const parts = $derived(g.split('|').map((pair) => {
    const k = pair.indexOf(':');
    const w = pair.slice(0, k), gl = pair.slice(k + 1);
    return { w, gl, kind: gl !== 'I' && /^[A-Z?.]+$/.test(gl) ? 'p' : /^[A-Z]+-/.test(gl) ? 'x' : '' };
  }));
</script>

<div class="ilg {cls}">
  {#each parts as p, i (i)}<span class={p.kind} style="--i:{i}"><b>{p.w}</b><small>{p.gl}</small></span>{/each}
</div>
