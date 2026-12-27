<script>
  /* A reading text as a little printed booklet. Pointing at it lifts the cover and shows
     the title in Shibo on the first page. */
  import TextArt from './TextArt.svelte';
  import { convert } from '#lib/shibo.js';
  import { link } from '#lib/site.js';
  import { KIND, minutes, shelf } from '#lib/texts.js';
  let { text, read = false, label = '', shelved = false } = $props();
  let sheet, hot = $state(false);

  // only the cover that is opened (or was open last) takes part in the page transition
  function lift() {
    document.querySelectorAll('[data-cover]').forEach((el) => (el.style.viewTransitionName = 'none'));
    sheet.style.viewTransitionName = 'text-cover';
  }
</script>

<a class="cover" href={link('/texts/' + text.id)} onclick={lift}
  onpointerenter={() => (hot = true)} onpointerleave={() => (hot = false)} onfocus={() => (hot = true)} onblur={() => (hot = false)}>
  <span class="booklet">
    <span class="inside sh" aria-hidden="true">{convert(text.title)}</span>
    <span class="front" data-cover bind:this={sheet} style:view-transition-name={shelved && shelf.last === text.id ? 'text-cover' : null}><TextArt id={text.id} live={hot} /></span>
    {#if read}<span class="stamp">Read</span>{/if}
  </span>
  <span class="cap">
    {#if label}<span class="lab">{label}</span>{/if}
    <b lang="art-x-ringa">{text.title}</b>
    <span class="en">{text.english}</span>
    <span class="meta">{KIND[text.kind]}, {minutes(text.beats)} min</span>
  </span>
</a>

<style>
  .cover { display: block; color: var(--ink); text-decoration: none; }
  .booklet { position: relative; display: block; aspect-ratio: 1; perspective: 2800px; }
  .inside { position: absolute; inset: 0; display: grid; place-content: center; padding: 12% 8% 12% 45%; background: var(--sheet); color: var(--blue); font-size: clamp(17px, 1.7vw, 21px); line-height: 1.35; text-align: center; overflow-wrap: anywhere; border-radius: 3px 10px 10px 3px; box-shadow: inset 0 0 0 2px var(--line); overflow: hidden; }
  .front { position: absolute; inset: 0; border-radius: 3px 10px 10px 3px; overflow: hidden; transform-origin: left; transition: transform .55s var(--ease-out); backface-visibility: hidden; }
  .front::after { content: ""; position: absolute; inset: 0 auto 0 5%; width: 2px; background: #1d1a3a; opacity: .22; }
  .cover:hover .front, .cover:focus-visible .front { transform: rotateY(-64deg); }
  .cover:active .front { transform: rotateY(-80deg); }
  .stamp { position: absolute; right: -6px; bottom: 12px; padding: 3px 12px; border: 3px solid var(--green); border-radius: 8px; background: var(--paper); color: var(--green); font: 400 17px/1.2 var(--display); transform: rotate(-9deg); }
  .cap { display: block; padding-top: 12px; line-height: 1.35; }
  .cap > * { display: block; }
  .cap b { font: 400 21px/1.15 var(--display); overflow-wrap: anywhere; }
  .en { margin-top: 3px; }
  .meta { margin-top: 2px; font: 500 13px/1.4 var(--mono); color: var(--muted); }
  .lab { margin-bottom: 4px; font-size: 15px; color: var(--muted); }
  .cover:hover b { text-decoration: underline 2px var(--pink-ink); text-underline-offset: 4px; }
</style>
