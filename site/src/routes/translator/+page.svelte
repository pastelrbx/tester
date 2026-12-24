<script>
  /* English <-> Ringa translator. The engine is tools/translator_engine.js (rule-based,
     no AI), turned into an ES module with the dictionary by tools/build_translator.py. */
  import { onMount } from 'svelte';
  import { flip } from 'svelte/animate';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import makeRinga from '#lib/generated/translator.js';
  import LEX from '#lib/generated/translator-lexicon.json';
  import S from '#lib/shibo.js';
  import Say from '#lib/components/Say.svelte';
  import PageHead from '#lib/components/PageHead.svelte';
  import { calm, link } from '#lib/site.js';
  import { countWords } from '#lib/count.js';

  const R = makeRinga(LEX);
  const WORDS = countWords(LEX).words.toLocaleString('en');   // same count as the Dictionary page

  // examples by what they show; the last tab changes with the direction
  const EX = {
    en: {
      Everyday: ["I'm looking for my cat.", 'She works in a hospital.', 'My sister and I went to the cinema.', "It's too expensive.", 'I already ate.', 'I would like a cup of tea, please.'],
      Questions: ['Where are you going?', 'How many cats do you have?', "Why didn't you call me?", 'Which book do you want?', 'Can you help me?', 'What time is it?'],
      'Longer ones': ['The boy who broke the window ran away.', 'If it rains, we will stay at home.', 'I ate because I was hungry.', 'When I was a child, I lived in Norway.', 'She is taller than me.', 'The book that I bought is very good.'],
    },
    ri: {
      Everyday: ['Apo obu mi su eda.', 'In-hausu, kato su esuta.', 'Mi su nyuzikomen.', 'Mi su shon zoeda.', 'Dito su mera dure dan dato.'],
      Questions: ['Tu su hu kue?', 'Wara na va kue?', 'Wi obu tu su ribu kue?', 'Papa zikomen kue?', 'Eto su gudo ya?'],
      'Casual and mixed order': ['Kafe mi vori.', 'Fisu kato zoeda.', 'Mi su eda apo obu.', 'Mi ribu tu.', 'Hausu na mi va.', 'Mi tema, kafe dirinka.'],
    },
  };

  // a word in Shibo, or null when it can't be written in Shibo (names, unknown words)
  function wordToShibo(w) {
    try { S.syllabify(w); return S.convert(w); } catch { return null; }
  }
  // Shibo text read back into letters, sentence starts capitalised
  const fromShibo = (t) => S.toLatin(t).replace(/(^|[.?!]\s*)([a-z])/g, (m, a, b) => a + b.toUpperCase());
  function toShibo(text) {
    const parts = [];
    for (const tok of text.match(/«[^»]*»|[A-Za-z']+|[.,?!]|\s+|./g) || []) {
      if (/^\s+$/.test(tok)) parts.push({ t: ' ' });
      else if (S.SIGN[tok] && tok !== 'n') parts.push({ t: String.fromCodePoint(S.SIGN[tok]) });
      else if (/^[A-Za-z']+$/.test(tok)) { const s = wordToShibo(tok); parts.push(s ? { t: s } : { t: tok, plain: true }); }
      else if (tok.startsWith('«')) parts.push({ t: tok.slice(1, -1), plain: true });
    }
    return parts;
  }

  let dir = $state('en');        // 'en': English -> Ringa; 'ri': Ringa -> English
  let src = $state(EX.en.Everyday[0]);
  let text = $state(EX.en.Everyday[0]);   // src, settled (typing is debounced)
  let showSh = $state(true), showGloss = $state(true);
  let spin = $state(0);
  let q = $state('');
  let kind = $state(0);          // which group of examples is open
  let picked = $state(null);     // the word chip whose dictionary entry is shown
  let toastMsg = $state('');
  let ready = $state(false);
  let timer, toastTimer;

  const langs = $derived(dir === 'en' ? ['English', 'Ringa'] : ['Ringa', 'English']);

  const kinds = $derived(Object.keys(EX[dir]));

  const result = $derived.by(() => {
    if (!text.trim()) return null;
    if (dir === 'en') {
      const r = R.enToRinga(text);
      const back = R.ringaToEn(r.ringa).english;
      return { ringa: r.ringa, out: r.ringa.replace(/[«»]/g, ''), html: true, back: back ? ['Reads back as', back] : null, notes: r.notes, unknown: r.unknown };
    }
    const ringa = S.hasShibo(text) ? fromShibo(text) : text;
    const r = R.ringaToEn(ringa);
    return { ringa, out: r.english, html: false, back: ringa !== text ? ['Read from Shibo as', ringa] : null, notes: r.notes, unknown: r.unknown };
  });
  const shParts = $derived(result ? toShibo(result.ringa) : []);
  const shText = $derived(shParts.filter((p) => !p.plain).map((p) => p.t).join(''));
  const gloss = $derived.by(() => {
    if (!result || !showGloss) return [];
    return R.ringaGloss(result.ringa).map((x, i) => {
      if (x.br) return { br: true, k: 'br' + i };
      const entry = x.a && x.a.entries && x.a.entries[0];
      return { k: i + x.w, i, entry, note: x.name ? 'a name, kept as it is' : x.unknown ? 'not in the dictionary' : x.g, cls: [x.role || 'other', x.unknown ? 'unk' : ''].join(' '), w: x.w.replace(/[«»]/g, ''), g: x.g };
    });
  });
  const chosen = $derived(picked === null ? null : gloss.find((x) => x.i === picked && !x.br) || null);
  $effect(() => { result; picked = null; });       // a new sentence closes the open word
  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
  const outHtml = $derived(result ? (result.html ? esc(result.ringa).replace(/«([^»]*)»/g, '<span class="unk" title="not in the dictionary">$1</span>') : esc(result.out)) : '');

  function onInput() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (dir === 'en' && S.hasShibo(src)) dir = 'ri';   // Shibo text is always Ringa
      text = src;
    }, 120);
  }
  $effect(() => {
    if (!ready) return;
    history.replaceState(history.state, '', text.trim() ? '#' + dir + '=' + encodeURIComponent(text) : location.pathname);
  });

  function swap() {
    spin += 180;
    const out = result?.out || '';
    dir = dir === 'en' ? 'ri' : 'en';
    if (out) src = text = out;
  }
  function example(e) { src = text = e; }
  function addWord(e) {
    const word = dir === 'en' ? e.m.split(/[,(;/]/)[0].trim() : e.r;
    src = text = (src.trim() ? src.replace(/\s*$/, ' ') : '') + word;
  }
  function toast(m) { toastMsg = m; clearTimeout(toastTimer); toastTimer = setTimeout(() => (toastMsg = ''), 1800); }
  async function copy(s, m) { try { await navigator.clipboard.writeText(s); toast(m); } catch { toast('Copying is blocked here'); } }

  const dq = $derived(S.hasShibo(q) ? fromShibo(q).toLowerCase() : q);
  const hits = $derived(dq.trim() ? R.search(dq) : []);

  onMount(() => {
    const m = location.hash.match(/^#(en|ri)=(.*)$/);
    if (m) { dir = m[1]; src = text = decodeURIComponent(m[2]); }
    ready = true;
  });
  const gIn = (i) => (calm() ? { duration: 0 } : { y: 10, duration: 320, delay: Math.min(i, 14) * 30, easing: cubicOut });
</script>

<svelte:head>
  <title>Translator · Ringa</title>
  <meta name="description" content="Translate between English and Ringa, the constructed language, and see the result in the Shibo script." />
</svelte:head>

<PageHead title="Translator" shibo="tara">
  Type English to get Ringa, or Ringa to get English. Every result comes with a word-by-word breakdown, so you can see how the object, subject and verb line up, and you can show it in the Shibo script.
</PageHead>

<section class="wrap">
  <div class="desk" aria-label="Translator">
    <div class="tbar">
      <div class="dir">
        {#each [langs[0], 'swap', langs[1]] as l (l)}
          <span class="slot" animate:flip={{ duration: 450, easing: cubicOut }}>
            {#if l === 'swap'}
              <button class="swap" onclick={swap} title="Swap languages" aria-label="Swap languages" style="--r:{spin}deg">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3 8l4 4" /><path d="M3 8h14" /><path d="m17 20 4-4-4-4" /><path d="M21 16H7" /></svg>
              </button>
            {:else}<span class="lang">{l}</span>{/if}
          </span>
        {/each}
      </div>
      <div class="toggles">
        <label class="tg"><input type="checkbox" bind:checked={showSh} /> Shibo script</label>
        <label class="tg"><input type="checkbox" bind:checked={showGloss} /> Word by word</label>
      </div>
    </div>
    <div class="panes">
      <div class="pane">
        <div class="label"><span>{langs[0]}</span><button class="btn ghost small" onclick={() => (src = text = '')}>Clear</button></div>
        <textarea bind:value={src} oninput={onInput} spellcheck="false" autocomplete="off" aria-label="Text to translate"
          placeholder={dir === 'en' ? 'Type an English sentence…' : 'Type or paste Ringa, in letters or in Shibo, e.g. Apo obu mi su eda.'}></textarea>
        <div class="examples">
          <div class="kinds" role="group" aria-label="Examples">
            {#each kinds as k, i (k)}<button class="kind" aria-pressed={kind === i} onclick={() => (kind = i)}>{k}</button>{/each}
          </div>
          {#each EX[dir][kinds[kind]] as e (e)}<button class="chip" onclick={() => example(e)}>{e}</button>{/each}
        </div>
      </div>
      <div class="pane out-pane" aria-live="polite">
        <div class="label"><span>{langs[1]}</span></div>
        {#if result}
          {#key result.out}
            <p class="result" in:fly={{ y: 8, duration: calm() ? 0 : 260 }}>{@html outHtml}</p>
          {/key}
          {#if showSh}
            <p class="shibo" class:brush={!calm()}>{#each shParts as p}{#if p.plain}<span class="plain">{p.t}</span>{:else}{p.t}{/if}{/each}</p>
          {/if}
          <div class="actions">
            <Say text={dir === 'en' ? result.out : text} label={dir === 'en' ? 'Hear it' : 'Hear the Ringa'} />
            <button class="btn small" onclick={() => copy(result.out, 'Copied')}>Copy</button>
            {#if showSh}<button class="btn ghost small" onclick={() => copy(shText, 'Copied Shibo text (needs the Shibo font to display)')}>Copy Shibo text</button>{/if}
            <button class="btn ghost small" onclick={() => copy(location.href, 'Link copied')}>Copy link</button>
          </div>
          {#if result.back}<p class="back">{result.back[0]}: <b>{result.back[1]}</b></p>{/if}
          {#if showGloss}
            <div class="gloss">
              {#each gloss as x, i (x.k)}
                {#if x.br}<span class="br"></span>{:else}
                  <button class="w {x.cls}" aria-expanded={picked === x.i} onclick={() => (picked = picked === x.i ? null : x.i)} in:fly={gIn(i)}><b>{x.w}</b><i>{x.g}</i></button>
                {/if}
              {/each}
            </div>
            {#if chosen}
              <div class="entry" role="status">
                {#if chosen.entry}
                  <b>{chosen.entry.r}</b> {chosen.entry.m}{#if chosen.entry.e}<span class="from">from {chosen.entry.e}</span>{/if}
                {:else}<b>{chosen.w}</b> {chosen.note}{/if}
              </div>
            {/if}
            <div class="legend">
              <span style="--c:var(--pink-ink)">object · obu</span><span style="--c:var(--blue)">subject · su</span><span style="--c:var(--green)">verb</span><span style="--c:var(--yellow)">place · topic</span>
            </div>
          {/if}
          {#if result.unknown.length || result.notes.length}
            <div class="notes">
              {#if result.unknown.length}<div class="note warn">Not in the dictionary yet: {#each result.unknown as u, i}{i ? ', ' : ''}<b>{u}</b>{/each}. {#if dir === 'en'}You can <a href="{link('/suggest')}#meaning={encodeURIComponent(result.unknown[0])}">suggest a word for “{result.unknown[0]}”</a>.{/if}</div>{/if}
              {#each result.notes as n}<div class="note">{n}</div>{/each}
            </div>
          {/if}
        {:else}
          <p class="result empty">{dir === 'en' ? 'Apo obu mi su eda.' : 'I eat an apple.'}</p>
        {/if}
      </div>
    </div>
  </div>
</section>

<section class="wrap lower">
  <div class="dictbox">
    <h2>Dictionary</h2>
    <p class="muted">Search in either language. Click a word to add it to the translator.</p>
    <input class="search" type="search" bind:value={q} placeholder="cat, kato, water, eat, or Shibo…" autocomplete="off" spellcheck="false" aria-label="Search the dictionary" />
    <ul class="dict">
      {#if !dq.trim()}
        <li class="empty">{WORDS} words. Try <i>family</i>, <i>red</i>, <i>go</i> or <i>hausu</i>.</li>
      {:else if !hits.length}
        <li class="empty">No match for “{#if S.hasShibo(q)}<span class="sh">{q}</span>” (read as {dq.trim()}){:else}{q}”{/if}. The dictionary has {WORDS} words; new ones are added in data/lexicon/.</li>
      {:else}
        {#each hits as e (e.r + e.m)}
          <li><button onclick={() => addWord(e)}>
            <span class="rw">{e.r}</span><span class="m">{e.p === 'num' ? e.m + ' (number)' : e.m}</span><span class="p">{e.p}</span>
            <span class="s2"><span>{e.e || e.s || ''}</span><span class="sh">{wordToShibo(e.r) || ''}</span></span>
          </button></li>
        {/each}
      {/if}
    </ul>
  </div>
  <aside class="cards">
    <div class="card">
      <h3>How a Ringa sentence is built</h3>
      <div class="tpl"><span class="o">apo</span><span class="pp">obu</span><span class="s">mi</span><span class="pp">su</span><span class="v">eda</span></div>
      <p>Object first, then the subject, then the verb. The particle <b>obu</b> marks the object and <b>su</b> marks the subject, so <i>Apo obu mi su eda</i> is “I eat an apple”. Adjectives follow their noun (<i>kato suvato</i>, black cat). Prepositions and numbers come before it (<i>in-hausu</i>, at home; <i>tiri kato</i>, three cats).</p>
    </div>
    <div class="card">
      <h3>Four prefixes, no conjugation</h3>
      <div class="pref"><div><b>zo-</b><small>past</small></div><div><b>zi-</b><small>future</small></div><div><b>nyu-</b><small>not</small></div><div><b>ju-</b><small>plural</small></div></div>
      <p><i>nyu-zo-eda</i> → <b>nyuzoeda</b>, “did not eat”. Questions end in <b>kue</b>; <b>po</b> makes anything polite.</p>
    </div>
    <div class="card">
      <h3>What it can and can't do</h3>
      <p>It follows the grammar and the dictionary with fixed rules, and uses no AI. It reads everyday sentences: questions, commands, tense, “if”, “because”, “when”, comparisons, and descriptions like “the book that I bought”. Ringa can be casual (<i>Kafe mi vori</i>) or in another order, as long as <b>su</b> and <b>obu</b> are there.</p>
      <p>Words it doesn't know are marked in pink, and names are kept. Ringa has no “a” or “the”, and one present tense, so the English picks one: “eats” can also be “is eating”.</p>
    </div>
  </aside>
</section>
<p class="wrap tfoot muted">The dictionary is read from <code>data/lexicon/</code> by <code>tools/build_translator.py</code>; the grammar rules follow <code>ringa/02-grammar.md</code>. Shibo text uses the Shibo font (Private Use Area U+EE00–EEFF).</p>

{#if toastMsg}<div class="toast" role="status" transition:fly={{ y: 20, duration: 250 }}>{toastMsg}</div>{/if}

<style>
  .desk { background: var(--sheet); border-radius: 24px 8px 24px 8px; overflow: hidden; }
  .tbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px 20px; padding: 12px clamp(14px, 2.4vw, 24px); background: var(--ink); color: var(--paper); }
  .dir { display: flex; align-items: center; gap: 6px; }
  .slot { display: inline-flex; }
  .lang { font: 400 21px var(--display); min-width: 100px; text-align: center; }
  .swap { width: 44px; height: 44px; border-radius: 50%; border: 0; background: var(--yellow); color: var(--on-yellow); cursor: pointer; display: grid; place-items: center; transform: rotate(var(--r)); transition: transform .6s var(--ease-spring); }
  .swap:hover { background: var(--pink-ink); }
  .toggles { display: flex; gap: 16px; flex-wrap: wrap; }
  .tg { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; cursor: pointer; user-select: none; }
  .tg input { appearance: none; width: 38px; height: 22px; border-radius: 999px; background: color-mix(in srgb, var(--paper) 25%, var(--ink)); position: relative; cursor: pointer; margin: 0; transition: background-color .2s; }
  .tg input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--paper); transition: transform .35s var(--ease-spring); }
  .tg input:checked { background: var(--green); }
  .tg input:checked::after { transform: translateX(16px); }
  .tg input:focus-visible { outline: 3px solid var(--yellow); outline-offset: 2px; }

  .panes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); }
  .pane { padding: 18px clamp(14px, 2.4vw, 26px); display: flex; flex-direction: column; gap: 12px; }
  .out-pane { background: var(--blue-tint); }
  .label { display: flex; justify-content: space-between; align-items: center; font: 500 13px var(--mono); color: var(--muted); min-height: 36px; }
  textarea { width: 100%; min-height: 190px; resize: vertical; font: 700 22px/1.5 var(--text); font-family: var(--text), var(--shibo); padding: 0; border: 0; background: transparent; }
  textarea:focus { outline: none; }
  textarea::placeholder { color: var(--muted); opacity: .6; }
  .examples { display: flex; flex-wrap: wrap; gap: 6px; }
  .kinds { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 2px 16px; }
  .kind { border: 0; background: none; padding: 6px 0 4px; min-height: 36px; font: 700 14.5px var(--text); color: var(--muted); cursor: pointer; border-bottom: 3px solid transparent; transition: border-color .2s, color .2s; }
  .kind:hover { color: var(--ink); }
  .kind[aria-pressed='true'] { color: var(--ink); border-bottom-color: var(--pink-ink); }
  .result { margin: 0; font: 700 clamp(24px, 2.8vw, 32px)/1.35 var(--text); overflow-wrap: anywhere; }
  .result :global(.unk) { color: var(--pink); border-bottom: 3px dotted var(--pink); }
  .result.empty { color: var(--muted); opacity: .55; }
  .shibo { margin: 0; font-family: var(--shibo); font-size: clamp(40px, 5.4vw, 62px); line-height: 1.35; color: var(--blue); overflow-wrap: anywhere; word-break: break-all; }
  .shibo .plain { font: 500 .4em var(--text); color: var(--muted); vertical-align: middle; margin: 0 .2em; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .back { margin: 0; font-size: 15px; color: var(--muted); }
  .back b { color: var(--ink); }
  .gloss { display: flex; flex-wrap: wrap; gap: 6px; align-items: flex-start; }
  .w { display: flex; flex-direction: column; align-items: center; padding: 5px 10px 4px; border-radius: 9px; background: var(--paper); border: 0; border-top: 4px solid var(--muted); color: inherit; cursor: pointer; transition: transform .2s var(--ease-spring); }
  .w:hover { transform: translateY(-2px); }
  .w[aria-expanded='true'] { background: var(--yellow-tint); }
  .entry { background: var(--yellow-tint); border-radius: 4px 14px 4px 14px; padding: 10px 14px; font-size: 15px; overflow-wrap: anywhere; }
  .entry b { font: 400 19px var(--display); margin-right: 6px; }
  .entry .from { display: block; font-size: 13px; color: var(--muted); }
  .w b { font: 700 16px/1.2 var(--text); }
  .w i { font: 500 11.5px/1.3 var(--mono); font-style: normal; color: var(--muted); white-space: nowrap; }
  .w.subj { border-top-color: var(--blue); } .w.subj b { color: var(--blue); }
  .w.obj { border-top-color: var(--pink-ink); } .w.obj b { color: var(--pink); }
  .w.verb { border-top-color: var(--green); } .w.verb b { color: var(--green); }
  .w.goal, .w.topic { border-top-color: var(--yellow); }
  .w.part { background: transparent; border-top-color: var(--line); box-shadow: inset 0 0 0 1.5px var(--line); }
  .w.part b { color: var(--muted); }
  .w.unk { box-shadow: inset 0 0 0 2px var(--pink); }
  .br { flex-basis: 100%; height: 0; }
  .legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 13px; color: var(--muted); }
  .legend span::before { content: ""; display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; background: var(--c); }
  .notes { display: grid; gap: 6px; font-size: 14px; }
  .note { background: var(--yellow-tint); border-radius: 10px; padding: 8px 12px; }
  .note.warn { background: var(--pink-tint); }

  .lower { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: clamp(20px, 3vw, 40px); align-items: start; margin-top: clamp(40px, 5vw, 64px); }
  .search { display: block; width: 100%; height: 52px; padding: 0 16px; border: 0; border-radius: 12px; background: var(--sheet); box-shadow: inset 0 0 0 2.5px var(--ink); font: 500 17px var(--text); font-family: var(--text), var(--shibo); }
  .search:focus { outline: none; box-shadow: inset 0 0 0 3px var(--blue), 5px 5px 0 var(--pink-ink); }
  .dict { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 6px; max-height: 520px; overflow: auto; }
  .dict button { width: 100%; text-align: left; background: var(--sheet); border: 0; border-radius: 10px; padding: 9px 12px; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 2px 12px; align-items: baseline; cursor: pointer; transition: background-color .15s, transform .2s var(--ease-spring); }
  .dict button:hover { background: var(--yellow-tint); transform: translateX(4px); }
  .rw { font: 400 19px var(--display); }
  .p { font: 500 11.5px var(--mono); color: var(--muted); }
  .s2 { grid-column: 1 / -1; display: flex; justify-content: space-between; gap: 10px; font-size: 13px; color: var(--muted); }
  .s2 .sh { font-size: 28px; line-height: 1; color: var(--blue); }
  .dict .empty { color: var(--muted); padding: 12px; border-radius: 10px; box-shadow: inset 0 0 0 2px var(--line); }
  .cards { display: grid; gap: 14px; }
  .card { background: var(--sheet); border-radius: 16px 4px 16px 4px; padding: 18px 20px; }
  .card:nth-child(2) { background: var(--yellow-tint); border-radius: 4px 16px 4px 16px; }
  .card h3 { font-size: 19px; }
  .card p + p { margin-top: 10px; }
  .card p { margin: 0; font-size: 14.5px; color: var(--muted); }
  .tpl { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 10px; font-weight: 700; }
  .tpl span { padding: 5px 10px; border-radius: 8px; background: var(--paper); }
  .tpl .o { color: var(--pink); } .tpl .s { color: var(--blue); } .tpl .v { color: var(--green); }
  .tpl .pp { background: var(--pink-ink); color: #1d1a3a; border-radius: 999px; }
  .pref { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; text-align: center; margin-bottom: 10px; }
  .pref div { background: var(--paper); border-radius: 8px; padding: 8px 4px; }
  .pref b { display: block; font: 400 19px var(--display); color: var(--blue); }
  .pref small { color: var(--muted); }
  .tfoot { font-size: 13.5px; margin-top: 30px; }
  .toast { position: fixed; left: 50%; bottom: calc(22px + env(safe-area-inset-bottom, 0px)); translate: -50% 0; z-index: 60; background: var(--ink); color: var(--paper); padding: 9px 18px; border-radius: 999px; font-size: 14px; font-weight: 700; max-width: calc(100vw - 32px); text-align: center; }
  @media (max-width: 860px) {
    .panes, .lower { grid-template-columns: minmax(0, 1fr); }
    textarea { min-height: 120px; }
  }
  @media (max-width: 480px) { .lang { min-width: 0; font-size: 18px; } }
</style>
