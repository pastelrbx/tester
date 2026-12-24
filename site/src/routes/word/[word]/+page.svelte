<script>
  /* One page per spelling. Homonyms (baru "bear", baru "ball") are numbered senses of one page. */
  import { fly } from 'svelte/transition';
  import { convert, units } from '#lib/shibo.js';
  import { link, strip, SITE_URL } from '#lib/site.js';
  import { wordRoute } from '#lib/words.js';
  import Say from '#lib/components/Say.svelte';

  let { data } = $props();
  const p = $derived(data.word);
  const many = $derived(p.s.length > 1);
  const bare = $derived(p.w.replace(/^-|-$/g, ''));

  /* the signs of the word, each with its sound; the final hook is narrower than a syllable */
  const signs = $derived(units(bare).filter((u) => u.l).map((u) => ({ s: u.s, l: u.l.replace(' (bare)', ''), hook: u.l === '-n' })));
  const width = $derived(signs.reduce((n, s) => n + (s.hook ? 0.55 : 1), 0));

  // what a shared link shows: the meanings without slang senses
  const plain = $derived(p.s.map((s) => strip(s.c ?? s.m)));
  const title = $derived(`${p.w}: ${plain.join(' / ')}`);
  const about = $derived.by(() => {
    const from = p.s[0].ety.slice(0, 3).map(([langs, form]) => `${langs[0]} ${strip(form)}`).join(', ');
    return `${many ? 'Ringa word with ' + p.s.length + ' meanings' : 'Ringa ' + p.s[0].pos}.${from ? ` Related to ${from}.` : ''} See it in Shibo, with its origin and example sentences.`;
  });
  const url = $derived(SITE_URL + wordRoute(p.w));

  const groups = $derived([
    ['set', 'Its gender set', 'The same word for any gender, for a man and for a woman.'],
    ['root', 'From the same root', ''],
    ['near', 'Next to it in the dictionary', ''],
    ['mix', 'Easy to mix up', 'One letter apart.'],
  ].filter(([k]) => p[k]));

  /* a sentence -> its words and the bits between them; every dictionary word links to its page */
  function pieces(ex) {
    return ex.r.split(/([A-Za-z][A-Za-z'-]*[A-Za-z']|[A-Za-z])/).map((t, i) => {
      if (i % 2 === 0) return { t };
      const low = t.toLowerCase(), root = ex.l && low in ex.l ? ex.l[low] : low;
      return { t, to: root || null, me: low === ex.t.toLowerCase() };
    });
  }
  const shiboOf = (r) => convert(r.replace(/[“”"‘’:;—–…]/g, ''));

  let said = $state('');
  let timer;
  function say(what) { said = what; clearTimeout(timer); timer = setTimeout(() => (said = ''), 1600); }
  async function copy(text, what) { try { await navigator.clipboard.writeText(text); say(what); } catch {} }
  async function share() {
    const here = location.origin + location.pathname;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: `${p.w} · Ringa`, text: title, url: here }); } catch {}
    } else copy(here, 'link');
  }
</script>

