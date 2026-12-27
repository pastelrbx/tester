<script>
  /* A visitor's name, adapted to Ringa (lib/names/adapt.js), written in Shibo and printed as a
     picture (lib/names/picture.js). The name stays in this page: nothing is sent or stored.
     A shared link carries it after the #, a part of the address browsers never send to a server. */
  import { onMount, untrack } from 'svelte';
  import { backOut } from 'svelte/easing';
  import PageHead from '#lib/components/PageHead.svelte';
  import Say from '#lib/components/Say.svelte';
  import S from '#lib/shibo.js';
  import { calm, link } from '#lib/site.js';
  import { adapt, readings, shorten, parts, MAX_LETTERS } from '#lib/names/adapt.js';
  import { READINGS } from '#lib/names/rules.js';
  import { FORMATS, DESIGNS, INKS, fonts, plates, press, discard, png } from '#lib/names/picture.js';

  let { data } = $props();

  const TRY = ['Chloé', 'Christopher', 'Bjørn', 'Siobhán', 'José', 'Михаил', 'さくら', '지민'];
  const CAPTIONS = { spelling: 'Ringa spelling', hello: 'A greeting', none: 'Nothing' };
  const MAX_RINGA = 48;

  /* ---- the name ---- */
  let name = $state('Chloé');
  let as = $state('auto');
  let clip = $state(false);
  let own = $state(null);            // the visitor's own spelling, once they change it
  let allReadings = $state(false);

  const found = $derived(adapt(name, { as, clip }));
  const nick = $derived(shorten(found));
  const options = $derived(readings(name, clip));
  const canClip = $derived(found.words.some((w) => w.closed));
  const spelling = $derived(own ?? found.text);
  const problem = $derived.by(() => {
    if (!spelling.trim()) return '';
    try { S.units(spelling.trim()); } catch (e) { return String(e); }
    return /^[a-z' ]+$/i.test(spelling) ? '' : 'Only letters, spaces and apostrophes, please.';
  });
  // the last spelling that can be written, so the picture never goes blank while typing
  let good = $state('Kuroe');
  $effect(() => { if (spelling.trim() && !problem) good = spelling.trim(); });
  const signs = $derived(S.units(good).map((u, i) => ({ ...u, i })));

  // the helper vowels, shown in pink under the signs
  const added = $derived.by(() => {
    if (good !== found.text) return [];
    const out = [];
    found.words.forEach((w, i) => { if (i) out.push(null); w.units.forEach((u) => out.push(u.added || null)); });
    return out;
  });
  const meaning = $derived(good.toLowerCase().split(' ').filter((w, i, a) => a.indexOf(w) === i && Object.hasOwn(data.words, w)).map((w) => [w, data.words[w]]));

  function type(value) { name = value; as = 'auto'; own = null; allReadings = false; }
  function repair() { own = adapt(spelling, { as: 'plain' }).text; }

  const drop = () => (calm() ? { duration: 0 } : {
    duration: 380, css: (t) => `transform: translateY(${(1 - backOut(t)) * -14}px) scale(${.6 + .4 * backOut(t)}); opacity: ${Math.min(1, t * 3)}`,
  });

  const how = (w) => {
    if (w.how === 'script') return `Read from ${w.script}, sound by sound.`;
    if (w.how === 'known') return w.lang === 'plain' ? 'Read the way it is usually said, not letter by letter.' : w.lang === 'en' ? 'Read the way English speakers usually say it, not letter by letter.' : `Read the way it is usually said in ${READINGS[w.lang].name}, not letter by letter.`;
    return w.lang === 'plain' ? 'Read letter by letter.' : `Read by the spelling rules of ${READINGS[w.lang].name}.`;
  };

  /* ---- the picture ---- */
  let format = $state('square'), design = $state('discs'), ink = $state('paper'), caption = $state('spelling');
  let turn = $state(0);
  let style = $state('regular');
  let canvas = $state(), stage = $state();
  let ready = $state(false);
  const spec = $derived({
    text: good, format, design, ink, style, turn,
    caption: caption === 'none' ? '' : caption === 'hello' ? `Hayo! Mi su ${good}.` : good,
  });

  let frame = 0, last;
  function print(spec) {
    cancelAnimationFrame(frame);
    const width = Math.min(FORMATS[spec.format].w, Math.round(stage.clientWidth * Math.min(2, devicePixelRatio || 1)) || 600);
    if (last) discard(last);
    const printed = last = plates(spec, spec.format === 'phone' ? Math.min(width, 700) : width);
    if (calm()) return press(canvas, printed);
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, Math.max(0, now - t0) / 650);
      press(canvas, printed, (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    press(canvas, printed, 1);
    frame = requestAnimationFrame(step);
  }
  $effect(() => {
    const now = spec;
    if (!ready || !canvas) return;
    const wait = setTimeout(() => print(now), 60);
    return () => clearTimeout(wait);
  });

  /* ---- saving and sharing ---- */
  let status = $state(''), linkText = $state(''), canShare = $state(false), phone = $state(false), busy = $state(false);
  const fileName = $derived(`${good.toLowerCase().replace(/[^a-z]+/g, '-')}-shibo-${FORMATS[format].file}.png`);

  async function save() {
    busy = true; status = '';
    try {
      const url = URL.createObjectURL(await png({ ...spec }));
      const a = document.createElement('a');
      a.href = url; a.download = fileName; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      status = `Saved as ${fileName}.${phone && canShare ? ' To put it in your photos, press Share picture and choose Save Image.' : ''}`;
    } catch { status = 'The picture could not be made here. Try another browser.'; }
    busy = false;
  }
  /* the share sheet has to open soon after the press, and a slow phone can take longer than that
     to make the picture: it is kept, so that the second press opens the sheet at once */
  let made = null;                   // { key, file }
  async function sharePicture() {
    busy = true; status = '';
    const key = JSON.stringify([spec, fileName]);
    const kept = made?.key === key;
    try {
      if (!kept) made = { key, file: new File([await png({ ...spec })], fileName, { type: 'image/png' }) };
      await navigator.share({ files: [made.file] });
    } catch (e) {
      if (e.name === 'NotAllowedError' && !kept) status = 'The picture is ready. Press Share picture once more.';
      else if (e.name !== 'AbortError') status = 'Sharing did not work here. Save the picture instead.';
    }
    busy = false;
  }

  /* everything a link needs to show the same page: #n=Chloé&r=Kuroe&d=waves... */
  function address() {
    const q = new URLSearchParams({ n: name.trim() });
    if (good !== adapt(name).text) q.set('r', good);
    for (const [k, v, usual] of [['f', format, 'square'], ['d', design, 'discs'], ['c', ink, 'paper'], ['t', caption, 'spelling'], ['v', String(turn), '0'], ['s', style, 'regular']]) if (v !== usual) q.set(k, v);
    return `${location.origin}${location.pathname}#${q}`;
  }
  async function copyLink() {
    linkText = address();
    try { await navigator.clipboard.writeText(linkText); status = 'Link copied. Whoever opens it sees this name and picture.'; } catch { status = 'Copy the link below.'; }
  }
  function open() {
    const q = new URLSearchParams(location.hash.slice(1));
    const n = (q.get('n') || '').slice(0, MAX_LETTERS);
    if (!n) return;
    type(n);
    const r = (q.get('r') || '').slice(0, MAX_RINGA);
    if (/^[a-z' ]+$/i.test(r)) own = r;
    const pick = (k, set, usual) => (Object.hasOwn(set, q.get(k) || '') ? q.get(k) : usual);
    format = pick('f', FORMATS, 'square'); design = pick('d', DESIGNS, 'discs'); ink = pick('c', INKS, 'paper');
    caption = pick('t', CAPTIONS, 'spelling'); style = q.get('s') === 'sans' ? 'sans' : 'regular';
    turn = Math.min(999, Math.max(0, parseInt(q.get('v'), 10) || 0));
  }

  onMount(() => {
    if (document.documentElement.dataset.shiboFont === 'sans') style = 'sans';
    open();
    phone = /iPhone|iPad|iPod/.test(navigator.userAgent);
    try { canShare = !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch {}
    Promise.all([fonts('regular'), fonts('sans')]).then(() => (ready = true));
    addEventListener('hashchange', open);
    let width = innerWidth;
    const resize = () => { if (innerWidth !== width && ready) { width = innerWidth; untrack(() => print(spec)); } };
    addEventListener('resize', resize);
    return () => { removeEventListener('hashchange', open); removeEventListener('resize', resize); cancelAnimationFrame(frame); };
  });
</script>

<svelte:head>
  <title>Your name in Shibo · Ringa</title>
  <meta name="description" content="Type your name, see how Ringa says it, and save it in the Shibo script as a profile picture, sticker or phone wallpaper." />
</svelte:head>

<PageHead title="Your name in Shibo" shibo="noma de tu">
  Type a name in any spelling. Ringa has its own sounds, so the name is fitted to them first, then written in Shibo. Keep it as a picture when you like it.
</PageHead>

<section class="wrap" id="name">
  <div class="desk">
    <div class="ask">
      <label for="who">Your name</label>
      <input id="who" class="who" value={name} oninput={(e) => type(e.currentTarget.value)} onfocus={(e) => e.currentTarget.select()} maxlength={MAX_LETTERS} autocomplete="off" autocapitalize="words" spellcheck="false" />
      <div class="try"><span class="muted">Try:</span>{#each TRY as t}<button class="chip" onclick={() => type(t)}>{t}</button>{/each}</div>
      <p class="private">The name stays in your browser. It is not sent or saved anywhere.</p>
    </div>

    <div class="result">
      <p class="signs" role="img" aria-label="{good} in Shibo">
        {#key good}{#each signs as u (u.i)}{#if u.l == null}<span class="space"></span>{:else}<span class="mora" in:drop><span class="sh">{u.s}</span><small>{#if added[u.i]}{u.l.slice(0, -1)}<b>{added[u.i]}</b>{:else}{u.l.replace(' (bare)', '')}{/if}</small></span>{/if}{/each}{/key}
      </p>
      <div class="hear"><Say text={good} label="Hear it" /></div>
      {#if added.some(Boolean)}<p class="key"><b>Pink</b> vowels were added to make the name sayable.</p>{/if}
      {#each meaning as [w, m]}<p class="means"><b>{w}</b> is also a Ringa word: “{m}”.</p>{/each}
    </div>
  </div>

  {#if found.unread.length}
    <p class="tip" role="status"><b>{found.unread.join(', ')} can't be read yet</b> This page reads Latin letters, Cyrillic, Greek, kana and Hangul. For other scripts, type the name the way you write it in Latin letters.</p>
  {:else if name.trim() && !parts(name).length}
    <p class="tip" role="status"><b>There are no letters in that</b> Type a name with at least one letter.</p>
  {/if}
</section>

<section class="wrap fit" id="spelling">
  <div>
    <h2>How it was fitted</h2>
    <ol class="why">
      {#each found.words as w}
        <li>
          <b class="head">{w.src} → {w.text}</b>
          <span>{how(w)}{#if w.said.length}{' '}Here {#each w.said as [a, b], i}{i ? ', ' : ''}<i>{a}</i> is said <i>{b}</i>{/each}.{/if}{#if w.silent.length}{' '}Silent: <i>{w.silent.join(', ')}</i>.{/if}</span>
        </li>
      {/each}
      {#each found.notes as n}<li><b class="head">{n.heads.join(', ')}</b><span>{n.text}</span></li>{/each}
      {#if found.words.length && !found.notes.length}<li><b class="head">Nothing else to change</b><span>Every sound in it already exists in Ringa.</span></li>{/if}
    </ol>
    <p class="muted">These are the same rules that new Ringa words follow. <a href={link('/ringa/01-phonology')}>Read them in the reference</a>.</p>
  </div>

  <div class="adjust">
    <h2>Not how you say it?</h2>
    {#if options.length > 1}
      <h3 id="read-as">Read it as another language</h3>
      <div class="opts" role="group" aria-labelledby="read-as">
        {#each allReadings ? options : options.slice(0, 5) as o (o.text)}
          <button class="opt" aria-pressed={spelling === o.text} onclick={() => { as = o.ids[0]; own = null; }}><b>{o.text}</b><small>{READINGS[o.ids[0]].name}{o.ids.length > 1 ? ` and ${o.ids.length - 1} more` : ''}</small></button>
        {/each}
        {#if options.length > 5 && !allReadings}<button class="chip more" onclick={() => (allReadings = true)}>{options.length - 5} more</button>{/if}
      </div>
    {/if}
    {#if canClip || nick}
      <h3 id="shape">Change its shape</h3>
      <div class="opts" role="group" aria-labelledby="shape">
        {#if canClip}<button class="chip" aria-pressed={clip} onclick={() => { clip = !clip; own = null; }}>End on the consonant</button>{/if}
        {#if nick}<button class="chip" aria-pressed={spelling === nick} onclick={() => (own = own === nick ? null : nick)}>Short form: {nick}</button>{/if}
      </div>
    {/if}
    <h3><label for="own">Spell it yourself</label></h3>
    <div class="ownrow">
      <input id="own" class="own" class:bad={problem} value={spelling} oninput={(e) => (own = e.currentTarget.value)} maxlength={MAX_RINGA} autocomplete="off" spellcheck="false" aria-describedby="own-help" />
      {#if own !== null}<button class="btn ghost small" onclick={() => (own = null)}>Undo</button>{/if}
    </div>
    <p id="own-help" class="help" class:bad={problem} aria-live="polite">
      {#if problem}{problem}. <button class="fix" onclick={repair}>Fix it for me</button>{:else}Write it in Ringa letters: a consonant and a vowel, again and again. <i>-n</i> may close a syllable.{/if}
    </p>
  </div>
</section>

<section class="wrap" id="picture">
  <h2>Print it</h2>
  <div class="press">
    <div class="stage {format}" bind:this={stage}>
      <!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role -->
      <canvas bind:this={canvas} width="600" height="600" role="img" aria-label="{good} in Shibo, {DESIGNS[design]} design on {INKS[ink].name.toLowerCase()}"></canvas>
    </div>
    <div class="panel">
      <fieldset><legend>Size</legend>{#each Object.entries(FORMATS) as [k, f]}<button class="chip" aria-pressed={format === k} onclick={() => (format = k)}>{f.name}</button>{/each}</fieldset>
      <fieldset><legend>Design</legend>{#each Object.entries(DESIGNS) as [k, n]}<button class="chip" aria-pressed={design === k} onclick={() => (design = k)}>{n}</button>{/each}
        <button class="chip again" onclick={() => (turn = (turn + 1) % 1000)}>Rearrange</button></fieldset>
      <fieldset><legend>Ink</legend>{#each Object.entries(INKS) as [k, c]}<button class="ink" aria-pressed={ink === k} aria-label={c.name} title={c.name} style="--bg:{c.bg};--a:{c.a};--b:{c.b}" onclick={() => (ink = k)}><i></i></button>{/each}</fieldset>
      <fieldset><legend>Lettering</legend>{#each [['regular', 'Brush'], ['sans', 'Sans']] as [k, n]}<button class="chip" aria-pressed={style === k} onclick={() => (style = k)}>{n}</button>{/each}</fieldset>
      <fieldset><legend>Written below</legend>{#each Object.entries(CAPTIONS) as [k, n]}<button class="chip" aria-pressed={caption === k} onclick={() => (caption = k)}>{n}</button>{/each}</fieldset>
      <div class="go">
        <button class="btn" disabled={!ready || busy} onclick={save}>Save picture</button>
        {#if canShare}<button class="btn pink" disabled={!ready || busy} onclick={sharePicture}>Share picture</button>{/if}
        <button class="btn ghost" disabled={!name.trim()} onclick={copyLink}>Copy link</button>
      </div>
      <p class="status" aria-live="polite">{status}</p>
      {#if linkText}<input class="linkbox" readonly value={linkText} aria-label="Link to this name" onfocus={(e) => e.currentTarget.select()} />{/if}
    </div>
  </div>
</section>

<style>
  section + section { margin-top: clamp(40px, 6vw, 76px); }
  .desk { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); border-radius: 22px 8px 22px 8px; overflow: hidden; background: var(--sheet); }
  .ask { padding: clamp(18px, 3vw, 34px); background: var(--blue-tint); display: flex; flex-direction: column; justify-content: center; gap: 14px; }
  .ask label { font: 400 24px/1 var(--display); }
  .who { width: 100%; height: 68px; padding: 0 18px; border: 0; border-radius: 12px; background: var(--paper); box-shadow: inset 0 0 0 2.5px var(--ink); font-size: 28px; font-weight: 700; }
  .who:focus, .own:focus { outline: none; box-shadow: inset 0 0 0 3px var(--blue), 5px 5px 0 var(--pink-ink); }
  .try { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .try .chip { background: var(--paper); }
  .private { margin: 0; font-size: 14.5px; color: var(--muted); }
  .result { padding: clamp(18px, 3vw, 34px); display: flex; flex-direction: column; justify-content: center; min-height: 260px; }
  .signs { display: flex; flex-wrap: wrap; gap: 4px 2px; margin: 0; }
  .mora { display: inline-flex; flex-direction: column; align-items: center; }
  .mora .sh { font-size: clamp(56px, 8.5vw, 104px); line-height: 1.05; color: var(--blue); }
  .mora small { font: 500 15px/1.3 var(--mono); color: var(--muted); }
  .mora b, .key b { color: var(--pink); }
  .space { width: clamp(16px, 3vw, 36px); }
  .hear { margin-top: 16px; }
  .key, .means { margin: 14px 0 0; font-size: 15px; color: var(--muted); }
  .means b { color: var(--ink); }

  .fit { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px clamp(28px, 5vw, 72px); align-items: start; }
  .why { list-style: none; margin: 0 0 18px; padding: 0; }
  .why li { padding: 12px 0; border-bottom: 1.5px dashed var(--line); }
  .why .head { display: block; font: 700 16px/1.4 var(--mono); color: var(--blue); overflow-wrap: anywhere; }
  .why i { font-style: normal; font-weight: 700; }
  .adjust h3 { margin: 22px 0 10px; }
  .adjust h2 + h3 { margin-top: 0; }
  .opts { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .opt { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 8px 14px; border: 2px solid var(--line); border-radius: 14px 4px 14px 4px; background: transparent; cursor: pointer; text-align: left; line-height: 1.3; transition: border-color .15s, background-color .15s, transform .2s var(--ease-spring); }
  .opt:hover { border-color: var(--ink); }
  .opt:active { transform: scale(.96); }
  .opt small { color: var(--muted); font-size: 13px; }
  .opt[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
  .opt[aria-pressed="true"] small { color: inherit; }
  .ownrow { display: flex; align-items: center; gap: 12px; }
  .own { flex: 1; height: 52px; padding: 0 16px; border: 0; border-radius: 12px; background: var(--sheet); box-shadow: inset 0 0 0 2.5px var(--ink); font-size: 19px; font-weight: 700; }
  .own.bad { box-shadow: inset 0 0 0 2.5px var(--pink); }
  .help { margin: 10px 0 0; font-size: 14.5px; color: var(--muted); }
  .help.bad { color: var(--pink); font-weight: 700; }
  .fix { border: 0; background: none; padding: 0; color: var(--blue); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

  .press { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 28px clamp(28px, 5vw, 64px); align-items: center; }
  .stage { display: grid; place-items: center; }
  .stage canvas { display: block; width: 100%; height: auto; border-radius: 6px; box-shadow: 0 0 0 1.5px var(--line); }
  .stage.sticker canvas { box-shadow: none; filter: drop-shadow(0 3px 5px rgb(20 18 50 / .35)); }
  .stage.phone canvas { width: min(100%, 300px); border-radius: 34px; box-shadow: 0 0 0 7px var(--ink); margin: 7px 0; }
  fieldset { border: 0; margin: 0 0 16px; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  legend { padding: 0; margin-bottom: 7px; font-weight: 700; font-size: 15px; }
  .again { border-style: dashed; }
  .ink { width: 48px; height: 48px; padding: 0; border: 2px solid var(--line); border-radius: 50%; background: var(--bg); cursor: pointer; position: relative; overflow: hidden; transition: transform .25s var(--ease-spring); }
  .ink::before, .ink i { content: ""; position: absolute; width: 24px; height: 24px; border-radius: 50%; }
  .ink::before { background: var(--b); left: 16px; top: 16px; }
  .ink i { background: var(--a); left: 6px; top: 7px; }
  .ink:hover { transform: rotate(-14deg); }
  .ink[aria-pressed="true"] { outline: 3px solid var(--ink); outline-offset: 3px; }
  .ink:focus-visible { outline: 3px solid var(--blue); border-radius: 50%; }
  .go { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 24px; }
  .status { min-height: 1.6em; margin: 14px 0 0; font-weight: 700; font-size: 15px; overflow-wrap: anywhere; }
  .linkbox { width: 100%; height: 44px; margin-top: 8px; padding: 0 12px; border: 2px solid var(--line); border-radius: 10px; background: var(--sheet); font: 500 14px var(--mono); }

  @media (max-width: 860px) {
    .desk, .fit, .press { grid-template-columns: minmax(0, 1fr); }
    .result { min-height: 200px; }
  }
</style>
