<script>
  import { onMount, tick } from 'svelte';
  import PageHead from '#lib/components/PageHead.svelte';
  import InkPad from '#lib/components/InkPad.svelte';
  import S from '#lib/shibo.js';
  import { createReader, isScribble } from '#lib/shibo-ink.js';
  import { SETS, nameOf, tagOf, recipe, notes } from '#lib/shibo-coach.js';
  import { link, calm } from '#lib/site.js';

  let { data } = $props();
  // svelte-ignore state_referenced_locally
  const { words, strokes: signData } = data;      // fixed at build time
  const reader = createReader(signData);
  const sign = (label) => reader.byLabel.get(label);

  let mode = $state('read');           // 'read' | 'practise'
  let pad;
  let ink = $state.raw([]);
  let overlay = $state.raw(null);

  function setMode(m) {
    mode = m; wipe();
    history.replaceState(history.state, '', m === 'practise' ? '#practise' : location.pathname + location.search);
  }
  function wipe() { clearTimeout(checkTimer); pad?.stop(); ink = []; overlay = null; verdict = null; found = []; showing = null; }
  function undo() { clearTimeout(checkTimer); pad.stop(); overlay = null; verdict = null; ink = ink.slice(0, -1); if (mode === 'read') read(); }

  /* ---- read my writing ---- */
  let found = $state.raw([]);          // [{sign, cost, p}], best first
  let pick = $state(0);
  let kept = $state('');               // the line written so far, in Shibo
  let copied = $state('');
  const best = $derived(found[pick]?.sign);
  const scribble = $derived(found.length > 0 && isScribble(found));
  const sure = $derived(pick > 0 ? 'You picked this one' : found[0]?.p > .85 ? 'Reads clearly as' : found[0]?.p > .55 ? 'Probably' : 'Hard to tell, maybe');
  const latin = $derived(S.toLatin(kept));
  const senses = $derived(latin.toLowerCase().split(/[^a-z']+/).filter(Boolean).map((w) => [w, Object.hasOwn(words, w) ? words[w] : null]));

  function read() { found = ink.length ? reader.read(ink, { top: 5 }) : []; pick = 0; }
  function keep() {
    if (!best || scribble) return;
    kept += best.char;
    wipe();
  }
  async function copy(what, text) {
    try { await navigator.clipboard.writeText(text); copied = what; } catch { copied = 'no'; }
    setTimeout(() => (copied = ''), 1400);
  }

  /* ---- practise ---- */
  const LEVELS = [['trace', 'Trace'], ['copy', 'Copy'], ['memory', 'From memory']];
  let set = $state('vowels'), level = $state('trace');
  let target = $state.raw(sign('a'));
  let verdict = $state.raw(null);      // judge() of the last attempt
  let showing = $state(null);          // the sign being written by the page
  let peek = $state(false);            // the model was shown for a sign that is asked from memory
  let done = $state({});               // label -> 1 (written while looking) | 2 (from memory)
  let word = $state.raw(null);         // {word, meaning, signs, at} in the Words set
  let checkTimer;
  const current = $derived(SETS.find((s) => s.id === set));
  const hidden = $derived(level === 'memory' && !peek && !verdict?.right);
  const tips = $derived(verdict ? notes(verdict, target) : []);
  const count = (s) => s.labels.filter((l) => done[l]).length;

  function aim(s) { target = s; peek = false; wipe(); }
  function choose(id) {
    set = id;
    if (id === 'words') return newWord();
    word = null;
    const labels = SETS.find((s) => s.id === id).labels;
    aim(sign(labels.find((l) => !done[l]) ?? labels[0]));
  }
  function setLevel(l) { level = l; peek = false; wipe(); }

  // words of two to four signs, spelled with the dictionary's own letters
  const drill = Object.keys(words).map((w) => { try { return { word: w, signs: S.units(w).filter((u) => u.l) }; } catch { return null; } }).filter((w) => w && w.signs.length > 1 && w.signs.length < 5);
  const byChar = new Map(reader.signs.map((s) => [s.char, s]));
  function newWord() {
    const w = drill[Math.floor(Math.random() * drill.length)];
    word = { word: w.word, meaning: words[w.word], signs: w.signs.map((u) => byChar.get(u.s)), at: 0 };
    aim(word.signs[0]);
  }

  function next() {
    if (word) {
      if (word.at + 1 >= word.signs.length) return newWord();
      word = { ...word, at: word.at + 1 };
      return aim(word.signs[word.at]);
    }
    const { labels } = current, i = labels.indexOf(target.label);
    let to = labels[(i + 1) % labels.length];
    if (level === 'memory') { const rest = labels.filter((l) => l !== target.label), open = rest.filter((l) => done[l] !== 2), from = open.length ? open : rest; to = from[Math.floor(Math.random() * from.length)]; }
    aim(sign(to));
  }
  function check() {
    clearTimeout(checkTimer);
    if (!ink.length) return;
    verdict = reader.judge(ink, target);
    if (!verdict) return;
    overlay = verdict.right || verdict.fits ? verdict.under : null;
    if (verdict.right) {
      const got = level === 'memory' && !peek ? 2 : level === 'copy' || level === 'memory' ? 1 : 0;
      if (got > (done[target.label] || 0)) {
        done[target.label] = got;
        try { localStorage.setItem('ringa-write', JSON.stringify(done)); } catch {}
      }
    }
  }
  async function show(s = target) {
    wipe();
    if (level === 'memory' && mode === 'practise') peek = true;
    showing = s;
    await tick();
    await pad.play(s);
    if (showing === s) showing = null;
  }

  function penDown() {
    clearTimeout(checkTimer);
    showing = null;
    if (verdict) { ink = []; verdict = null; overlay = null; }    // a new attempt on a clean sheet
  }
  function penUp() {
    if (mode === 'read') return read();
    // enough strokes for this sign: check once the pen has rested a moment
    if (ink.length >= target.strokes.length) checkTimer = setTimeout(check, 900);
  }
  function onkeydown(e) {
    if (e.target.closest?.('input, textarea, select') || !ink.length) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
  }

  /* #practise opens the practice mode, #ka practises that sign */
  function fromHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'practise') { if (mode !== 'practise') { mode = 'practise'; wipe(); } return; }
    if (!h || !sign(h)) return;
    mode = 'practise'; word = null;
    set = SETS.find((s) => s.labels.includes(h)).id;
    aim(sign(h));
  }
  onMount(() => {
    try { done = JSON.parse(localStorage.getItem('ringa-write') || '{}') || {}; } catch {}
    fromHash();
    return () => clearTimeout(checkTimer);
  });
</script>

<svelte:window {onkeydown} onhashchange={fromHash} />

<svelte:head>
  <title>Write Shibo by hand · Ringa</title>
  <meta name="description" content="Draw a Shibo sign with a finger, a pen or a mouse and have it read, or practise all 142 signs stroke by stroke." />
</svelte:head>

<PageHead title="Write Shibo by hand" shibo="shibo">
  Draw a sign with a finger, a pen or a mouse, and the page tells you which one it is. Or practise: watch a sign being written, write it yourself, and see how close you came. Your drawings stay on your device.
</PageHead>

<section class="wrap">
  <div class="modes" role="group" aria-label="What to do">
    <button class="chip" aria-pressed={mode === 'read'} onclick={() => setMode('read')}>Read my writing</button>
    <button class="chip" aria-pressed={mode === 'practise'} onclick={() => setMode('practise')}>Practise</button>
  </div>

  <div class="desk">
    <div class="left">
      <InkPad bind:this={pad} bind:strokes={ink} {overlay} onstart={penDown} onend={penUp}
        guide={mode === 'practise' && level === 'trace' && !verdict ? target : null}
        label={mode === 'read' ? 'Drawing area: draw one Shibo sign' : `Drawing area: write ${nameOf(target)}`}>
        {#if !ink.length && !showing && mode === 'read'}<p class="hint">Draw one sign here</p>{/if}
        {#if verdict?.right && mode === 'practise'}<span class="stamp" class:big={verdict.grade === 3} aria-hidden="true">{verdict.grade === 3 ? 'clear!' : 'yes'}</span>{/if}
      </InkPad>
      <div class="padbtns">
        <button class="btn ghost small" onclick={undo} disabled={!ink.length}>Undo stroke</button>
        <button class="btn ghost small" onclick={wipe} disabled={!ink.length}>Clear</button>
        {#if mode === 'practise'}
          <button class="btn ghost small" onclick={() => show()}>Show me</button>
          <button class="btn small" onclick={check} disabled={!ink.length || !!verdict}>Check</button>
        {:else if best && !scribble}
          <button class="btn ghost small" onclick={() => show(best)}>Show me how it is written</button>
        {/if}
      </div>
    </div>

    {#if mode === 'read'}
      <div class="right">
        <div class="answer" aria-live="polite">
          {#if !found.length}
            <h2>Which sign is it?</h2>
            <p class="muted">The page reads after every stroke, so you can watch it change its mind. Wobbly is fine. The order and the direction of your strokes do not matter, and neither does the size.</p>
          {:else if scribble}
            <h2>Not a sign yet</h2>
            <p class="muted">Nothing in Shibo looks like this. Keep going if you are not finished, or clear the sheet and start with the head at the upper left.</p>
          {:else}
            <p class="sure">{sure}</p>
            <div class="big">{#key best.label}<span class="sh glyph">{best.char}</span>{/key}<b>{nameOf(best)}</b></div>
            <dl>{#each recipe(best) as [k, v]}<div><dt>{k}</dt><dd>{v}</dd></div>{/each}</dl>
          {/if}
        </div>
        {#if found.length && !scribble}
          <div class="others" role="group" aria-label="Signs it could be">
            {#each found as f, i (f.sign.label)}<button class="other" aria-pressed={pick === i} onclick={() => (pick = i)}><span class="sh">{f.sign.char}</span><small>{tagOf(f.sign)}</small></button>{/each}
          </div>
          <button class="btn" onclick={keep}>Keep it and write the next one</button>
        {/if}
        <div class="linebox">
          <h3>Your line</h3>
          {#if kept}
            <p class="sh kept" role="img" aria-label={latin}>{kept}</p>
            <p class="latin">{latin}</p>
            <ul class="senses">{#each senses as [w, m]}<li>{#if m}<a href="{link('/dictionary')}#{encodeURIComponent(w)}">{w}</a> means {m}{:else}<b>{w}</b> <span class="muted">is not in the dictionary (yet)</span>{/if}</li>{/each}</ul>
            <div class="padbtns">
              <button class="btn ghost small" onclick={() => (kept += ' ')} disabled={kept.endsWith(' ')}>Space</button>
              <button class="btn ghost small" onclick={() => (kept = kept.slice(0, -1))}>Delete last</button>
              <button class="btn ghost small" onclick={() => copy('sh', kept)}>{copied === 'sh' ? 'Copied' : copied === 'no' ? 'Copying is blocked here' : 'Copy the Shibo'}</button>
              <a class="btn ghost small" href="{link('/translator')}#ri={encodeURIComponent(latin.trim())}">Translate it</a>
            </div>
          {:else}
            <p class="muted">Signs you keep collect here, and the page looks up the words they spell. Try <button class="textlink" onclick={() => show(sign('ka'))}>ka</button> and then <button class="textlink" onclick={() => show(sign('to'))}>to</button>.</p>
          {/if}
        </div>
      </div>
    {:else}
      <div class="right">
        <div class="levels" role="group" aria-label="How much help">
          {#each LEVELS as [k, t]}<button class="chip" aria-pressed={level === k} onclick={() => setLevel(k)}>{t}</button>{/each}
        </div>
        {#if word}
          <p class="wordline"><b>{#each word.signs as s, i}<span class:now={i === word.at} class:past={i < word.at}>{tagOf(s).replace('-', '')}</span>{/each}</b> {word.meaning}</p>
        {/if}
        <div class="answer" aria-live="polite">
          {#if verdict}
            <h2>{verdict.right ? (verdict.grade === 3 ? `A clear ${nameOf(target)}` : verdict.grade === 2 ? `That is ${nameOf(target)}` : `${nameOf(target)}, just about`) : verdict.fits ? `That reads as ${nameOf(verdict.read)}` : 'Not a sign yet'}</h2>
            <ul class="notes">{#each tips as [k, t]}<li class={k}>{t}</li>{/each}</ul>
            {#if overlay}<p class="muted small">The dotted pink line is the model for {nameOf(target)}, laid over your drawing.</p>{/if}
            <div class="padbtns">
              {#if verdict.right}
                <button class="btn" onclick={next}>{word && word.at + 1 >= word.signs.length ? 'Another word' : 'Next sign'}</button>
                <button class="btn ghost" onclick={wipe}>Write it again</button>
              {:else}
                <button class="btn" onclick={wipe}>Try again</button>
                <button class="btn ghost" onclick={next}>Skip it</button>
              {/if}
            </div>
          {:else}
            <div class="ask">
              <h2>Write {nameOf(target)}</h2>
              {#if !hidden}<span class="sh glyph" aria-hidden="true">{target.char}</span>{/if}
            </div>
            {#if hidden}
              <p class="muted">No peeking: the sign shows up when you have it right. <button class="textlink" onclick={() => show()}>Show me</button> if you are stuck.</p>
            {:else}
              <dl>{#each recipe(target) as [k, v]}<div><dt>{k}</dt><dd>{v}</dd></div>{/each}</dl>
              <p class="muted small">{target.strokes.length === 1 ? 'One stroke.' : `${target.strokes.length} strokes.`} {level === 'trace' ? 'Follow the pale sign, or press Show me to see it written.' : 'Press Show me to see it written.'}</p>
            {/if}
          {/if}
        </div>
      </div>
    {/if}
  </div>
</section>

{#if mode === 'practise'}
  <section class="wrap sets">
    <h2>Pick what to practise</h2>
    <div class="setrow" role="group" aria-label="Practice sets">
      {#each SETS as s}<button class="chip" aria-pressed={set === s.id} onclick={() => choose(s.id)}>{s.title} <i>{count(s)}/{s.labels.length}</i></button>{/each}
      <button class="chip" aria-pressed={set === 'words'} onclick={() => choose('words')}>Whole words</button>
    </div>
    {#if current}
      <p class="muted">{current.about}</p>
      <div class="grid">
        {#each current.labels as l (l)}
          {@const s = sign(l)}
          <button class="cell" class:copied={done[l] === 1} class:known={done[l] === 2} aria-pressed={target.label === l} aria-label="{nameOf(s)}{done[l] === 2 ? ', written from memory' : done[l] ? ', copied' : ''}" onclick={() => aim(s)}>
            {#if level !== 'memory' || done[l] === 2}<span class="sh">{s.char}</span>{:else}<span class="blank">?</span>{/if}<small>{tagOf(s)}</small>
          </button>
        {/each}
      </div>
      <p class="legend muted"><span><i class="k1"></i>copied</span><span><i class="k2"></i>written from memory</span><span>Tracing is for warming up and is not counted.</span></p>
    {:else}
      <p class="muted">A word from the dictionary, one sign at a time. <button class="textlink" onclick={newWord}>Give me another word</button>.</p>
    {/if}
  </section>
{/if}

<section class="wrap narrow how">
  <h2>How the page reads you</h2>
  <p>It lays your drawing over each of the 142 signs, shifts and tilts it until it fits as well as it can, lets the head, the stem and the small marks each move a little, and picks the sign with the least left over. It knows nothing but the shapes of the signs, and everything happens in your browser.</p>
  <p>The usual order is head, stem, then the small marks from top to bottom, with the two voicing marks last. More about how the signs are built is on the <a href={link('/script')}>Shibo script</a> page.</p>
</section>

<style>
  /* the strokes are those of the main Shibo font, so the signs here ignore the Sans switch */
  .desk, .sets { --shibo: "Shibo"; }
  .modes { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
  .modes .chip { font-size: 17px; min-height: 44px; padding: 8px 20px; }
  .desk { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(22px, 4vw, 56px); align-items: start; }
  .left :global(.pad) { width: 100%; max-width: min(540px, 74svh); }
  .left { --guide: light-dark(#cfd8ee, #333d6c); }
  .hint { position: absolute; left: 0; right: 0; bottom: 5%; margin: 0; text-align: center; color: var(--muted); pointer-events: none; }
  .padbtns { display: flex; flex-wrap: wrap; gap: 10px 12px; margin-top: 16px; }
  .right { display: flex; flex-direction: column; align-items: flex-start; gap: 18px; }
  .right > * { max-width: 100%; }
  .answer { width: 100%; min-height: 250px; }
  .answer h2 { margin-bottom: .35em; }
  .sure { margin: 0; color: var(--muted); }
  .big { display: flex; align-items: center; gap: 22px; margin: 0 0 8px; }
  .big b { font: 400 clamp(34px, 5vw, 56px)/1.1 var(--display); }
  .glyph { color: var(--blue); line-height: 1.2; }
  .big .glyph { font-size: clamp(90px, 12vw, 140px); }
  .ask { display: flex; align-items: center; justify-content: space-between; gap: 20px; }
  .ask { margin-bottom: 10px; }
  .ask h2 { margin: 0; }
  .ask .glyph { font-size: clamp(72px, 9vw, 104px); }
  dl { margin: 0 0 12px; }
  dl div { display: grid; grid-template-columns: 9.5em minmax(0, 1fr); gap: 4px 12px; padding: 6px 0; border-bottom: 1.5px dashed var(--line); }
  dt { font-weight: 700; }
  dd { margin: 0; }
  .small { font-size: 15px; }
  .btn.small { font-size: 14px; }

  .others { display: flex; flex-wrap: wrap; gap: 8px; }
  .other { display: flex; flex-direction: column; align-items: center; width: 64px; padding: 4px 4px 6px; border: 2px solid var(--line); border-radius: 12px 4px 12px 4px; background: transparent; cursor: pointer; transition: transform .2s var(--ease-spring), border-color .15s; }
  .other .sh { font-size: 32px; line-height: 1.2; }
  .other small { font: 500 12px var(--mono); }
  .other:hover { transform: translateY(-2px); border-color: var(--ink); }
  .other[aria-pressed="true"] { background: var(--yellow); border-color: var(--yellow); color: var(--on-yellow); }

  .linebox { width: 100%; padding: 16px 20px 18px; background: var(--blue-tint); border-radius: 6px 18px 6px 18px; }
  .linebox h3 { margin-bottom: .3em; }
  .linebox p { margin: 0; }
  .kept { font-size: 46px; line-height: 1.35; color: var(--blue); overflow-wrap: anywhere; white-space: pre-wrap; }
  .latin { font-weight: 700; }
  .senses { list-style: none; margin: 4px 0 0; padding: 0; }
  .textlink { padding: 0; border: 0; background: none; color: var(--blue); font-weight: 700; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; cursor: pointer; }

  .levels { display: flex; flex-wrap: wrap; gap: 8px; }
  .wordline { margin: 0; color: var(--muted); }
  .wordline b { font: 400 26px/1.2 var(--display); color: var(--ink); margin-right: 10px; }
  .wordline .now { color: var(--pink); text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 5px; }
  .wordline .past { color: var(--green); }
  .notes { list-style: none; margin: 0 0 12px; padding: 0; }
  .notes li { padding: 7px 0 7px 30px; position: relative; border-bottom: 1.5px dashed var(--line); }
  .notes li::before { position: absolute; left: 2px; font-weight: 700; }
  .notes .good::before { content: "✓"; color: var(--green); }
  .notes .fix::before { content: "✎"; color: var(--pink); }
  .notes .note::before { content: "→"; color: var(--yellow-ink); }
  .stamp { position: absolute; right: 5%; top: 5%; padding: 4px 16px 6px; border: 4px solid var(--green); border-radius: 12px 5px 12px 5px; color: var(--green); font: 400 24px/1.2 var(--display); rotate: 9deg; pointer-events: none; }
  .stamp.big { font-size: 32px; }

  .sets { padding-top: clamp(36px, 5vw, 64px); }
  .setrow { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 8px; }
  .cell { display: flex; flex-direction: column; align-items: center; padding: 6px 4px 8px; border: 0; border-radius: 10px 4px 10px 4px; background: var(--sheet); cursor: pointer; transition: transform .2s var(--ease-spring); }
  .cell:hover { transform: scale(1.06); }
  .cell .sh, .blank { font-size: 38px; line-height: 1.25; }
  .blank { color: var(--muted); font-family: var(--display); }
  .cell small { font: 500 13px var(--mono); }
  .cell.copied { background: var(--yellow-tint); }
  .cell.known { background: var(--yellow); color: var(--on-yellow); }
  .cell[aria-pressed="true"] { box-shadow: 0 0 0 3px var(--ink); }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 20px; margin: 14px 0 0; font-size: 15px; }
  .legend i { display: inline-block; width: 14px; height: 14px; margin-right: 7px; border-radius: 4px 2px 4px 2px; vertical-align: -2px; }
  .k1 { background: var(--yellow-tint); box-shadow: inset 0 0 0 1px var(--line); }
  .k2 { background: var(--yellow); }
  .how { padding-top: clamp(40px, 6vw, 76px); padding-bottom: clamp(40px, 6vw, 76px); }

  @media (prefers-reduced-motion: no-preference) {
    .stamp { animation: thump .4s var(--ease-out) both; }
    .big .glyph { animation: land .3s var(--ease-spring) both; }
  }
  @keyframes thump { from { opacity: 0; transform: scale(2.2) rotate(-14deg); } 60% { opacity: 1; transform: scale(.94); } to { transform: none; } }
  @keyframes land { from { transform: scale(.8) rotate(-6deg); } to { transform: none; } }
  @media (max-width: 760px) {
    .desk { grid-template-columns: minmax(0, 1fr); }
    .left :global(.pad) { max-width: min(100%, 62svh); margin-inline: auto; }
    .answer { min-height: 0; }
    dl div { grid-template-columns: 8em minmax(0, 1fr); }
  }
</style>