<svelte:head>
  <title>{title} · Ringa</title>
  <meta name="description" content={about} />
  <link rel="canonical" href={url} />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Ringa" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={about} />
  <meta property="og:url" content={url} />
  <meta property="og:image" content="{SITE_URL}/word-cards/{p.w}.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="{p.w} in Shibo, the Ringa script, with its meaning: {plain.join(' / ')}" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#snippet examples(list)}
  <ul class="ex">
    {#each list as ex}
      <li>
        <Say text={ex.r} class="hear" />
        <p class="ri" lang="art-x-ringa">{#each pieces(ex) as t}{#if t.me}<mark>{t.t}</mark>{:else if t.to}<a href={link(wordRoute(t.to))}>{t.t}</a>{:else}{t.t}{/if}{/each}</p>
        <p class="sh" aria-hidden="true">{shiboOf(ex.r)}</p>
        <p class="en">{ex.e}</p>
        <p class="src">
          {#if ex.f}<span class="built"><b>{ex.t.toLowerCase()}</b> = {#each ex.f as part, i}{i ? ' + ' : ''}{#if part === p.w}{part}{:else}<a href={link(wordRoute(part))}>{part}</a>{/if}{/each}</span>{/if}
          {#if ex.href}<a class="from" href={ex.href.includes('#') ? link(ex.href.split('#')[0]) + '#' + ex.href.split('#')[1] : link(ex.href)}>{ex.src}</a>{:else}<span class="from">{ex.src}</span>{/if}
        </p>
      </li>
    {/each}
  </ul>
{/snippet}

{#snippet origin(s)}
  {#if s.ety.length}
    <dl class="ety">
      {#each s.ety as [langs, form]}
        <div><dt>{langs.join(', ')}</dt><dd>{@html form}</dd></div>
      {/each}
    </dl>
  {/if}
  {#if s.note}<p class="note">{@html s.note}</p>{/if}
{/snippet}

<div class="wrap">
  {#key p.w}
    <article class="word part{p.s[0].part}">
      <div class="plate">
        <div class="disc" aria-hidden="true"></div>
        <ol class="signs" style="--n:{width}" aria-label="{bare} in Shibo, sign by sign">
          {#each signs as s, i}
            <li class:hook={s.hook} style="--i:{i}"><span class="sh" aria-hidden="true">{s.s}</span><small>{s.l}</small></li>
          {/each}
        </ol>
      </div>

      <div class="head">
        <p class="crumb"><a href={link('/dictionary')}>Dictionary</a><span class="slash" aria-hidden="true">/</span>{[...new Set(p.s.map((s) => s.sec))].join(' and ')}</p>
        <h1 class="print" class:long={p.w.length > 8}>{p.w}</h1>
        {#if many}
          <ol class="senses">
            {#each p.s as s, i}<li><a href="#sense-{i + 1}"><b>{@html s.m}</b></a> <span class="pos">{s.pos}</span></li>{/each}
          </ol>
        {:else}
          <p class="meaning"><b>{@html p.s[0].m}</b> <span class="pos">{p.s[0].pos}</span></p>
          {#if p.s[0].n}<p class="usage">{@html p.s[0].n}</p>{/if}
        {/if}
        <div class="acts">
          <Say text={bare} label="Hear it" />
          <button class="btn small" onclick={share}>Share this word</button>
          <button class="btn ghost small" onclick={() => copy(convert(bare), 'shibo')}>Copy the Shibo</button>
          <span class="said" aria-live="polite">{#if said}<span in:fly={{ y: 6, duration: 200 }}>{said === 'link' ? 'Link copied' : 'Shibo copied'}</span>{/if}</span>
        </div>
      </div>
    </article>

    {#if many}
      {#each p.s as s, i}
        {@const own = p.ex.filter((ex) => ex.s === i)}
        <section class="cols sense" id="sense-{i + 1}">
          <h2 class="no"><span class="num">{i + 1}</span> {@html s.m}</h2>
          <div>
            <h3>In a sentence</h3>
            {#if own.length}{@render examples(own)}{:else}<p class="none">The lessons and texts do not use this meaning yet.</p>{/if}
          </div>
          <div>
            <h3>Where it comes from</h3>
            {@render origin(s)}
          </div>
        </section>
      {/each}
      {@const either = p.ex.filter((ex) => ex.s == null)}
      {#if either.length}
        <section class="either"><h3>More sentences with {p.w}</h3>{@render examples(either)}</section>
      {/if}
    {:else}
      <section class="cols">
        <div>
          <h2>In a sentence</h2>
          {#if p.ex.length}{@render examples(p.ex)}{:else}
            <p class="none">The lessons and texts do not use <b>{p.w}</b> yet. {#if p.w === bare}<a href="{link('/translator')}#ri={encodeURIComponent(p.w)}">Try it in the translator</a>{/if}</p>
          {/if}
        </div>
        <div>
          <h2>Where it comes from</h2>
          {@render origin(p.s[0])}
          {#if p.s[0].ety.length}<p class="trail"><a href="{link('/origins')}#word={encodeURIComponent(p.w)}">Follow {p.w} on the map of languages</a></p>{/if}
        </div>
      </section>
    {/if}

    {#if groups.length}
      <section class="related">
        <h2>Related words</h2>
        {#each groups as [k, name, about]}
          <div class="group">
            <h3>{name}{#if about}<small>{about}</small>{/if}</h3>
            <ul>
              {#each p[k] as [w, m]}
                <li><a href={link(wordRoute(w))}><span class="sh" aria-hidden="true">{convert(w.replace(/^-|-$/g, ''))}</span><b>{w}</b><span class="m">{m}</span></a></li>
              {/each}
            </ul>
          </div>
        {/each}
      </section>
    {/if}
  {/key}

  <nav class="turn" aria-label="Neighbouring words">
    <a href={link(wordRoute(p.prev))} rel="prev"><span aria-hidden="true">←</span> {p.prev}</a>
    <a href={link(wordRoute(p.next))} rel="next">{p.next} <span aria-hidden="true">→</span></a>
  </nav>
</div>

<style>
  /* the plate colour says which part of the dictionary the word is from; the preview pictures use the same ones */
  .word { --disc: var(--yellow); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: clamp(28px, 5vw, 72px); align-items: center; padding: clamp(24px, 4vw, 52px) 0 clamp(30px, 5vw, 64px); }
  .part1, .part5 { --disc: var(--pink-ink); }
  .part2 { --disc: #35c98a; }
  .part4 { --disc: #6f95ff; }
  .part6 { --disc: var(--line); }

  .plate { container-type: inline-size; position: relative; isolation: isolate; display: grid; place-items: center; min-height: clamp(260px, 34vw, 420px); padding: 26px 0; background: var(--sheet); border-radius: 6px 28px 6px 28px; overflow: hidden; }
  .disc { position: absolute; z-index: -1; width: min(74cqw, 380px); aspect-ratio: 1; border-radius: 50%; background: var(--disc); }
  .signs { list-style: none; display: flex; justify-content: center; margin: 0; padding: 0; font-size: min(190px, calc(88cqw / var(--n))); color: #1d1a3a; }
  .signs li { display: flex; flex-direction: column; align-items: center; width: 1em; }
  .signs li.hook { width: .55em; }
  .signs .sh { font-size: 1em; line-height: 1.12; letter-spacing: 0; }
  .signs small { margin-top: 10px; padding: 2px 9px; border-radius: 999px; background: #1d1a3a; color: #f8f8f3; font: 500 14px/1.4 var(--mono); }

  .crumb { margin: 0 0 10px; font-size: 15px; color: var(--muted); }
  .slash { margin: 0 .5em; }
  h1 { margin: 0 0 .22em; font-size: clamp(56px, 9vw, 116px); line-height: 1; overflow-wrap: anywhere; }
  h1.long { font-size: clamp(42px, 6.4vw, 82px); }
  .meaning { font-size: clamp(20px, 2.1vw, 25px); line-height: 1.4; margin: 0 0 .6em; }
  .pos { font: 500 14px var(--mono); color: var(--muted); margin-left: 6px; }
  .usage { max-width: 54ch; color: var(--muted); }
  .senses { margin: 0 0 1em; padding-left: 1.3em; font-size: clamp(18px, 1.8vw, 21px); }
  .senses li::marker { font-family: var(--display); color: var(--pink); }
  .senses a { color: var(--ink); }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; margin-top: 22px; }
  .said { min-width: 7em; font-weight: 700; color: var(--green); }
  .said span { display: inline-block; }

  .cols { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 34px clamp(32px, 5vw, 72px); align-items: start; padding: clamp(26px, 4vw, 48px) 0; border-top: 3px solid var(--ink); }
  .cols h2 { font-size: clamp(25px, 3vw, 34px); }
  .cols .no { grid-column: 1 / -1; margin: 0; }
  .num { display: inline-grid; place-items: center; width: 1.45em; height: 1.45em; margin-right: .2em; border-radius: 50%; background: var(--yellow); color: var(--on-yellow); font-size: .8em; transform: rotate(-7deg); }
  .none { color: var(--muted); }

  .ex { list-style: none; margin: 0; padding: 0; }
  .trail { margin: 16px 0 0; }
  .ex :global(.hear) { float: right; margin: 0 0 6px 12px; }
  .ex li { padding: 16px 0; border-bottom: 2px dashed var(--line); }
  .ex li:first-child { padding-top: 0; }
  .ex li:last-child { border: 0; }
  .ex p { margin: 0; }
  .ri { font-weight: 700; font-size: 19px; }
  .ri a { color: inherit; text-decoration-color: transparent; }
  .ri a:hover, .ri a:focus-visible { color: var(--blue); text-decoration-color: currentColor; }
  .ri mark { background: var(--yellow); color: var(--on-yellow); padding: 0 .2em; border-radius: .35em .12em .4em .18em; }
  .ex .sh { color: var(--blue); font-size: 25px; line-height: 1.4; }
  .en { color: var(--ink); }
  .src { display: flex; flex-wrap: wrap; gap: 2px 18px; font-size: 14px; color: var(--muted); }
  .built { font: 500 13px/1.7 var(--mono); }
  .from { color: var(--muted); }

  .ety { margin: 0; }
  .ety div { display: grid; grid-template-columns: minmax(0, 9.5em) minmax(0, 1fr); gap: 0 14px; padding: 7px 0; border-bottom: 2px dashed var(--line); }
  .ety dt { color: var(--muted); font-size: 15px; }
  .ety dd { margin: 0; font-weight: 700; overflow-wrap: anywhere; }
  .ety dd :global(i) { font-style: normal; }
  .note { margin: 14px 0 0; font-size: 15px; color: var(--muted); }
  .either { padding: 0 0 clamp(26px, 4vw, 48px); max-width: 720px; }

  .related { padding: clamp(26px, 4vw, 48px) 0; border-top: 3px solid var(--ink); }
  .group { display: grid; grid-template-columns: minmax(0, 13rem) minmax(0, 1fr); gap: 8px 28px; padding: 14px 0; }
  .group h3 { font-size: 19px; margin: 8px 0 0; }
  .group h3 small { display: block; margin-top: 4px; font: 500 14px/1.45 var(--text); color: var(--muted); }
  .group ul { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 215px), 1fr)); gap: 2px 18px; margin: 0; padding: 0; }
  .group a { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 10px; align-items: baseline; padding: 7px 8px; border-radius: 4px 12px 4px 12px; color: var(--ink); text-decoration: none; transition: background-color .2s; }
  .group a:hover, .group a:focus-visible { background: var(--blue-tint); }
  .group .sh { grid-column: 1 / -1; font-size: 27px; line-height: 1.2; color: var(--blue); transition: transform .3s var(--ease-spring); transform-origin: left; }
  .group a:hover .sh { transform: scale(1.08) rotate(-2deg); }
  .group .m { color: var(--muted); font-size: 15px; }

  .turn { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 40px; padding-top: 20px; border-top: 2px dashed var(--line); font: 400 clamp(20px, 2.6vw, 28px)/1.2 var(--display); }
  .turn a { color: var(--ink); text-decoration: none; overflow-wrap: anywhere; }
  .turn a:hover { color: var(--blue); }
  .turn span { display: inline-block; transition: transform .3s var(--ease-spring); }
  .turn a:first-child:hover span { transform: translateX(-6px); }
  .turn a:last-child:hover span { transform: translateX(6px); }

  @media (prefers-reduced-motion: no-preference) {
    .disc { animation: ink .7s var(--ease-spring) both; }
    .signs .sh { animation: brush .55s calc(.2s + var(--i) * .16s) var(--ease-out) both; }
    .signs small { animation: tag .4s calc(.5s + var(--i) * .16s) var(--ease-spring) both; }
  }
  @keyframes ink { from { transform: scale(.6) translate(-8%, 6%); opacity: 0; } }
  @keyframes tag { from { transform: scale(0); } }

  @media (max-width: 820px) {
    .word, .cols { grid-template-columns: minmax(0, 1fr); }
    .group { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 480px) {
    .group ul { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 8px; }
    .group .m { grid-column: 1 / -1; overflow-wrap: anywhere; }
  }
</style>
