<script>
  /* The one play button for spoken Ringa.

       <Say text="kato" />                                 a round speaker button
       <Say text="Apo obu mi su eda." label="Hear it" />   the same with words on it

     text      any Ringa: a word, a sentence, Shibo; prefixes and suffixes may keep their hyphen
     onword, onbeat, onend   passed on to say() in voice.js, to light up what is being said
     Press again while it speaks to stop. The press after a full play is slow, the next one normal. */
  import { onDestroy } from 'svelte';
  import { say, hush } from '#lib/voice.js';

  let { text, label = '', class: cls = '', onword, onbeat, onend } = $props();
  let mode = $state('idle');          // idle | loading | playing | failed
  let slow = $state(false);           // how the next press speaks
  let alive = true, run = 0;

  $effect(() => { text; slow = false; });

  async function press() {
    if (mode === 'loading' || mode === 'playing') { hush(); run++; mode = 'idle'; return; }
    const mine = ++run;
    const pace = slow;
    mode = 'loading';
    try {
      await say(text, {
        slow: pace, onword, onbeat,
        onend(whole) {
          if (alive && mine === run) { mode = 'idle'; if (whole) slow = !pace; }
          onend?.(whole);
        },
      });
      if (alive && mine === run && mode === 'loading') mode = 'playing';
    } catch {
      if (alive && mine === run) mode = 'failed';
    }
  }
  onDestroy(() => { alive = false; if (mode === 'playing' || mode === 'loading') hush(); });

  const hint = $derived(mode === 'failed' ? 'The voice did not load. Press to try again' : mode === 'idle' ? (slow ? 'Hear it slowly' : 'Hear it') : 'Stop');
</script>

<button type="button" class="say {cls}" class:btn={label} class:ghost={label} class:small={label} class:round={!label} data-mode={mode} data-slow={slow || undefined}
  title={hint} aria-label="{hint}: {text}" aria-busy={mode === 'loading'} onclick={press}>
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path class="horn" d="M3.2 9.3h3.6L12.2 5v14l-5.4-4.3H3.2z" />
    <path class="wave w1" d="M15.2 9.2a4 4 0 0 1 0 5.6" />
    <path class="wave w2" d="M17.9 6.6a7.7 7.7 0 0 1 0 10.8" />
    <path class="cross" d="m16 9.5 5 5m0-5-5 5" />
  </svg>
  {#if label}<span>{mode === 'failed' ? 'Try again' : mode === 'playing' ? 'Stop' : slow ? 'Slower' : label}</span>{/if}
</button>

<style>
  .round { position: relative; display: inline-grid; place-items: center; flex: none; width: 38px; height: 38px; padding: 0; border: 0; border-radius: 50%; background: var(--faint); color: var(--ink); cursor: pointer; vertical-align: middle; transition: background-color .2s, color .2s, transform .3s var(--ease-spring); }
  .round::after { content: ""; position: absolute; inset: -3px; }      /* a 44 px target for thumbs */
  .round:hover { background: var(--yellow); color: var(--on-yellow); transform: rotate(-6deg) scale(1.06); }
  .round:active { transform: scale(.92); }
  .round[data-mode="playing"] { background: var(--pink-ink); color: #1d1a3a; }
  svg { flex: none; overflow: visible; }
  .horn { fill: currentColor; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; }
  .wave, .cross { fill: none; stroke: currentColor; stroke-width: 2.3; stroke-linecap: round; }
  .cross { display: none; }
  [data-slow] .w2 { opacity: .28; }
  [data-mode="failed"] .wave { display: none; }
  [data-mode="failed"] .cross { display: inline; }
  [data-mode="loading"] .wave { animation: pulse .9s ease-in-out infinite; }
  [data-mode="playing"] .wave { animation: pulse .5s ease-in-out infinite; }
  .wave.w2 { animation-delay: .14s !important; }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .15; } }
</style>
