<script>
  import { onMount, tick } from 'svelte';
  import { backOut } from 'svelte/easing';
  import PageHead from '#lib/components/PageHead.svelte';
  import Sh from '#lib/components/Sh.svelte';
  import Say from '#lib/components/Say.svelte';
  import S from '#lib/shibo.js';
  import { calm, link } from '#lib/site.js';
  import { say } from '#lib/voice.js';

  const { V, C, cp, ch, SIGN } = S;
  const COLOR = { none: 'var(--muted)', lips: 'var(--pink)', tip: 'var(--green)', palate: 'var(--blue)', back: 'var(--yellow-ink)' };

  /* ---- live converter ---- */
  const SIGN_MARKS = ['.', ',', '?', '!'];
  const PRESETS = ['Hayo! Ringa shibo.', 'Pan obu kindu su eda!', 'Apo obu mi su eda.', 'Kafe o cha?', 'Gurashi, chao!'];
  let src = $state('Hayo! Ringa shibo.');
  let outEl, srcEl;
  const conv = $derived.by(() => {
    try { return { u: S.units(src), err: '' }; } catch (e) { return { u: null, err: String(e) }; }
  });
  let lastGood = $state([]);
  $effect(() => { if (conv.u) lastGood = conv.u; });
  const shiboText = $derived(lastGood.map((x) => x.s).join(''));

  // the sign being spoken: beats are counted over everything except spaces and punctuation
  let beat = $state(-1);
  const spoken = $derived(lastGood.flatMap((x, i) => (x.l && !SIGN_MARKS.includes(x.l) ? [i] : [])));

  // a sign appears with a little ink-drop bounce
  function drop(node) {
    if (calm()) return { duration: 0 };
    return { duration: 380, css: (t) => `transform: translateY(${(1 - backOut(t)) * -14}px) scale(${.6 + .4 * backOut(t)}); opacity: ${Math.min(1, t * 3)}` };
  }

  /* ---- heads x manners ---- */
  const places = [['lips', 'bowl'], ['tongue tip', 'dash'], ['palate', 'curl'], ['back', 'angle']];
  const rows = [['Stop', 'plain head', ['p', 't', '', 'k']], ['Fricative', 'tick beside', ['f', 's', 'sh', 'h']], ['Nasal', 'head closes into a loop', ['m', 'n', 'ny', '']],
    ['Approximant', 'head becomes a wave', ['w', 'r', 'y', '']], ['Affricate', 'tick across the head', ['', 'ts', 'ch', '']]];
  const voicing = [['p', 'b'], ['t', 'd'], ['k', 'g'], ['s', 'z'], ['sh', 'j']];
  const endings = [['hook', 'turns back up to the left'], ['zig', 'a zig, then a long sweep right'], ['tick', 'plain stem, a short tick low beside it'], ['loop', 'a round loop crossing the stem'], ['curl', 'swings right and back in over itself']];
  const signs = [['n', 'final -n hook'], ['.', 'full stop'], [',', 'comma'], ['?', 'question'], ['!', 'exclamation']];
  const hex = (n) => n.toString(16).toUpperCase();
  let hoverRow = $state(-1), hoverCol = $state(-1);

  /* a sign clicked in the chart flies up into the converter */
  async function addSign(e, r, glyph) {
    say(r).catch(() => {});               // heard as it flies; no sound is no reason to stop the sign
    const from = e.currentTarget.querySelector('.g').getBoundingClientRect();
    src += r;
    await tick();
    const last = outEl?.querySelector('.mora:last-of-type');
    if (!last || calm()) { srcEl.scrollIntoView({ block: 'center' }); return; }
    const box = outEl.getBoundingClientRect();
    const fly = document.createElement('span');
    fly.className = 'sh flyer';
    fly.textContent = glyph;
    fly.style.cssText = `left:${from.left}px;top:${from.top}px;font-size:${from.height / 1.15}px`;
    document.body.append(fly);
    const visible = box.top > 0 && box.bottom < innerHeight;
    if (!visible) outEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    await new Promise((r) => setTimeout(r, visible ? 0 : 420));
    const to = last.getBoundingClientRect();
    last.style.opacity = '0';
    const a = fly.animate([
      { transform: 'translate(0,0) rotate(0) scale(1)' },
      { transform: `translate(${(to.left - from.left) / 2}px, ${Math.min(to.top, from.top) - from.top - 80}px) rotate(-20deg) scale(1.6)`, offset: .45 },
      { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) rotate(0) scale(${to.height / from.height})` },
    ], { duration: 750, easing: 'cubic-bezier(.3,.7,.3,1)' });
    await a.finished.catch(() => {});
    fly.remove();
    last.style.opacity = '';
  }

  /* ---- keyboard pad: plain letters, drawn as Shibo by the Shibo Latin font ---- */
  let pad = $state("Hayo! Kato su eda. Kan'a, chao.");
  let padEl;
  let msg = $state({});
  const fit = () => { if (padEl) { padEl.style.height = 'auto'; padEl.style.height = padEl.scrollHeight + 'px'; } };
  $effect(() => { pad; fit(); });
  onMount(() => { document.fonts?.ready.then(fit); addEventListener('resize', fit); return () => removeEventListener('resize', fit); });
  async function copy(key, text) {
    try { await navigator.clipboard.writeText(text); msg[key] = 'Copied'; } catch { msg[key] = 'Copying is blocked here'; }
    setTimeout(() => (msg[key] = ''), 1400);
  }
</script>

<svelte:head>
  <title>Shibo, the Ringa script · Ringa</title>
  <meta name="description" content="Shibo is Ringa's brush-written featural syllabary: 4 heads, 4 changes, a voicing mark and 5 stem endings. Full chart and live converter." />
</svelte:head>

<PageHead title="Shibo: the shape is the sound" shibo="shibo">
  Shibo is a flowing, brush-written syllabary. Each sign is a small <b>head</b> for the consonant and a falling <b>stem</b> whose ending is the vowel. Learn 4 heads, 4 changes, 1 voicing mark and 5 endings, and you can read all 137 signs.
</PageHead>

<section class="wrap">
  <div class="converter">
    <div class="sheet">
      <p class="out" bind:this={outEl} aria-live="polite">
        {#each lastGood as u, i (i)}{#if u.l == null}{' '}{:else}<span class="mora" class:on={spoken[beat] === i} title="{u.l} · U+{hex(u.s.codePointAt(0))}" in:drop>{u.s}</span>{/if}{/each}
      </p>
      <p class="gl">{#each lastGood.filter((x) => x.l) as u}<span>{u.l}</span>{/each}</p>
      {#if conv.err}<p class="err" role="alert">{conv.err}</p>{/if}
    </div>
    <div class="controls">
      <input bind:this={srcEl} bind:value={src} aria-label="Type romanized Ringa" autocomplete="off" spellcheck="false" />
      <div><Say text={src} label="Hear it" onbeat={(i) => (beat = i)} onend={() => (beat = -1)} /></div>
      <div class="presets"><span class="muted">Try:</span>
        {#each PRESETS as p}<button class="chip" onclick={() => (src = p)}>{p}</button>{/each}
      </div>
    </div>
  </div>
  <p class="byhand"><a class="btn" href={link('/write')}>Write Shibo by hand</a> <span class="muted">Draw a sign and have it read, or practise the strokes. To read faster, play <a href="{link('/games')}#sprint">Shibo sprint</a>. Or see <a href={link('/name')}>your own name in Shibo</a>.</span></p>
</section>

<section class="band">
  <div class="wrap">
    <div class="head2">
      <div><p class="step">Step 1 · the head</p><h2>Where the sound is made</h2></div>
      <p class="muted">The head's shape is a picture of the place in the mouth. One regular change shows how the air comes out. All signs below are shown with the vowel <i>a</i>.</p>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (so that the arrow keys can scroll it in Safari) -->
    <div class="matrix-wrap" tabindex="0" role="region" aria-label="Heads by place and manner, scrolls sideways">
      <div class="matrix" role="table" aria-label="Consonant heads by place and manner">
        <div class="line" role="row">
        <span role="cell"></span>
        {#each places as [p, s], c}<span class="h" role="columnheader" class:hot={hoverCol === c}>{p}<small>{s}</small></span>{/each}
        </div>
        {#each rows as [m, d, cs], r}
          <div class="line" role="row">
          <span class="m" role="rowheader" class:hot={hoverRow === r}><b>{m}</b><small>{d}</small></span>
          {#each cs as c, k}
            {#if c}
              <span class="s" role="cell" onpointerenter={() => { hoverRow = r; hoverCol = k; }} onpointerleave={() => { hoverRow = -1; hoverCol = -1; }}><span class="sh">{ch(cp(c, 'a'))}</span><small>{c}a</small></span>
            {:else}<span class="s none" role="cell"></span>{/if}
          {/each}
          </div>
        {/each}
      </div>
    </div>
    <div class="tip"><b>Voicing is always the same mark.</b> Every voiced sound is its voiceless sign plus two short marks at the top right, like Japanese <i>dakuten</i> but with no exceptions: p→b, t→d, k→g, f→v, s→z, sh→j, ts→dz.
      <div class="voicing">
        {#each voicing as [a, b]}<span class="vp"><span class="sh">{ch(cp(a, 'a'))}</span><span class="muted">→</span><span class="sh v2">{ch(cp(b, 'a'))}</span><small class="muted">{a}a → {b}a</small></span>{/each}
      </div>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="head2">
      <div><p class="step">Step 2 · the stem</p><h2>How the stem ends is the vowel</h2></div>
      <p class="muted">The stem falls from the top right. A small ring in place of the head means “no consonant”, so these are the five bare vowels.</p>
    </div>
    <div class="feats">
      {#each [...V] as v, i}<div class="feat"><span class="sh">{ch(cp('', v))}</span><b>{v} · {endings[i][0]}</b><small>{endings[i][1]}</small></div>{/each}
    </div>
  </div>
</section>

<section class="band chart-band">
  <div class="wrap">
    <div class="head2">
      <div><p class="step">The full chart</p><h2>All 137 syllable signs</h2></div>
      <p class="muted">Rows are consonants, columns are vowels. The last column is the bare consonant, written small on the line, like the small Japanese っ. Click any sign to hear it and send it up to the converter.</p>
    </div>
    <div class="chart-wrap">
      <table class="chart">
        <thead><tr><th></th>{#each [...V, 'bare'] as v}<th>{v}</th>{/each}</tr></thead>
        <tbody>
          {#each C as c}
            <tr>
              <th class="row"><i style="background:{COLOR[S.PLACE[c]]}"></i>{c || 'Ø'}</th>
              {#each [...V, null] as v}
                {#if v == null && !c}<td></td>{:else}
                  <td class:bare={v == null}><button class="cell" title="U+{hex(cp(c, v))}" onclick={(e) => addSign(e, v == null ? c : c + v, ch(cp(c, v)))}><span class="g sh">{ch(cp(c, v))}</span><span class="l">{v == null ? c : c + v}</span></button></td>
                {/if}
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="legend">
      <span><i style="background:var(--pink)"></i>lips (bowl)</span>
      <span><i style="background:var(--green)"></i>tongue tip (dash)</span>
      <span><i style="background:var(--blue)"></i>palate (curl)</span>
      <span><i style="background:var(--yellow-ink)"></i>back of the tongue (angle)</span>
      <span><i style="background:var(--muted)"></i>no consonant (ring)</span>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="head2">
      <div><p class="step">Extra signs</p><h2>Final -n and punctuation</h2></div>
      <p class="muted">Final <i>-n</i> is its own hook that follows the syllable it closes: <i>pan</i> = <i>pa</i> + hook. Spaces between words are optional, because particles already mark where words end.</p>
    </div>
    <div class="feats">
      {#each signs as [k, l]}<div class="feat"><span class="sh">{ch(SIGN[k])}</span><b>{k === 'n' ? '-n' : k}</b><small>{l} · U+{hex(SIGN[k])}</small></div>{/each}
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="head2">
      <div><p class="step">Shibo on your keyboard</p><h2>Type plain letters, read Shibo</h2></div>
      <p class="muted">The Shibo fonts can spell. Type <i>kato</i> and the font joins <i>k</i> + <i>a</i> into <i>ka</i> and <i>t</i> + <i>o</i> into <i>to</i> as ligatures. The pad below is set in <b>Shibo Latin</b>, so what you type stays ordinary letters: copy it, search it, paste it anywhere.</p>
    </div>
    <div class="typepad">
      <div class="pad">
        <textarea bind:this={padEl} bind:value={pad} spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Type romanized Ringa; it is shown in Shibo"></textarea>
        <div class="under">
          <p class="plain">The text is: <b>{pad || ' '}</b></p>
          <div class="btns">
            <button class="btn ghost small" onclick={() => copy('l', pad)}>{msg.l || 'Copy as letters'}</button>
            <button class="btn ghost small" onclick={() => copy('p', S.toLetters(pad))} title="Shibo letter code points U+EEC0–U+EEDA, drawn by the main Shibo font">{msg.p || 'Copy as Shibo letters'}</button>
          </div>
        </div>
      </div>
      <ul class="rules" aria-label="Spelling rules the font follows">
        <li><Sh text="pan" /><p><code>pan</code> <span>an <i>n</i> that no vowel follows is the final hook</span></p></li>
        <li><Sh text="kan'a" /><p><code>kan'a</code> <span>an apostrophe keeps the hook before a vowel or <i>y</i>; it is not drawn</span></p></li>
        <li><Sh text="katta" /><p><code>katta</code> <span>a doubled consonant is a small bare sign (<i>tts</i>, <i>ssh</i>, <i>tch</i> too)</span></p></li>
        <li><Sh text="ai" /><p><code>ai</code> <span>a vowel on its own is the ring-headed vowel sign</span></p></li>
        <li><Sh text="? !" /><p><code>. , ? !</code> <span>become Shibo punctuation; a hyphen joins words and is not drawn</span></p></li>
      </ul>
    </div>
    <p class="muted fonts-note">Two fonts, one set of rules. <b>Shibo</b> (the main font) keeps everything in the Private Use Area: the syllable signs at U+EE00–U+EEBF, and the <b>Shibo letters</b> at U+EEC0–U+EEDA that ligate into syllables. <b>Shibo Latin</b> applies the same ligatures to plain ASCII. Get them from <a href="https://github.com/pastelrbx/tester/tree/main/ringa/font">ringa/font</a>: <code>Shibo-Regular</code>, <code>ShiboLatin-Regular</code>, and the Sans versions.</p>
  </div>
</section>

<section class="band ink">
  <div class="wrap narrow">
    <p class="step">For the technically curious</p>
    <h2>Shibo in Unicode</h2>
    <p>Shibo lives in the Private Use Area at <b>U+EE00–U+EEFF</b>, a range that the ConScript registries leave free. Each sign's code point is <code>U+EE00 + 8 × row + column</code>, where row is the consonant (0 = none) and column is the vowel (a e i o u, then 5 = bare). The Shibo letters at <b>U+EEC0–U+EEDA</b> (one per letter, U+EEC0 + its place in a–z) are drawn as syllables by the font's ligatures, and never mix with the signs. The <a href="https://github.com/pastelrbx/tester/tree/main/ringa/font">Shibo font</a> (TTF and WOFF2) is free to use for anything, with no credit needed, and the text you type above can be copied as real Shibo characters.</p>
    <p class="copyrow"><button class="btn pink" onclick={() => copy('c', shiboText)}>Copy the converter's Shibo text</button> <span class="copied" aria-live="polite">{msg.c || ''}</span></p>
  </div>
</section>

<style>
  .converter { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 0; border-radius: 22px 8px 22px 8px; overflow: hidden; background: var(--sheet); }
  .sheet { padding: clamp(18px, 3vw, 34px); }
  .out { margin: 0; font-family: var(--shibo); font-size: clamp(46px, 8vw, 86px); line-height: 1.45; color: var(--blue); overflow-wrap: anywhere; word-break: break-all; min-height: 1.45em; background-image: linear-gradient(transparent calc(100% - 2px), var(--faint) 0); background-size: 100% 1.45em; }
  .mora { display: inline-block; transition: color .2s; }
  .mora:hover, .mora.on { color: var(--pink); }
  .gl { display: flex; flex-wrap: wrap; gap: 4px; margin: 10px 0 0; }
  .gl span { font: 500 12px var(--mono); padding: 1px 6px; border-radius: 4px; background: var(--faint); color: var(--muted); }
  .err { color: var(--pink); font-weight: 700; margin: 10px 0 0; }
  .controls { padding: clamp(18px, 3vw, 30px); background: var(--blue-tint); display: flex; flex-direction: column; gap: 14px; justify-content: center; }
  .controls input { width: 100%; height: 56px; padding: 0 16px; border: 0; border-radius: 12px; background: var(--paper); box-shadow: inset 0 0 0 2.5px var(--ink); font-size: 19px; font-weight: 700; }
  .controls input:focus { outline: none; box-shadow: inset 0 0 0 3px var(--blue), 5px 5px 0 var(--pink-ink); }
  .presets { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .presets .chip { background: var(--paper); }
  .byhand { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; margin: 24px 0 0; }
  :global(.flyer) { position: fixed; z-index: 90; line-height: 1.15; color: var(--pink); pointer-events: none; }

  .band { padding: clamp(40px, 6vw, 76px) 0 0; }
  .head2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px 40px; align-items: end; margin-bottom: 24px; }
  .head2 p.muted { margin: 0; }
  .head2 h2 { margin: 0; }
  .step { font: 500 14px var(--mono); color: var(--pink); margin: 0 0 6px; }

  .matrix-wrap { overflow-x: auto; }
  .matrix { display: grid; grid-template-columns: minmax(130px, 1.2fr) repeat(4, minmax(78px, 1fr)); gap: 6px; min-width: 520px; }
  .matrix .line { display: contents; }
  .matrix .h, .matrix .m { font-size: 14px; font-weight: 700; padding: 6px; border-radius: 8px; transition: background-color .2s; }
  .matrix .h { text-align: center; }
  .matrix small { display: block; font-weight: 500; color: var(--muted); font-size: 12.5px; }
  .matrix .hot { background: var(--yellow-tint); }
  .matrix .s { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 6px; background: var(--sheet); border-radius: 10px; transition: transform .25s var(--ease-spring), background-color .2s; }
  .matrix .s:not(.none):hover { transform: scale(1.08) rotate(-2deg); background: var(--yellow-tint); }
  .matrix .s .sh { font-size: 40px; line-height: 1.2; color: var(--blue); }
  .matrix .s small { font: 500 12px var(--mono); }
  .matrix .none { background: repeating-linear-gradient(45deg, transparent 0 6px, var(--faint) 6px 8px); }
  .voicing { display: flex; gap: 14px 28px; flex-wrap: wrap; margin-top: 12px; }
  .vp { display: inline-flex; align-items: center; gap: 8px; }
  .vp .sh { font-size: 40px; line-height: 1.2; color: var(--blue); }
  .vp .v2 { color: var(--pink); }

  .feats { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr)); gap: 12px; }
  .feat { display: flex; flex-direction: column; gap: 2px; padding: 16px; background: var(--sheet); border-radius: 14px 4px 14px 4px; }
  .feat:nth-child(even) { border-radius: 4px 14px 4px 14px; }
  .feat .sh { font-size: 58px; line-height: 1.2; color: var(--blue); transition: transform .4s var(--ease-spring); transform-origin: 30% 80%; }
  .feat:hover .sh { transform: rotate(-10deg) scale(1.1); }
  .feat small { color: var(--muted); }

  .chart-wrap { overflow-x: auto; border-radius: 12px; background: var(--sheet); padding: 8px; }
  .chart { border-collapse: separate; border-spacing: 3px; margin: 0 auto; }
  .chart th { font: 500 13px var(--mono); color: var(--muted); padding: 4px 8px; }
  .chart th.row { text-align: left; white-space: nowrap; }
  .chart th.row i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 8px; }
  .chart td { padding: 0; }
  .cell { display: flex; flex-direction: column; align-items: center; width: 100%; min-width: 58px; padding: 6px 4px 4px; border: 0; border-radius: 8px; background: transparent; cursor: pointer; transition: background-color .15s, transform .25s var(--ease-spring); }
  .cell:hover { background: var(--yellow-tint); transform: scale(1.12); position: relative; z-index: 1; }
  .cell:active { transform: scale(.95); }
  .cell .g { font-size: 30px; line-height: 1.2; color: var(--ink); }
  .cell .l { font: 500 11.5px var(--mono); color: var(--muted); }
  .bare .cell .g { color: var(--muted); }
  .legend { display: flex; flex-wrap: wrap; gap: 8px 20px; margin-top: 14px; font-size: 14px; color: var(--muted); }
  .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; }

  .typepad { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 24px; align-items: start; }
  .pad { background: var(--sheet); border-radius: 22px 8px 22px 8px; overflow: hidden; }
  .pad textarea { display: block; width: 100%; min-height: 180px; resize: none; overflow: hidden; border: 0; background: transparent; color: var(--blue); font: clamp(36px, 5vw, 54px)/1.5 var(--shibo-latin); padding: 18px clamp(16px, 3vw, 30px); caret-color: var(--pink); background-image: linear-gradient(var(--faint) 2px, transparent 2px); background-size: 100% 1.5em; background-position: 0 calc(18px + 1.4em); }
  .pad textarea:focus { outline: none; }
  .under { padding: 12px clamp(16px, 3vw, 30px) 16px; border-top: 2px dashed var(--line); display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; }
  .plain { margin: 0; font-size: 14px; color: var(--muted); overflow-wrap: anywhere; }
  .btns { display: flex; flex-wrap: wrap; gap: 8px; }
  .rules { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .rules li { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 12px; align-items: center; }
  .rules :global(.sh) { font-size: 36px; line-height: 1.2; color: var(--blue); text-align: center; }
  .rules p { margin: 0; font-size: 14.5px; }
  .rules span { color: var(--muted); }
  .fonts-note { margin: 24px 0 0; font-size: 15px; }

  .ink { margin-top: clamp(40px, 6vw, 76px); padding-bottom: clamp(40px, 6vw, 76px); background: var(--ink); color: var(--paper); }
  .ink a { color: var(--yellow-on-ink); }
  .ink code { background: color-mix(in srgb, var(--paper) 14%, var(--ink)); }
  .ink .step { color: var(--pink-on-ink); }
  .copyrow { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
  .copied { color: var(--yellow); font-weight: 700; }

  @media (max-width: 860px) {
    .converter, .typepad, .head2 { grid-template-columns: minmax(0, 1fr); }
  }
</style>
