<script>
  /* The sentence playground: a sentence as a row of blocks. The rules live in lib/playground.js,
     the English comes from the translator, the sound from lib/voice.js. */
  import { onMount, onDestroy, tick } from 'svelte';
  import { flip } from 'svelte/animate';
  import { fly, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import makeRinga from '#lib/generated/translator.js';
  import LEX from '#lib/generated/translator-lexicon.json';
  import PageHead from '#lib/components/PageHead.svelte';
  import Say from '#lib/components/Say.svelte';
  import Block from '#lib/components/playground/Block.svelte';
  import { say, hush } from '#lib/voice.js';
  import { convert } from '#lib/shibo.js';
  import { calm, link } from '#lib/site.js';
  import * as P from '#lib/playground.js';

  const R = makeRinga(LEX);
  const byWord = Map.groupBy ? Map.groupBy(LEX, (e) => e.r) : LEX.reduce((m, e) => m.set(e.r, [...(m.get(e.r) || []), e]), new Map());
  const entry = (w, kinds) => (byWord.get(w) || []).find((e) => kinds.includes(P.kindOf(e)));
  const short = (e) => e ? e.m.replace(/\([^)]*\)/g, '').split(/[,;:]/)[0].trim() : '';
  const KINDS = { noun: ['noun'], verb: ['verb'], is: ['adj'], when: ['how'], how: ['how', 'adj'] };
  const glossOf = (b) => (w) => short(w === b.w ? entry(w, KINDS[b.k]) : entry(w, ['adj']));

  const NOUN_PIECES = [['su', 'subject'], ['obu', 'object'], ['tema', 'topic'], ['anka', 'too'], ['na', 'to'], ['bi', 'with'], ['in', 'in, at'], ['ju', 'plural']];
  const VERB_PIECES = [['zo', 'past'], ['zi', 'future'], ['nyu', 'not']];
  const END_PIECES = [['po', 'please'], ['kue', 'question']];
  const PIECES = [['On a noun', NOUN_PIECES], ['On the verb', VERB_PIECES], ['At the end', END_PIECES]];
  const face = (p) => P.fits(p, { k: 'noun' }) && (p === 'in' || p === 'ju') ? p + '-' : ['zo', 'zi', 'nyu'].includes(p) ? p + '-' : p;
  const shelves = Object.keys(P.SHELF);

  const START = 'n.apo...obu_n.mi...su_v.eda';
  const HELLO = 'Every noun wears a particle that shows its part. Drag a block somewhere else and see what happens to the English.';
  const load = (t) => P.unpack(t, entry);

  let s = $state.raw(load(START));
  let sel = $state(null);                          // the chosen block
  let past = $state.raw([]), ahead = $state.raw([]);
  let told = $state.raw({ t: HELLO, n: 0 });       // what the last change did
  let was = $state.raw('');                        // the English before it
  let shelf = $state(0), q = $state('');
  let lit = $state(null), aloud = $state(false), voiceless = $state(false);
  let puzzle = $state(-1), hint = $state(false), solved = $state([]);
  let copied = $state(false), ready = $state(false);
  let drag = $state(null);                         // { kind: block | piece | word, ..., x, y, at, over, out }
  let bench, rowEl, trayEl, saysEl;
  let away = $state(false);                        // the bench is out of sight, the drawer is not

  const english = (x) => { const r = P.read(x); return !x.row.length || !x.row.some((b) => b.k === 'verb' || b.k === 'is') ? '' : R.ringaToEn(P.write(P.plain(x)).text).english; };
  const info = $derived(P.read(s));
  const out = $derived(P.write(s));
  const en = $derived(english(s));
  const chosen = $derived(s.row.find((b) => b.id === sel));
  const done = $derived(puzzle >= 0 && P.PUZZLES[puzzle].done(s));
  const hits = $derived(q.trim() ? R.search(q).filter((e) => P.kindOf(e) && /^[a-z']+$/.test(e.r)).slice(0, 14) : null);
  const words = $derived(hits || P.SHELF[shelves[shelf]].map((w) => { const e = entry(w, [['noun'], ['verb'], ['adj'], ['how', 'adj']][shelf]); return shelf === 3 && P.kindOf(e) === 'adj' ? { ...e, how: true } : e; }));

  /* the words of the English that are new since the last change */
  const marked = $derived.by(() => {
    const a = was.split(' '), b = en.split(' '), n = a.length, m = b.length;
    if (!was || was === en) return b.map((w) => ({ w }));
    const L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)), key = (w) => w.toLowerCase().replace(/[.?!,]/g, '');
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = key(a[i]) === key(b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const res = []; let i = 0, j = 0;
    while (j < m) { if (i < n && key(a[i]) === key(b[j])) { res.push({ w: b[j] }); i++; j++; } else if (i < n && L[i + 1][j] >= L[i][j + 1]) i++; else res.push({ w: b[j++], fresh: true }); }
    return res;
  });

  /* the row as it looks while something is being dragged over it */
  const view = $derived.by(() => {
    if (drag?.kind === 'block' && drag.at != null) return P.move(s, drag.id, drag.at).s.row;
    if (drag?.kind === 'word' && drag.at != null) { const r = [...s.row]; r.splice(drag.at, 0, { id: 'gap', k: 'gap' }); return r; }
    return s.row;
  });

  const ROLE = { s: 'r-s', o: 'r-o', set: 'r-t', goal: 'r-t', with: 'r-t', place: 'r-t' };
  function look(b) {
    if (b.k === 'verb') return { cls: 'r-v', tag: 'verb' };
    if (b.k === 'is') return { cls: 'r-v', tag: 'description' };
    if (b.k !== 'noun') return { cls: 'r-h', tag: b.k };
    const r = info.roles[b.id] || { role: '', why: '' };
    const how = !r.role ? '' : r.why === 'place' ? (r.role === 'o' ? 'comes first' : s.row.filter((x) => x.k === 'noun' && !x.in).length > 1 ? 'comes second' : 'the only noun') : r.why === 'free' ? 'the part left over' : '';
    return { cls: (ROLE[r.role] || 'r-n') + (r.why === 'place' && r.role ? ' loose' : ''), tag: P.names[r.role], how };
  }

  /* ---------- changing the sentence ---------- */
  function commit(change) {
    if (!change || (change.no === '' && !change.s)) return;
    if (change.no) { told = { t: change.no, no: true, n: told.n + 1 }; return; }
    const before = s, en0 = english(before), en1 = english(change.s);
    past = [...past.slice(-60), before]; ahead = [];
    was = en0;
    s = change.s;
    if (!s.row.some((b) => b.id === sel)) sel = null;
    told = { t: P.tell(before, change, en0, en1), n: told.n + 1 };
    if (puzzle >= 0 && P.PUZZLES[puzzle].done(s) && !solved.includes(puzzle)) { solved = [...solved, puzzle]; try { localStorage.setItem('ringa-playground', JSON.stringify(solved)); } catch { /* private window */ } }
    speak();
  }
  function fresh(x, t) {
    if (!x) return;
    past = [...past.slice(-60), s]; ahead = []; was = ''; s = x; sel = null; told = { t, n: told.n + 1 };
  }
  function undo() { if (!past.length) return; ahead = [s, ...ahead]; was = en; s = past.at(-1); past = past.slice(0, -1); sel = null; told = { t: 'One step back.', n: told.n + 1 }; speak(); }
  function redo() { if (!ahead.length) return; past = [...past, s]; was = en; s = ahead[0]; ahead = ahead.slice(1); sel = null; told = { t: 'One step forward.', n: told.n + 1 }; speak(); }

  const onword = (i) => (lit = out.words[i]);
  const onend = () => (lit = null);
  async function speak() {
    if (!aloud) return;
    if (info.problem || !out.text) { hush(); return; }
    try { await say(out.text, { onword, onend }); voiceless = false; } catch { aloud = false; voiceless = true; }
  }
  onDestroy(() => { if (aloud) hush(); });

  function start(i) { puzzle = i; hint = false; fresh(load(P.PUZZLES[i].from), 'A new start. The puzzle is above the blocks.'); bench.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); }
  const nextPuzzle = $derived.by(() => { for (let k = 1; k <= P.PUZZLES.length; k++) { const i = (puzzle + k) % P.PUZZLES.length; if (!solved.includes(i)) return i; } return -1; });

  /* ---------- keyboard ---------- */
  async function focus(id) { await tick(); rowEl?.querySelector(`[data-id="${id}"] [data-main]`)?.focus(); }
  function step(id, by) {
    const i = s.row.findIndex((b) => b.id === id), to = i + by;
    if (i < 0 || to < 0 || to >= s.row.length) return;
    commit(P.move(s, id, to));
  }
  function takeOut(id) { const c = P.drop(s, id); commit(c); if (c.at) focus(c.at); }
  function keys(ev, b) {
    const by = ev.key === 'ArrowLeft' ? -1 : ev.key === 'ArrowRight' ? 1 : 0;
    if (by && (ev.shiftKey || ev.altKey)) { ev.preventDefault(); step(b.id, by); focus(b.id); }
    else if (by) { ev.preventDefault(); const n = s.row[s.row.findIndex((x) => x.id === b.id) + by]; if (n) focus(n.id); }
    else if ((ev.key === 'Delete' || ev.key === 'Backspace')) { ev.preventDefault(); takeOut(b.id); }
    else if (ev.key === 'Escape') sel = null;
  }
  function windowKeys(ev) {
    if (ev.key === 'Escape' && drag) { cancel(); return; }
    if (!(ev.ctrlKey || ev.metaKey) || ev.key.toLowerCase() !== 'z' || /^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) return;
    ev.preventDefault();
    if (ev.shiftKey) redo(); else undo();
  }

  /* ---------- dragging: mouse and pen at once, a finger too on the blocks; in the drawer a finger
     holds still for a moment first, so that the page can still be scrolled ---------- */
  let down = null, dragged = false;
  function grab(ev, what) {
    if (ev.button || !ev.isPrimary) return;
    if (down) cancel();                            // a press whose end never reached the page
    dragged = false;
    const r = ev.currentTarget.getBoundingClientRect();
    down = { what, x: ev.clientX, y: ev.clientY, dx: ev.clientX - r.left, dy: ev.clientY - r.top, id: ev.pointerId, hold: ev.pointerType === 'touch' && what.kind !== 'block' };
    if (down.hold) down.timer = setTimeout(() => { if (down) lift(down.x, down.y); }, 220);
  }
  function lift(x, y) { dragged = true; navigator.vibrate?.(8); drag = { ...down.what, x, y, dx: down.dx, dy: down.dy, at: null, over: null, out: false }; aim(x, y); }
  function pointermove(ev) {
    if (!down || ev.pointerId !== down.id) return;
    if (!drag) {
      const far = Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > (down.hold ? 9 : 6);
      if (!far) return;
      if (down.hold) { release(); return; }        // the finger is scrolling
      lift(ev.clientX, ev.clientY);
    } else aim(ev.clientX, ev.clientY);
  }
  function aim(x, y) {
    const box = rowEl.getBoundingClientRect(), near = x > box.left - 30 && x < box.right + 30 && y > box.top - 40 && y < box.bottom + 24;
    const d = { ...drag, x, y, at: null, over: null, out: !near };
    if (near) {
      const els = [...rowEl.querySelectorAll('[data-id]')].map((el) => ({ id: el.dataset.id, l: el.offsetLeft, t: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
      const px = x - box.left, py = y - box.top;     // against the resting places, not the moving ones
      const under = els.find((e) => px >= e.l - 5 && px <= e.l + e.w + 5 && py >= e.t - 14 && py <= e.t + e.h + 14);
      if (d.kind === 'piece') { const b = s.row.find((b) => b.id === under?.id); d.over = P.has(s, d.piece, null) || ['po', 'kue'].includes(d.piece) ? 'row' : b && P.fits(d.piece, b) ? b.id : null; }
      else if (d.kind === 'word' && P.kindOf(d.e) === 'adj' && !d.e.how) { const b = s.row.find((b) => b.id === under?.id); d.over = b && (b.k !== 'when') ? b.id : null; }
      else if (d.kind === 'word' && P.kindOf(d.e) === 'verb' && s.row.some((b) => b.k === 'verb' || b.k === 'is')) d.over = s.row.find((b) => b.k === 'verb' || b.k === 'is').id;
      else d.at = els.filter((e) => e.id !== d.id && e.id !== 'gap' && (py > e.t + e.h + 6 || (py > e.t - 6 && px > e.l + e.w / 2))).length;
    }
    drag = d;
  }
  function release() { clearTimeout(down?.timer); down = null; }
  function cancel() { release(); drag = null; }
  function pointerup(ev) {
    if (!down || ev.pointerId !== down.id) return;
    const d = drag;
    release(); drag = null;
    if (!d) return;
    setTimeout(() => (dragged = false));             // the click that follows a drag is not a press
    if (d.kind === 'block') {
      if (d.out) commit(P.drop(s, d.id));
      else if (d.at !== s.row.findIndex((b) => b.id === d.id)) commit(P.move(s, d.id, d.at));
    } else if (d.kind === 'piece') {
      if (!d.over) return;
      if (P.has(s, d.piece, s.row.find((b) => b.id === d.over))) { told = { t: `${face(d.piece)} is already there.`, n: told.n + 1 }; return; }
      commit(P.snap(s, d.piece, d.over));
    } else if (d.at != null) commit(P.put(s, d.e, null, d.at));
    else if (d.over) commit(P.put(s, d.e, d.over));
  }
  const press = (f) => () => { if (!dragged) f(); };

  async function copy() { try { await navigator.clipboard.writeText(location.href); copied = true; setTimeout(() => (copied = false), 1600); } catch { /* blocked: the address bar has it */ } }

  $effect(() => { if (ready) history.replaceState(history.state, '', s.row.length ? '#s=' + P.pack(s) : location.pathname); });
  onMount(() => {
    const m = location.hash.match(/^#s=(.+)$/), x = m && load(decodeURIComponent(m[1]));
    if (x) { s = x; if (P.pack(x) !== START) told = { t: 'Somebody built this sentence. Pull it apart and see what happens.', n: 1 }; }
    try { solved = (JSON.parse(localStorage.getItem('ringa-playground')) || []).filter((i) => P.PUZZLES[i]); } catch { /* start fresh */ }
    ready = true;
    // while a word or a piece is being dragged by finger, the page stays where it is
    const still = (ev) => { if (drag) ev.preventDefault(); };
    trayEl.addEventListener('touchmove', still, { passive: false });
    const eye = new IntersectionObserver(() => {
      const said = saysEl.getBoundingClientRect(), box = trayEl.getBoundingClientRect();
      away = said.bottom < 70 && box.bottom > 160;
    }, { threshold: [0, .2, .5, 1] });
    eye.observe(saysEl); eye.observe(trayEl);
    return () => { trayEl?.removeEventListener('touchmove', still); eye.disconnect(); };
  });
  const quick = (d) => (calm() ? 0 : d);
</script>

<svelte:head>
  <title>Sentence playground · Ringa</title>
  <meta name="description" content="Build a Ringa sentence from blocks. Snap on particles and prefixes, move the words around, and see and hear what each change does." />
</svelte:head>
<svelte:window onkeydown={windowKeys} onpointermove={pointermove} onpointerup={pointerup} onpointercancel={cancel} />

<PageHead title="Sentence playground" shibo="satse obu baue">
  A sentence in blocks. Snap pieces on, pull them off, move the words around, and watch the English follow.
</PageHead>

<section class="wrap" aria-label="Sentence playground">
  <div class="bench" bind:this={bench} class:dragging={drag}>
    <div class="bar">
      <div class="set">
        <button class="tool" onclick={() => { puzzle = -1; fresh(P.shake(), 'A new sentence out of the box.'); }}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><circle cx="8.5" cy="8.5" r="1.4" /><circle cx="15.5" cy="15.5" r="1.4" /><circle cx="12" cy="12" r="1.4" /></svg>Shake</button>
        <button class="tool" onclick={() => { puzzle = -1; fresh(P.sentence([]), 'An empty bench. Pick a word below.'); }} disabled={!s.row.length}>Clear</button>
        <button class="tool" onclick={undo} disabled={!past.length} aria-keyshortcuts="Control+Z">Undo</button>
        <button class="tool" onclick={redo} disabled={!ahead.length} aria-keyshortcuts="Control+Shift+Z">Redo</button>
      </div>
      <label class="tg"><input type="checkbox" bind:checked={aloud} onchange={speak} /> Say every change</label>
    </div>

    {#if puzzle >= 0}
      <div class="ask" class:done>
        <p><b>Puzzle {puzzle + 1}.</b> Make it say: {P.PUZZLES[puzzle].ask}{#if hint && !done}<span class="hint">{P.PUZZLES[puzzle].hint}</span>{/if}</p>
        {#if done}
          <span class="gudo" in:scale={{ start: 2.2, duration: quick(350) }}>Gudo!</span>
          {#if nextPuzzle >= 0}<button class="btn small" onclick={() => start(nextPuzzle)}>Next puzzle</button>{:else}<span>All six done.</span>{/if}
        {:else if !hint}<button class="chip" onclick={() => (hint = true)}>Hint</button>{/if}
        <button class="chip" onclick={() => (puzzle = -1)}>{done ? 'Close' : 'Stop'}</button>
      </div>
    {/if}

    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div class="row" bind:this={rowEl} role="group" aria-label="Your sentence" class:over={drag?.over === 'row'} onclick={(ev) => { if (ev.target === rowEl) sel = null; }} onkeydown={null}>
      {#each view as b (b.id)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="block {b.k === 'gap' ? 'gap' : look(b).cls}" data-id={b.id} class:held={drag?.id === b.id} class:out={drag?.id === b.id && drag.out}
          class:can={drag?.kind === 'piece' && P.fits(drag.piece, b)} class:over={drag?.over === b.id}
          animate:flip={{ duration: quick(320), easing: cubicOut }} in:scale={{ start: .7, duration: quick(b.k === 'gap' ? 0 : 220) }}
          onpointerdown={(ev) => { if (b.k !== 'gap') grab(ev, { kind: 'block', id: b.id }); }}
          onkeydown={(ev) => { if (ev.target.matches('[data-main]')) keys(ev, b); }}>
          {#if b.k !== 'gap'}
            {@const l = look(b)}
            <Block block={b} gloss={glossOf(b)} tag={l.tag} how={l.how} chosen={sel === b.id} lit={lit === b.id}
              onpress={press(() => (sel = sel === b.id ? null : b.id))} onstrip={(p) => { if (!dragged) commit(P.strip(s, b.id, p)); }} />
          {/if}
        </div>
      {/each}
      {#each ['po', 'kue'] as p (p)}
        {#if s[p]}<button class="end" class:lit={lit === p} in:scale={{ start: 1.6, duration: quick(300) }} onclick={() => commit(P.snap(s, p))} title="Take it off" aria-label="Take off {p}, {p === 'po' ? 'please' : 'question'}">
          <span class="sh" aria-hidden="true">{convert(p)}</span><b>{p}</b><small>{p === 'po' ? 'please' : 'question'}</small></button>{/if}
      {/each}
      {#if !view.length && !s.po && !s.kue}<p class="empty">Pick a word below, or drag one here.</p>{/if}
    </div>

    <div class="grip" role="group" aria-label="The chosen block">
      {#if chosen}
        <span><b>{P.blockText(chosen)}</b> is chosen.</span>
        <button class="chip" disabled={s.row[0] === chosen} onclick={() => step(sel, -1)}>← Left</button>
        <button class="chip" disabled={s.row.at(-1) === chosen} onclick={() => step(sel, 1)}>Right →</button>
        <button class="chip" onclick={() => commit(P.drop(s, sel))}>Take out</button>
      {:else}<span class="muted">{drag?.kind === 'block' ? 'Let go outside the row to take it out.' : 'Drag a block to move it, or press it to choose it.'}</span>{/if}
    </div>

    <div class="says" bind:this={saysEl} class:off={info.problem}>
      <div class="lines">
        <p class="en" class:weak={info.problem}>{#if en}{#key en}{#each marked as t, i (i)}<span class:fresh={t.fresh}>{t.w}</span>{' '}{/each}{/key}{:else}…{/if}</p>
        <p class="ri">{#if out.text}<Say text={out.text} {onword} {onend} />{/if}<b>{out.text}</b></p>
      </div>
      <div class="told" aria-live="polite" class:no={told.no}>
        {#key told.n}<p in:fly={{ y: 8, duration: quick(240) }}>{told.t}</p>{/key}
        {#if info.problem && s.row.length}<p class="bad"><b>Not clear yet.</b> {info.problem}</p>{:else if info.note}<p class="bad">{info.note}</p>{/if}
        {#if voiceless}<p class="bad">The voice did not load, so the sound is off.</p>{/if}
      </div>
    </div>
  </div>

  <div class="tray" bind:this={trayEl}>
    <div class="box pieces">
      <h2 id="pieces">Pieces</h2>
      {#each PIECES as [title, list] (title)}
        <div class="group" role="group" aria-label={title}>
          <h3>{title}</h3>
          {#each list as [p, m] (p)}
            <button class="piece p-{p}" class:mark={P.MARKS.includes(p)} aria-pressed={P.has(s, p, chosen && P.fits(p, chosen) ? chosen : title === 'On the verb' ? s.row.find((b) => b.k === 'verb' || b.k === 'is') : null)}
              onpointerdown={(ev) => grab(ev, { kind: 'piece', piece: p })} oncontextmenu={(ev) => { if (down) ev.preventDefault(); }}
              onclick={press(() => commit(P.snap(s, p, sel)))}><b>{face(p)}</b><small>{m}</small></button>
          {/each}
        </div>
      {/each}
      <p class="muted tip2">Press a piece to snap it on, or drag it to a block. Press it on the block to take it off.</p>
    </div>

    <div class="box words">
      <h2 id="words">Words</h2>
      <div class="tabs" role="group" aria-label="Kinds of words">
        {#each shelves as k, i (k)}<button class="kind" aria-pressed={!hits && shelf === i} onclick={() => { shelf = i; q = ''; }}>{k}</button>{/each}
      </div>
      <input class="search" type="search" bind:value={q} placeholder="Find any other word, in English or Ringa" aria-label="Find a word" autocomplete="off" autocapitalize="off" spellcheck="false" />
      <div class="chips">
        {#each words as e (e.r + e.p)}
          <button class="w k-{e.how ? 'how' : P.kindOf(e)}" onpointerdown={(ev) => grab(ev, { kind: 'word', e })} oncontextmenu={(ev) => { if (down) ev.preventDefault(); }}
            onclick={press(() => commit(P.put(s, e, sel)))}><b>{e.r}</b><small>{short(e)}</small></button>
        {:else}<p class="muted">Nothing found. The bench takes nouns, verbs, adjectives and adverbs.</p>{/each}
      </div>
      <p class="muted tip2">{chosen ? `A word of the same kind swaps with ${chosen.w}. ` : 'A new word lands where it usually stands. '}{chosen?.k === 'verb' ? 'An adjective takes its place: “is big”.' : 'Choose a block first to swap its word.'}</p>
    </div>
  </div>
</section>

<section class="wrap under">
  <div class="puzzles">
    <h2 id="puzzles">Six small puzzles</h2>
    <p class="muted">Each starts with a sentence that says the wrong thing.</p>
    <ol>
      {#each P.PUZZLES as p, i (i)}
        <li><button class:solved={solved.includes(i)} aria-current={puzzle === i ? 'step' : undefined} onclick={() => start(i)}><i>{i + 1}</i><span>{p.ask}</span>{#if solved.includes(i)}<em>done</em>{/if}</button></li>
      {/each}
    </ol>
  </div>
  <div class="rules">
    <h2 id="order">When the order is free</h2>
    <p><b>With <span class="r">su</span> and <span class="r">obu</span></b>, the blocks can stand in any order. The particle says who does it, so <i>Mi su apo obu eda</i> and <i>Eda apo obu mi su</i> both mean “I eat an apple”.</p>
    <p><b>Without them</b>, the order has to do that job: object first, then subject, then the verb. <i>Apo mi eda</i> is “I eat an apple”. <i>Mi apo eda</i> is “The apple eats me”.</p>
    <p class="more"><button class="btn small" onclick={() => { puzzle = -1; fresh(load('n.apo_n.mi_v.eda'), 'No particles here. Swap the two nouns and read the English.'); bench.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); }}>Try it without</button>
      <a href="{link('/ringa/02-grammar')}">The whole grammar</a>
      {#if out.text}<a href="{link('/translator')}#ri={encodeURIComponent(out.text)}">Open this sentence in the translator</a>{/if}
      <button class="chip" onclick={copy}>{copied ? 'Link copied' : 'Copy a link to it'}</button></p>
    <p class="muted keys">With a keyboard: Tab to a block, arrows to go along the row, Shift + arrows to move the block, Enter to choose it, Delete to take it out.</p>
  </div>
</section>

{#if away}
  <button class="peek" class:off={info.problem} transition:fly={{ y: 80, duration: quick(260) }} onclick={() => bench.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })} aria-label="Back to the sentence">
    <b>{en || 'Not a sentence yet'}</b><span>{told.no ? told.t : out.text}</span>
  </button>
{/if}

{#if drag}
  <div class="ghost" class:out={drag.kind === 'block' && drag.out} aria-hidden="true" style="left:{drag.x - drag.dx}px; top:{drag.y - drag.dy}px">
    {#if drag.kind === 'block'}
      {@const b = s.row.find((x) => x.id === drag.id)}
      <div class="block {look(b).cls}"><Block block={b} gloss={glossOf(b)} ghost /></div>
    {:else if drag.kind === 'piece'}<span class="piece p-{drag.piece}" class:mark={P.MARKS.includes(drag.piece)}><b>{face(drag.piece)}</b></span>
    {:else}<span class="w k-{drag.e.how ? 'how' : P.kindOf(drag.e)}"><b>{drag.e.r}</b><small>{short(drag.e)}</small></span>{/if}
  </div>
{/if}

<style>
  /* block colours: object pink, subject blue, verb green, as everywhere on the site */
  .block { position: relative; flex: none; max-width: 100%; cursor: grab; touch-action: none; }
  .r-s { --role: light-dark(#a9c0f5, #35509f); --tagc: var(--blue); }
  .r-o { --role: light-dark(#ffb6d9, #87356a); --tagc: var(--pink); }
  .r-v { --role: light-dark(#8fdcb4, #1b6a48); --tagc: var(--green); }
  .r-t { --role: light-dark(#f3dc8a, #6d5a1c); --tagc: var(--yellow-ink); }
  .r-h, .r-n { --role: var(--faint); }

  .bench { position: relative; background: var(--sheet); border-radius: 22px 8px 24px 8px; scroll-margin-top: 12px; }
  .bench::before { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; background: var(--blue); transform: translate(9px, 10px); }
  .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 20px; padding: 10px clamp(12px, 2.4vw, 24px); background: var(--ink); color: var(--paper); border-radius: 22px 8px 0 0; }
  .set { display: flex; flex-wrap: wrap; gap: 4px; margin-left: -10px; }
  .tool { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 12px; border: 0; border-radius: 10px; background: none; font: 700 15px var(--text); cursor: pointer; }
  .tool:hover:not(:disabled) { background: color-mix(in srgb, var(--paper) 18%, transparent); }
  .tool:disabled { opacity: .42; cursor: default; }
  .tool:focus-visible, .tg input:focus-visible { outline-color: var(--yellow); }
  .tool svg { fill: none; stroke: currentColor; stroke-width: 2.2; transition: transform .5s var(--ease-spring); }
  .tool circle { fill: currentColor; stroke: none; }
  .tool:hover svg { transform: rotate(90deg); }
  .tg { display: flex; align-items: center; gap: 9px; min-height: 44px; font-size: 15px; font-weight: 700; cursor: pointer; }
  .tg input { appearance: none; flex: none; width: 38px; height: 22px; margin: 0; border-radius: 999px; background: color-mix(in srgb, var(--paper) 32%, var(--ink)); position: relative; cursor: pointer; transition: background-color .2s; }
  .tg input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--paper); transition: transform .35s var(--ease-spring); }
  .tg input:checked { background: var(--green); }
  .tg input:checked::after { transform: translateX(16px); }

  .ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 12px clamp(14px, 2.4vw, 26px); background: var(--yellow-tint); }
  .ask p { flex: 1 1 260px; margin: 0; }
  .hint { display: block; font-size: 15px; color: var(--muted); }
  .gudo { font: 400 24px/1 var(--display); padding: 6px 12px; border: 3px solid var(--pink); border-radius: 10px; color: var(--pink); rotate: -5deg; }

  .row { position: relative; display: flex; flex-wrap: wrap; align-items: flex-start; align-content: center; gap: 18px 16px; min-height: 176px; padding: 26px clamp(14px, 2.4vw, 28px) 10px; }
  .row.over { background: var(--yellow-tint); }
  .row .empty { margin: auto; font-size: 19px; color: var(--muted); }
  .block:active { cursor: grabbing; }
  .held { opacity: .28; }
  .held.out { opacity: .08; }
  .gap { width: 74px; height: 96px; border-radius: 12px; border: 3px dashed var(--line); }
  .can { outline: 3px dashed var(--muted); outline-offset: 5px; border-radius: 12px; }
  .block.over { outline: 4px solid var(--pink-ink); outline-offset: 5px; border-radius: 12px; }
  .loose { --role: repeating-linear-gradient(-45deg, var(--stripe) 0 7px, color-mix(in srgb, var(--stripe) 38%, var(--sheet)) 7px 12px); }
  .loose.r-s { --stripe: light-dark(#a9c0f5, #35509f); }
  .loose.r-o { --stripe: light-dark(#ffb6d9, #87356a); }
  .end { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding: 8px 14px 7px; border: 0; border-radius: 12px; background: var(--ink); color: var(--paper); cursor: pointer; line-height: 1.2; transition: transform .25s var(--ease-spring); }
  .end.lit { transform: translateY(-9px); }
  .end .sh { font-size: clamp(30px, 3.6vw, 44px); line-height: 1.15; }
  .end b { font: 700 clamp(16px, 1.5vw, 20px)/1.2 var(--text); }
  .end small { font: 500 12px/1.35 var(--mono); }
  .end:hover b { text-decoration: line-through; }

  .grip { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-height: 60px; padding: 6px clamp(14px, 2.4vw, 28px); font-size: 15px; }
  .grip span { margin-right: 6px; }
  .grip .chip { min-height: 44px; }
  .chip:disabled { opacity: .4; cursor: default; }

  .says { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 10px clamp(18px, 3vw, 40px); padding: 18px clamp(14px, 2.4vw, 28px) 20px; background: var(--blue-tint); border-radius: 0 0 24px 8px; min-height: 128px; transition: background-color .25s; }
  .says.off { background: var(--pink-tint); }
  .en { margin: 0 0 8px; font: 400 clamp(25px, 3.4vw, 40px)/1.18 var(--display); overflow-wrap: anywhere; }
  .en.weak { opacity: .5; }
  .fresh { background: linear-gradient(var(--yellow), var(--yellow)) no-repeat 0 60% / 100% 86%; color: var(--on-yellow); padding: 0 .12em; margin: 0 -.06em; border-radius: .2em; }
  @media (prefers-reduced-motion: no-preference) { .fresh { animation: swipe .45s var(--ease-out) both; } }
  @keyframes swipe { from { background-size: 0 86%; color: inherit; } }
  .ri { display: flex; align-items: center; gap: 10px; margin: 0; min-height: 38px; font-size: 18px; overflow-wrap: anywhere; }
  .told { font-size: 16px; line-height: 1.5; }
  .told p { margin: 0 0 6px; }
  .told.no > p:first-child { color: var(--pink); font-weight: 700; }
  .bad { padding-top: 6px; border-top: 2px dashed var(--line); }

  .tray { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: clamp(26px, 4vw, 56px); margin-top: clamp(36px, 4vw, 52px); }
  .box h2 { font-size: 30px; margin-bottom: 10px; }
  .group { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
  .group h3 { flex-basis: 100%; margin: 0; font: 700 15px var(--text); color: var(--muted); }
  .piece, .w { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; min-height: 48px; padding: 5px 13px; border: 0; cursor: grab; line-height: 1.2; white-space: nowrap; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: pan-y; transition: transform .2s var(--ease-spring); }
  .piece { position: relative; background: var(--yellow); color: var(--on-yellow); border-radius: 9px; }
  .piece b, .w b { font: 700 17px/1.2 var(--text); }
  .piece small, .w small { font: 500 12px/1.3 var(--mono); opacity: .85; }
  .piece::after { content: ""; position: absolute; right: -6px; bottom: 11px; width: 13px; height: 13px; border-radius: 50%; background: inherit; }
  .piece.mark { background: var(--pink-ink); color: #1d1a3a; }
  .piece.mark::after { right: auto; left: -6px; }
  .p-nyu, .p-po, .p-kue { background: var(--ink); color: var(--paper); }
  .p-po::after, .p-kue::after { display: none; }
  .group { gap: 9px 13px; }
  .piece:hover, .w:hover { transform: translateY(-3px) rotate(-1.5deg); }
  .piece:active, .w:active { transform: scale(.94); }
  .piece[aria-pressed="true"] { box-shadow: 0 0 0 3px var(--paper), 0 0 0 6px var(--ink); z-index: 1; }

  .tabs { display: flex; flex-wrap: wrap; gap: 2px 18px; margin-bottom: 10px; }
  .kind { min-height: 44px; padding: 6px 0 4px; border: 0; border-bottom: 3px solid transparent; background: none; color: var(--muted); font: 700 16px var(--text); cursor: pointer; }
  .kind:hover { color: var(--ink); }
  .kind[aria-pressed="true"] { color: var(--ink); border-bottom-color: var(--pink-ink); }
  .search { display: block; width: 100%; height: 48px; margin-bottom: 14px; padding: 0 14px; border: 0; border-radius: 12px; background: var(--sheet); box-shadow: inset 0 0 0 2.5px var(--ink); font: 500 16px var(--text); }
  .search:focus { outline: none; box-shadow: inset 0 0 0 3px var(--blue), 4px 4px 0 var(--pink-ink); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; align-content: flex-start; }
  .w { background: var(--faint); color: var(--ink); border-radius: 9px; }
  .k-verb { background: light-dark(#bfe9d3, #1b5a40); }
  .k-adj { background: light-dark(#e2d8f3, #413a72); }
  .tip2 { margin: 14px 0 0; font-size: 15px; }

  /* the sentence follows along while you look through the words */
  .peek { position: fixed; z-index: 40; left: 50%; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); translate: -50% 0; display: grid; gap: 2px; width: min(560px, calc(100vw - 24px)); padding: 10px 18px 11px; border: 0; border-radius: 16px 5px 16px 5px; background: var(--ink); color: var(--paper); text-align: left; cursor: pointer; }
  .peek b { font: 400 21px/1.2 var(--display); }
  .peek span { font-size: 15px; line-height: 1.35; }
  .peek.off b { opacity: .6; }

  .ghost { position: fixed; z-index: 90; pointer-events: none; transform: rotate(-3deg) scale(1.05); filter: drop-shadow(5px 7px 0 color-mix(in srgb, var(--ink) 28%, transparent)); }
  .ghost.out { opacity: .55; }
  .dragging, .dragging :global(*) { cursor: grabbing !important; }

  .under { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: clamp(30px, 5vw, 72px); margin-top: clamp(52px, 7vw, 92px); }
  .under h2 { font-size: clamp(26px, 3vw, 36px); }
  .puzzles ol { list-style: none; margin: 0; padding: 0; }
  .puzzles li button { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 54px; padding: 8px 4px; border: 0; border-bottom: 2px dashed var(--line); background: none; text-align: left; cursor: pointer; font: 700 17px/1.35 var(--text); transition: padding .25s var(--ease-out); }
  .puzzles li button:hover, .puzzles [aria-current] { padding-left: 12px; }
  .puzzles i { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--faint); font: 400 18px/1 var(--display); }
  .puzzles button:hover i, .puzzles [aria-current] i { background: var(--yellow); color: var(--on-yellow); }
  .puzzles span { flex: 1; }
  .puzzles .solved i { background: var(--pink-ink); color: #1d1a3a; }
  .puzzles em { font: 400 17px/1 var(--display); color: var(--pink); rotate: -5deg; }
  .more { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; }
  .more .btn, .more .chip { min-height: 44px; }
  .keys { font-size: 15px; }

  @media (max-width: 860px) {
    :global(main:has(.bench) .pagehead) { padding: 16px 0 18px; }
    :global(main:has(.bench) .pagehead .lede) { margin-top: 10px; }
    .tray, .under { grid-template-columns: minmax(0, 1fr); }
    .says { grid-template-columns: minmax(0, 1fr); min-height: 190px; align-content: start; }
    .row { min-height: 150px; gap: 14px 14px; padding-top: 22px; }
    .box h2 { font-size: 26px; }
  }
  @media (max-width: 480px) {
    .tool { padding: 0 9px; }
    .set { gap: 0; }
  }
</style>
