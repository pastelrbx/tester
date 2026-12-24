<script>
  /* The syllable pad: tap a consonant, then a vowel. Voiced consonants sit under their
     voiceless partners, as in Shibo. Keys act on touch-down, so two thumbs can type fast.
     marks colours the keys: { heads: { k: 'near' }, stems: { a: 'hit' } }. */
  let { onkey, onback, pend = '', marks = { heads: {}, stems: {} }, children } = $props();

  const HEADS = ['p', 't', 'k', 'f', 's', 'sh', 'ts', 'ch', 'b', 'd', 'g', 'v', 'z', 'j', 'dz', 'h', 'm', 'n', 'ny', 'w', 'r', 'y', '-n'];
  const STEMS = ['a', 'e', 'i', 'o', 'u'];
  const SAY = { hit: 'right place', near: 'elsewhere in the word', miss: 'not in the word' };
  const say = (k, m) => (k === '-n' ? 'final n' : k) + (m ? ', ' + SAY[m] : '');

  let touched = 0;
  const down = (act) => (e) => { if (e.button) return; e.preventDefault(); touched = e.timeStamp; act(); };
  /* Enter, Space and screen readers send a click without a touch-down */
  const click = (act) => (e) => { if (e.timeStamp - touched > 700 || e.detail === 0) act(); };
</script>

<div class="pad" role="group" aria-label="Syllable pad: a consonant, then a vowel">
  {#each HEADS as k}
    <button class="key {marks.heads[k] || ''}" class:on={pend === k} class:hook={k === '-n'} aria-label={say(k, marks.heads[k])}
      onpointerdown={down(() => onkey(k))} onclick={click(() => onkey(k))}>{k}</button>
  {/each}
  <button class="key act" aria-label="Delete" onpointerdown={down(onback)} onclick={click(onback)}>
    <svg width="22" height="18" viewBox="0 0 24 20" aria-hidden="true"><path d="M8 2h13v16H8L1.5 10z M12 7l5 6 M17 7l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" /></svg>
  </button>
  {#each STEMS as k}
    <button class="key vowel {marks.stems[k] || ''}" aria-label={say(k, marks.stems[k])}
      onpointerdown={down(() => onkey(k))} onclick={click(() => onkey(k))}>{k}</button>
  {/each}
  <div class="end">{@render children?.()}</div>
</div>

<style>
  .pad { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 5px; width: 100%; max-width: 480px; margin-inline: auto; user-select: none; -webkit-user-select: none; touch-action: none; }
  .key { position: relative; display: grid; place-items: center; height: 46px; padding: 0; border: 0; border-radius: 9px; background: var(--faint); color: var(--ink); font: 700 18px/1 var(--text); cursor: pointer; touch-action: none; -webkit-tap-highlight-color: transparent; transition: transform .2s var(--ease-spring), background-color .25s; }
  .key:hover { background: var(--line); }
  .key:active { transform: scale(.9); transition-duration: 0s; }
  .key.on { background: var(--ink); color: var(--paper); }
  .key.vowel { background: var(--blue-tint); }
  .key.vowel:hover { background: color-mix(in srgb, var(--blue-tint), var(--blue) 25%); }
  .key.act { background: transparent; box-shadow: inset 0 0 0 2px var(--line); }
  .key.hit { background: var(--g-hit); color: var(--on-yellow); }
  .key.near { background: var(--g-near); color: var(--on-yellow); }
  .key.miss { background: transparent; color: var(--muted); box-shadow: inset 0 0 0 1.5px var(--line); text-decoration: line-through; }
  .key.on.miss, .key.on.hit, .key.on.near { box-shadow: 0 0 0 3px var(--ink); }
  .end { grid-column: span 3; display: grid; }
  .end :global(.btn) { min-height: 46px; height: 46px; padding: 0 6px; border-radius: 9px; touch-action: none; }
  .end :global(.btn)::before { transform: translate(3px, 3px); }
</style>
