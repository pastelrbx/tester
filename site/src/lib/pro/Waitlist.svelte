<script>
  /* The waitlist. Nothing is sent or saved: it is a queue of mouths that goes home when you ask nicely. */
  import { tick } from 'svelte';
  import { fly, scale } from 'svelte/transition';
  import { link, calm } from '#lib/site.js';
  import { speak } from './mouth.svelte.js';

  const STEPS = [
    { n: '8,300,000,001', t: 'Everyone else on Earth signed up just before you.', line: Array(24).fill('m') },
    { n: '2', t: 'That worked. They all went home, except a cat.', line: ['c'] },
    { n: '3', t: 'The cat has let a friend in.', line: ['c', 'c'] },
    { n: '1', t: 'Both cats fell asleep. You are at the front.', line: ['z', 'z'] },
  ];
  let name = $state(''), who = $state(''), at = $state(-1), panel = $state();
  const step = $derived(STEPS[at]);
  const ms = (n) => (calm() ? 0 : n);

  async function go(to) { at = to; await tick(); panel?.focus({ preventScroll: true }); }
  function join(e) { e.preventDefault(); who = name.trim(); go(0); }
  function please() { speak('Po!'); go(at + 1); }
</script>

{#snippet head(kind)}
  <svg viewBox="-34 -26 68 52" aria-hidden="true">
    {#if kind === 'm'}
      <path d="M-30-3C-20-14-10-19-4-17L0-14 4-17C10-19 20-14 30-3 18 22-18 22-30-3Z" fill="var(--throat)" /><path d="M-20-2Q0-8 20-2 10 9 0 9T-20-2Z" fill="var(--tooth)" />
    {:else}
      <g fill="none" stroke="var(--throat)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0-6V1C0 9-13 11-15 3M0 1C0 9 13 11 15 3M-19-3-32-7M-19 3-32 4M19-3 32-7M19 3 32 4" />
      </g>
      <path d="M-6-13H6L0-5Z" fill="var(--throat)" />
      {#if kind === 'z'}<text x="13" y="-13" font-size="15" font-weight="900" fill="var(--throat)">z</text>{/if}
    {/if}
  </svg>
{/snippet}

{#if at < 0}
  <form onsubmit={join}>
    <label for="who">What should we shout when it is your turn?</label>
    <div class="row">
      <input id="who" bind:value={name} maxlength="24" autocomplete="off" placeholder="Your name" required />
      <button class="cta">Join the waitlist</button>
    </div>
    <p class="small">Your name stays on this page. We have no server to send it to.</p>
  </form>
{:else}
  <div class="panel" bind:this={panel} tabindex="-1" aria-live="polite">
    {#if step}
      {#key at}
        <p class="you">{who}, you are number</p>
        <p class="n" class:long={at === 0} in:scale={{ start: .7, duration: ms(350) }}>{step.n}</p>
        <p class="t">{step.t}</p>
      {/key}
      <div class="line">
        {#each step.line as kind, i (i + kind)}
          <span class:cat={kind !== 'm'} out:fly={{ y: -80, x: (i % 5 - 2) * 30, duration: ms(400), delay: ms(i * 14) }} in:fly={{ y: 40, duration: ms(300), delay: ms(at ? 400 : i * 20) }}>{@render head(kind)}</span>
        {/each}
      </div>
      {#if at < STEPS.length - 1}
        <button class="cta" onclick={please}>{at === 0 ? 'Say “po” (please)' : 'Say “po” again'}</button>
      {:else}
        <button class="cta" onclick={() => go(STEPS.length)}>Go in</button>
      {/if}
    {:else}
      <p class="n word" in:scale={{ start: .7, duration: ms(400) }}>Verukon!</p>
      <p class="t">Welcome, {who}. There was never a waitlist. Ringa is a real language, it is free, and it has been open the whole time.</p>
      <p class="links">
        <a class="cta" href={link('/learn/01-sounds')}>Start lesson 1</a>
        <a href={link('/dictionary')}>Open the dictionary</a>
        <a href={link('/translator')}>Translate something</a>
      </p>
    {/if}
  </div>
{/if}

<style>
  label { display: block; margin-bottom: 14px; font-weight: 650; font-size: clamp(18px, 1.8vw, 22px); }
  .row { display: flex; flex-wrap: wrap; gap: 10px; max-width: 640px; }
  input { flex: 1 1 240px; height: 60px; padding: 0 22px; border: 0; border-radius: 30px; background: var(--tooth); color: var(--throat); font-size: 19px; font-weight: 550; }
  input::placeholder { color: #8a5a62; opacity: 1; }
  .small { margin: 14px 0 0; font-size: 15px; }
  .panel { outline: none; }
  .panel p { margin: 0; }
  .you { font-weight: 650; font-size: clamp(18px, 1.8vw, 22px); }
  .n { font-weight: 900; font-stretch: 125%; line-height: .95; letter-spacing: -.045em; font-size: clamp(88px, 17vw, 250px); transform-origin: 0 60%; }
  .n.long { font-size: clamp(38px, 9.6vw, 142px); padding: .12em 0; }
  .n.word { font-size: clamp(56px, 13vw, 190px); padding-bottom: .1em; }
  .panel .t { font-size: clamp(18px, 1.8vw, 22px); font-weight: 550; max-width: 46ch; }
  .line { display: flex; flex-wrap: wrap; align-content: flex-end; gap: 6px 10px; min-height: 100px; margin: 22px 0 26px; }
  .line span { width: 58px; }
  .line .cat { width: 124px; }
  .line svg { display: block; width: 100%; overflow: visible; }
  .panel .links { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 28px; margin-top: 28px; }
  .links a:not(.cta) { font-weight: 700; }
</style>
