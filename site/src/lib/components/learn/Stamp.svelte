<script>
  /* A lesson's ink stamp: its word in Shibo inside a double ring. Empty until the lesson is done.
     `fresh` plays the thump. `ink` 1-4 is the part of the course. */
  import { convert } from '#lib/shibo.js';
  let { word, ink = 1, done = true, fresh = false, tilt = -8 } = $props();
  const glyphs = $derived(convert(word));
  const n = $derived(Math.max(2, Array.from(glyphs).length));
</script>

<span class="stamp ink{ink}" class:done class:fresh style="--n:{n}; --tilt:{tilt}deg" aria-hidden="true">
  {#if done}<span class="sh">{glyphs}</span>{/if}
</span>

<style>
  .stamp { --size: var(--stamp, 84px); --c: var(--blue); position: relative; flex: none; display: grid; place-items: center; width: var(--size); height: var(--size); border-radius: 50%; border: 2px dashed var(--line); }
  .ink2 { --c: var(--pink); } .ink3 { --c: var(--green); } .ink4 { --c: var(--ink); }
  .done { border: calc(var(--size) * .045) solid var(--c); color: var(--c); transform: rotate(var(--tilt)); mix-blend-mode: var(--overprint);
    /* worn ink: a few spots where the rubber did not touch the paper */
    mask-image: radial-gradient(circle at 22% 78%, transparent 0 3%, #000 5%), radial-gradient(circle at 81% 30%, transparent 0 2%, #000 4%), radial-gradient(circle at 60% 90%, transparent 0 2.5%, #000 5%);
    mask-composite: intersect; }
  .done::after { content: ""; position: absolute; inset: calc(var(--size) * .045); border-radius: 50%; border: calc(var(--size) * .018) solid var(--c); }
  .sh { font-size: calc(var(--size) * .74 / var(--n)); line-height: 1; white-space: nowrap; letter-spacing: 0; }
  .fresh { animation: thump .6s .25s cubic-bezier(.2, 1.4, .4, 1) both; }
  @keyframes thump {
    0% { transform: rotate(calc(var(--tilt) + 14deg)) scale(2.6); opacity: 0; }
    45% { transform: rotate(var(--tilt)) scale(.92); opacity: 1; }
    100% { transform: rotate(var(--tilt)) scale(1); }
  }
</style>
