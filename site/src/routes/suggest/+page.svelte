<script>
  import { onMount } from 'svelte';
  import PageHead from '#lib/components/PageHead.svelte';
  import S from '#lib/shibo.js';
  import RingaCheck from '#lib/ringa-check.js';
  import { link } from '#lib/site.js';

  let { data } = $props();
  const dictHref = link('/dictionary');

  /* The form is plain DOM, driven by update() below: every input re-runs the checks
     (the same rules as tools/check_ringa.py --candidate, via #lib/ringa-check.js) and
     rebuilds the prefilled GitHub issue link. Field ids match
     .github/ISSUE_TEMPLATE/suggest-word.yml. */
  onMount(() => {
    const REPO = 'https://github.com/pastelrbx/tester';
    const TEMPLATE = 'suggest-word.yml';            // .github/ISSUE_TEMPLATE/suggest-word.yml
    const L = data.lexicon, LANGS = data.rules.languages || {};
    const SECTIONS = data.rules.sections || [];
    const C = RingaCheck(data.rules.phonology, L);
    const MAX = data.rules.phonology.rules.maxMorae;
    const byId = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
    const strip = h => String(h).replace(/<[^>]+>/g, '');

    /* ----- part of speech: the common ones as chips, the rest in "more" ----- */
    const POS = [['n', 'noun'], ['v', 'verb'], ['adj', 'adjective'], ['adv', 'adverb'], ['interj', 'interjection'],
      ['num', 'number'], ['pron', 'pronoun'], ['prep', 'preposition'], ['conj', 'connector'], ['part', 'particle'],
      ['det', 'determiner'], ['int', 'question word']];
    byId('pos').innerHTML = POS.map(([k, name], i) =>
      `<label class="chip${i > 4 ? ' more' : ''}"><input type="radio" name="pos" value="${k}"><span>${name}</span></label>`).join('')
      + `<button type="button" class="chip morebtn" id="morePos">more…</button>`;
    byId('morePos').onclick = () => { byId('pos').classList.add('all'); byId('morePos').remove(); };

    /* ----- category: the dictionary sections, grouped by part ----- */
    const labelOf = Object.fromEntries(SECTIONS.map(s => [s.title, s.label]));
    for (const part of [...new Set(SECTIONS.map(s => s.part))]) {
      const g = document.createElement('optgroup');
      g.label = SECTIONS.find(x => x.part === part).partTitle || `Part ${part}`;
      for (const s of SECTIONS.filter(x => x.part === part)) g.append(new Option(`${s.title} (§${s.number})`, s.label));
      byId('cat').append(g);
    }
    let catTouched = false, catGuess = '';
    // "input" fires before the form's own listener runs update(), so the choice is never overwritten
    for (const ev of ['input', 'change']) byId('cat').addEventListener(ev, () => { catTouched = !!byId('cat').value; });
    // the section most of the related words live in
    function guessCategory(m) {
      const n = {};
      for (const x of m.same.concat(m.close)) if (labelOf[x.entry.section]) n[x.entry.section] = (n[x.entry.section] || 0) + 1;
      const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
      return best ? labelOf[best[0]] : '';
    }

    /* ----- etymology rows ----- */
    const langOpts = Object.entries(LANGS).sort((a, b) => a[1].name.localeCompare(b[1].name))
      .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${k})</option>`).join('');
    function addRow(code = '', word = '') {
      const row = document.createElement('div');
      row.className = 'erow';
      row.innerHTML = `<select aria-label="Language"><option value="">Language…</option>${langOpts}<option value="other">Another language…</option></select>
        <input class="other" type="text" placeholder="Which language?" aria-label="Language name" hidden>
        <input class="src" type="text" placeholder="source word" aria-label="Source word" spellcheck="false">
        <button type="button" class="x" aria-label="Remove this language">×</button>`;
      const sel = row.querySelector('select');
      sel.value = code;
      row.querySelector('.src').value = word;
      sel.onchange = () => { row.querySelector('.other').hidden = sel.value !== 'other'; update(); };
      row.querySelector('.x').onclick = () => { if (byId('ety').children.length > 1) row.remove(); else { sel.value = ''; row.querySelector('.src').value = ''; } update(); };
      byId('ety').append(row);
      return row;
    }
    addRow('en'); addRow();
    byId('addEty').onclick = () => addRow().querySelector('select').focus();

    function etymology() {
      const rows = [...byId('ety').children].map(r => ({
        code: r.querySelector('select').value,
        other: r.querySelector('.other').value.trim(),
        word: r.querySelector('.src').value.trim(),
      })).filter(r => r.word && r.code && (r.code !== 'other' || r.other));
      return { rows, comment: byId('etyComment').value.trim() };
    }

    /* ----- what goes into the issue ----- */
    const one = s => s.replace(/\s+/g, ' ').trim();
    function entryJson(word, pos, meaning, ety) {
      // the house style of data/lexicon/*.json: one entry per line, ", " and ": " separators
      const obj = {};
      const others = [];
      for (const r of ety.rows) {
        if (r.code === 'other') others.push(`${r.other} *${r.word}*`);
        else if (!(r.code in obj)) obj[r.code] = r.word;
      }
      const comment = [ety.comment, others.length ? `Also ${others.join(', ')} (needs a code in data/languages.json)` : ''].filter(Boolean).join(' ');
      if (comment) obj.comment = comment;
      const j = v => JSON.stringify(v);
      const etyStr = '{' + Object.entries(obj).map(([k, v]) => `${j(k)}: ${j(v)}`).join(', ') + '}';
      return `{"word": ${j(word)}, "pos": ${j(pos)}, "meaning": ${j(meaning)}, "etymology": ${etyStr}}`;
    }
    function etymologyText(ety) {
      return ety.rows.map(r => r.code === 'other' ? `other (${r.other}): ${r.word}` : `${r.code}: ${r.word}`)
        .concat(ety.comment ? [`comment: ${ety.comment}`] : []).join('\n');
    }

    /* ----- drawing ----- */
    const wordLink = e => `<a href="${dictHref}#${encodeURIComponent(e.word.replace(/^-+|-+$/g, ''))}" target="_blank" rel="noopener"><b>${esc(e.word)}</b></a> <span class="gl">${esc(strip(e.meaning))}</span>`;
    const list = (entries, n = 6) => {
      const seen = new Set(), u = entries.filter(e => !seen.has(e) && seen.add(e));
      return `<ul class="hits">${u.slice(0, n).map(e => `<li>${wordLink(e)}</li>`).join('')}${u.length > n ? `<li class="more">and ${u.length - n} more</li>` : ''}</ul>`;
    };
    // a check that was not there on the last update slides in; the others stay still
    let seen = new Set(), nowSeen = new Set();
    const item = (kind, title, body = '') => { const k = kind + title; nowSeen.add(k); return `<li class="ck ${kind}${seen.has(k) ? '' : ' new'}"><i aria-hidden="true"></i><div><b>${title}</b>${body}</div></li>`; };
    let lastCells = 0;

    function moraeBoxes(form) {
      const cells = [];
      for (const s of form.syllables) {
        if (s.length > 1 && s.endsWith('n') && !s.endsWith('ny')) { cells.push(s.slice(0, -1)); cells.push('n'); }
        else cells.push(s);
      }
      const n = Math.max(MAX, cells.length);
      let out = '';
      for (let i = 0; i < n; i++) {
        const c = cells[i];
        out += `<span class="box${c ? ' on' : ''}${i >= MAX ? ' over' : ''}${c && i >= lastCells ? ' pop' : ''}">${c ? esc(c) : ''}</span>`;
      }
      lastCells = cells.length;
      return out + `<small>${form.morae ? `${form.morae} of ${MAX} morae` : `up to ${MAX} morae`}</small>`;
    }

    /* A pronounceable spelling close to a word that breaks the sound rules, the way Ringa
       borrows words: ph -> f, th -> t, double consonants single, l -> r, q -> k, x -> ks, c -> k, and a vowel after any stray consonant
       (o after t and d, u elsewhere), so "strand" -> "sutorando". */
    function repair(w) {
      w = w.replace(/ph/g, 'f').replace(/th/g, 't').replace(/sch/g, 'sk').replace(/ck/g, 'k').replace(/([^aeioun])\1/g, '$1').replace(/l/g, 'r').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/c(?!h)/g, 'k').replace(/[^a-z]/g, '');
      for (let n = 0; n < 12; n++) {
        const why = C.shapeError(w);
        if (!why) return w;
        const m = why.match(/consonant '([a-z]+)'/);
        if (!m) return null;
        // find the first consonant that is not followed by a vowel and give it one
        let i = 0, fixed = false;
        while (i < w.length && !fixed) {
          const rest = w.slice(i);
          if (/^[aeiou]/.test(rest)) { i++; continue; }
          const c = ['ny', 'sh', 'ts', 'dz', 'ch'].find(c => rest.startsWith(c)) || rest[0];
          const j = i + c.length;
          if (j < w.length && /[aeiou]/.test(w[j])) { i = j + 1; continue; }
          if (c === 'n' && i > 0) { i = j; continue; }
          w = w.slice(0, j) + (c === 't' || c === 'd' ? 'o' : 'u') + w.slice(j);
          fixed = true;
        }
        if (!fixed) return null;
      }
      return null;
    }

    let issueUrl = '', lastChecks = null;
    function update() {
      const word = byId('word').value.trim().toLowerCase();
      const meaning = one(byId('meaning').value);
      const posEl = document.querySelector('input[name=pos]:checked');
      const pos = posEl ? posEl.value : '';
      const ety = etymology();
      const out = [], todo = [], checks = [];
      let level = 'ok';
      const worse = l => { const r = { ok: 0, warn: 1, fail: 2 }; if (r[l] > r[level]) level = l; };

      // the word itself
      const f = word ? C.form(word) : null;
      byId('ccWord').textContent = word || '…';
      byId('ccWord').classList.toggle('empty', !word);
      const ok = f && !f.fails.some(x => x.kind === 'shape');
      byId('ccSh').textContent = ok ? S.convert(word) : '';
      byId('morae').innerHTML = f && ok ? moraeBoxes(f) : moraeBoxes({ syllables: [], morae: 0 });

      let clash = false;
      if (!word) {
        out.push(item('idle', 'Type a word to check it'));
        todo.push('a Ringa word');
      } else {
        const shape = f.fails.find(x => x.kind === 'shape'), len = f.fails.find(x => x.kind === 'length');
        if (shape) { const fix = repair(word); out.push(item('fail', 'Not pronounceable in Ringa', `<p>It ${esc(shape.text)}.</p>${fix && fix !== word ? `<p>Ringa would say it as <button type="button" class="tryfix" data-fix="${esc(fix)}">${esc(fix)}</button></p>` : ''}`)); todo.push('a word that fits the sound rules'); worse('fail'); }
        else if (len) { out.push(item('fail', 'Too long', `<p>${esc(len.text)}. Ringa roots are short: try dropping a syllable.</p>`)); todo.push('a shorter word'); worse('fail'); }
        else out.push(item('ok', 'Sounds like Ringa', `<p>${f.syllables.map(esc).join(' · ')}, ${f.morae} ${f.morae === 1 ? 'mora' : 'morae'}.</p>`));
        checks.push(shape ? `- ✗ sound rules: ${shape.text}` : len ? `- ✗ length: ${len.text}` : `- ✓ sound rules: ${f.syllables.join('·')} (${f.morae} morae)`);

        const c = f.fails.find(x => x.kind === 'clash');
        if (c) {
          clash = true;
          out.push(item(byId('ack').checked ? 'warn' : 'fail', `<i>${esc(word)}</i> is already a word`, list(c.entries)));
          checks.push(`- ✗ already in the dictionary: ${c.entries.map(e => `${e.word} (${strip(e.meaning)})`).join('; ')}${byId('ack').checked ? ' (suggested as an extra sense / homonym)' : ''}`);
          if (!byId('ack').checked) todo.push('a free word, or tick the box for an extra sense');
          worse(byId('ack').checked ? 'warn' : 'fail');
        }
        for (const p of f.fails.filter(x => x.kind === 'prefix')) {
          out.push(item('fail', 'Reads as a grammar form', `<p>${esc(p.text)}.</p>${p.entries ? list(p.entries, 3) : ''}`));
          checks.push(`- ✗ ${p.text}`); todo.push('a word that does not read as a grammar form'); worse('fail');
        }
        for (const w of f.warns) {
          if (w.kind === 'near') {
            out.push(item('warn', 'Close to other words', `<p>One letter away from:</p>${list(w.entries)}`));
            checks.push(`- ! one letter from: ${w.entries.map(e => e.word).join(', ')}`);
          } else {
            out.push(item('warn', 'Worth a look', `<p>It ${esc(w.text)}.</p>`));
            checks.push(`- ! ${w.text}`);
          }
          worse('warn');
        }
        if (!clash && !f.fails.some(x => x.kind === 'prefix')) {
          if (!f.warns.some(w => w.kind === 'near')) out.push(item('ok', 'No look-alikes', '<p>Not taken, and no word is one letter away.</p>'));
          checks.push('- ✓ not in the dictionary yet');
        }
      }

      // the meaning
      if (meaning) {
        const m = C.meaning(meaning);
        if (!catTouched) {
          catGuess = guessCategory(m);
          if (catGuess) byId('cat').value = catGuess;
        }
        if (clash) m.same = m.same.filter(x => x.entry.word.replace(/^-+|-+$/g, '') !== word);
        if (m.same.length) {
          out.push(item('warn', 'Ringa may already say this', `<p>Same English sense: ${[...new Set(m.same.map(s => `<i>${esc(s.sense)}</i>`))].join(', ')}. If yours means something different, say how in the notes.</p>${list(m.same.map(s => s.entry))}`));
          checks.push(`- ! meaning already covered: ${m.same.map(s => `${s.entry.word} (${strip(s.entry.meaning)})`).join('; ')}`);
          worse('warn');
        } else {
          out.push(item('ok', 'New meaning', m.close.length ? `<p>Nothing means exactly that. Related words:</p>${list(m.close.map(c => c.entry), 4)}` : '<p>Nothing in the dictionary means that yet.</p>'));
          checks.push('- ✓ no word with this meaning yet' + (m.close.length ? ` (related: ${m.close.slice(0, 6).map(c => c.entry.word).join(', ')})` : ''));
        }
      } else todo.push('a meaning');
      if (!pos) todo.push('a part of speech');
      const cat = byId('cat').value;
      byId('catHelp').textContent = !cat ? 'The part of the dictionary the word goes in. It is picked for you from related words once you type a meaning.'
        : !catTouched && cat === catGuess ? 'Picked from related words. Change it if the word fits better somewhere else.'
        : 'The word will be added to this section.';
      if (cat) checks.push(`- category: ${cat}`);
      else todo.push('a category');
      if (!ety.rows.length) { todo.push('at least one source word'); out.push(item('idle', 'Add where it comes from', '<p>Every Ringa word lists its source words.</p>')); }

      // only redraw when something changed, so a click on a button in the list is not lost
      const html = out.join('');
      seen = nowSeen; nowSeen = new Set();
      if (html.replace(/ new/g, '') !== lastChecks) { byId('checks').innerHTML = html; lastChecks = html.replace(/ new/g, ''); }
      byId('ackWrap').hidden = !clash;

      // stamp
      const st = byId('stamp');
      st.hidden = !word;
      const label = level === 'fail' ? 'Fix' : level === 'warn' ? 'Check' : 'OK';
      if (st.textContent !== label || st.dataset.level !== level) {
        // the verdict is stamped again, with a thump, each time it changes
        st.className = 'stamp-s ' + level;
        st.dataset.level = level;
        st.textContent = label;
        void st.offsetWidth;
        st.classList.add('thump');
      }

      // the button
      const ready = !todo.length && level !== 'fail';
      const go = byId('go');
      go.setAttribute('aria-disabled', !ready);
      byId('todo').innerHTML = ready ? (level === 'warn' ? 'Ready. The notes above go into the issue so the reviewer sees them.' : 'Ready to send.')
        : `Still needed: ${todo.map(esc).join(', ')}.`;
      if (ready) {
        const posName = (POS.find(p => p[0] === pos) || [pos, pos])[1];
        const params = new URLSearchParams({
          template: TEMPLATE,
          title: `Word: ${word} (${meaning})`,
          word, meaning, pos: `${pos} (${posName})`, category: cat,
          etymology: etymologyText(ety),
          notes: byId('notes').value.trim(),
          checks: checks.join('\n'),
          entry: entryJson(word, pos, meaning, ety),
        });
        issueUrl = `${REPO}/issues/new?${params.toString().replace(/\+/g, "%20")}`;
        go.href = issueUrl;
      } else { issueUrl = ''; go.removeAttribute('href'); }
    }

    byId('checks').addEventListener('click', e => {
      const b = e.target.closest('[data-fix]');
      if (b) { byId('word').value = b.dataset.fix; update(); byId('word').focus(); }
    });
    byId('go').addEventListener('click', e => { if (!issueUrl) e.preventDefault(); });
    byId('form').addEventListener('input', update);
    byId('form').addEventListener('change', update);
    byId('form').addEventListener('submit', e => e.preventDefault());
    byId('ack').addEventListener('change', update);
    // keep the word in Ringa letters as you type: lowercase, no spaces
    byId('word').addEventListener('input', e => {
      const v = e.target.value.toLowerCase().replace(/\s+/g, '');
      if (v !== e.target.value) e.target.value = v;
    });
    // dictionary.html "suggest one" link passes the search as #meaning=...
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('meaning')) byId('meaning').value = h.get('meaning');
    if (h.get('word')) byId('word').value = h.get('word').toLowerCase();
    update();

  });
</script>

<svelte:head>
  <title>Suggest a word · Ringa</title>
  <meta name="description" content="Propose a new Ringa word. The page checks the sounds and the dictionary for you, then opens a filled-in GitHub issue." />
</svelte:head>

<PageHead title="Suggest a word" shibo="nova voruto">
  Missing a word? Write it down here. The page checks that it sounds like Ringa and isn't already taken, then opens a GitHub issue with everything filled in for you to send.
</PageHead>

<div class="wrap suggest">
  <form id="form" class="sform" novalidate autocomplete="off">

    <fieldset class="step">
      <legend><b>1</b>The word</legend>
      <label class="field">
        <span>Ringa spelling</span>
        <input id="word" class="big" type="text" placeholder="e.g. tomato" spellcheck="false" autocapitalize="none" maxlength="24" aria-describedby="wordHelp">
      </label>
      <p class="help" id="wordHelp">Ringa letters only: <code>a e i o u</code>, <code>p b t d k g f v s z sh j h m n ny w r y ts dz ch</code>. Every consonant needs a vowel after it, except an <code>n</code> at the end of a syllable. No <code>l</code>: it becomes <code>r</code>.</p>
    </fieldset>

    <fieldset class="step">
      <legend><b>2</b>What it means</legend>
      <label class="field">
        <span>English meaning</span>
        <input id="meaning" type="text" placeholder="e.g. tomato" spellcheck="true">
      </label>
      <p class="help">Separate several senses with commas: <i>bright, clever</i>.</p>
      <div class="field">
        <span id="posLabel">Part of speech</span>
        <div class="pos" id="pos" role="radiogroup" aria-labelledby="posLabel"></div>
      </div>
      <label class="field">
        <span>Category</span>
        <select id="cat"><option value="">Choose a dictionary section…</option></select>
      </label>
      <p class="help" id="catHelp">The part of the dictionary the word goes in. It is picked for you from related words once you type a meaning.</p>
    </fieldset>

    <fieldset class="step">
      <legend><b>3</b>Where it comes from</legend>
      <p class="help">Ringa words come from real ones. Give at least one source word and its language. The more languages share the root, the better.</p>
      <div id="ety" class="ety"></div>
      <button type="button" class="addrow" id="addEty">+ Add another language</button>
      <label class="field">
        <span>Comment <small>(optional)</small></span>
        <textarea id="etyComment" rows="2" placeholder="Sound changes, related words… e.g. l → r, final -e added"></textarea>
      </label>
    </fieldset>

    <fieldset class="step">
      <legend><b>4</b>Anything else</legend>
      <label class="field">
        <span>Notes <small>(optional)</small></span>
        <textarea id="notes" rows="3" placeholder="An example sentence, or why Ringa needs this word."></textarea>
      </label>
    </fieldset>
  </form>

  <aside class="checkcard" aria-live="polite">
    <p class="tag">Your word</p>
    <div class="cc-head">
      <div>
        <div class="cc-word" id="ccWord">…</div>
        <div class="cc-sh sh" id="ccSh" aria-hidden="true"></div>
      </div>
      <div class="stamp-s" id="stamp" hidden></div>
    </div>
    <div class="morae" id="morae" role="group" aria-label="Morae"></div>
    <ul class="checks" id="checks"></ul>
    <div class="send">
      <label class="ack" id="ackWrap" hidden><input type="checkbox" id="ack" /> I mean it as a second meaning of that word (a homonym or an extra sense).</label>
      <p class="todo" id="todo"></p>
      <a class="btn seal" id="go" href="#" target="_blank" rel="noopener" aria-disabled="true">Open the GitHub issue <span aria-hidden="true">↗</span></a>
      <p class="fine">You'll see the filled-in form on GitHub and can still change it before you submit. You need a GitHub account.</p>
    </div>
  </aside>
</div>

<style>
  .suggest { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 56px); align-items: start; padding-bottom: 20px; }
  .suggest :global(.sform) { display: grid; gap: 0; }
  .suggest :global(.step) { border: 0; border-top: 3px solid var(--ink); margin: 0; padding: 18px 0 28px; min-width: 0; display: grid; gap: 12px; }
  .suggest :global(.step legend) { float: left; width: 100%; display: flex; align-items: center; gap: 12px; font: 400 clamp(22px, 2.4vw, 28px)/1.2 var(--display); padding: 0; margin-bottom: 4px; }
  .suggest :global(.step legend b) { display: grid; place-items: center; width: 1.5em; height: 1.5em; flex: none; border-radius: 50%; background: var(--pink-ink); color: #1d1a3a; font: 400 .8em/1 var(--display); transform: rotate(-8deg); }
  .suggest :global(.step:nth-child(even) legend b) { background: var(--yellow); transform: rotate(6deg); }
  .suggest :global(.step legend + *) { clear: both; }
  .suggest :global(.field) { display: grid; gap: 6px; }
  .suggest :global(.field > span) { font: 700 15px/1.3 var(--text); }
  .suggest :global(.field small) { font-weight: 500; color: var(--muted); }
  .suggest :global(input[type="text"]), .suggest :global(select), .suggest :global(textarea) { font: 500 17px/1.4 var(--text); padding: 11px 14px; border: 0; border-radius: 10px; box-shadow: inset 0 0 0 2px var(--ink); background: var(--sheet); color: var(--ink); width: 100%; transition: box-shadow .2s; }
  .suggest :global(textarea) { resize: vertical; min-height: 52px; }
  .suggest :global(input:focus), .suggest :global(select:focus), .suggest :global(textarea:focus) { outline: none; box-shadow: inset 0 0 0 3px var(--blue), 5px 5px 0 var(--pink-ink); }
  .suggest :global(input.big) { font: 700 clamp(26px, 3vw, 32px)/1.2 var(--text); padding: 12px 16px; letter-spacing: .02em; }
  .suggest :global(::placeholder) { color: var(--muted); opacity: .7; font-weight: 500; }
  .suggest :global(.help) { margin: 0; color: var(--muted); font-size: 14.5px; line-height: 1.55; }
  .suggest :global(.help code) { font-size: 13px; }
  .suggest :global(.pos) { display: flex; flex-wrap: wrap; gap: 6px; }
  .suggest :global(.pos .chip) { position: relative; }
  .suggest :global(.pos .chip input) { position: absolute; opacity: 0; pointer-events: none; }
  .suggest :global(.pos .chip:has(input:checked)) { background: var(--yellow); border-color: var(--ink); color: var(--on-yellow); animation: pick .35s var(--ease-spring); }
  @keyframes -global-pick { 50% { transform: scale(1.12) rotate(-3deg); } }
  .suggest :global(.pos .chip:has(input:focus-visible)) { outline: 3px solid var(--blue); outline-offset: 2px; }
  .suggest :global(.pos .more) { display: none; }
  .suggest :global(.pos.all .more) { display: inline-flex; }
  .suggest :global(.pos .morebtn) { color: var(--muted); border-style: dashed; }
  .suggest :global(.ety) { display: grid; gap: 8px; }
  .suggest :global(.erow) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 40px; gap: 8px; align-items: center; animation: row-in .35s var(--ease-out); }
  @keyframes -global-row-in { from { opacity: 0; transform: translateY(-8px); } }
  .suggest :global(.erow .other) { grid-column: 1; grid-row: 2; }
  .suggest :global(.erow .x) { width: 40px; height: 40px; border: 2px solid var(--line); border-radius: 50%; background: transparent; color: var(--muted); font: 700 20px/1 var(--text); cursor: pointer; transition: transform .25s var(--ease-spring), color .15s, border-color .15s; }
  .suggest :global(.erow .x:hover) { border-color: var(--pink); color: var(--pink); transform: rotate(90deg); }
  .suggest :global(select) { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23888' stroke-width='2'%3E%3Cpath d='m1 1 5 5 5-5'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; padding-right: 36px; }
  .suggest :global(.addrow) { justify-self: start; border: 2px dashed var(--line); background: none; border-radius: 999px; padding: 6px 14px; font: 700 14px var(--text); color: var(--blue); cursor: pointer; }
  .suggest :global(.addrow:hover) { border-color: var(--blue); }

  .suggest :global(.checkcard) { position: sticky; top: 20px; margin-top: 8px; border-radius: 22px 6px 22px 6px; padding: 30px clamp(18px, 2.4vw, 26px) 22px; }
  /* the card is sticky (its own stacking context), so both the paper and the blue plate behind it are pseudo-elements */
  .suggest :global(.checkcard::before), .suggest :global(.checkcard::after) { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; }
  .suggest :global(.checkcard::before) { background: var(--blue); transform: translate(9px, 9px) rotate(.6deg); opacity: .85; }
  .suggest :global(.checkcard::after) { background: var(--sheet); }
  .suggest :global(.checkcard .tag) { position: absolute; top: -14px; left: 18px; margin: 0; background: var(--yellow); color: var(--on-yellow); font: 700 13px/1 var(--text); padding: 7px 11px; border-radius: 4px; transform: rotate(-3deg); }
  .suggest :global(.cc-head) { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .suggest :global(.cc-word) { font: 400 clamp(32px, 3.6vw, 44px)/1.1 var(--display); overflow-wrap: anywhere; }
  .suggest :global(.cc-word.empty) { color: var(--line); }
  .suggest :global(.cc-sh) { font-size: clamp(40px, 4.6vw, 56px); line-height: 1.3; margin-top: 6px; color: var(--blue); min-height: 1.3em; overflow-wrap: anywhere; }
  .suggest :global(.stamp-s) { flex: none; width: 78px; height: 78px; border-radius: 50%; border: 4px double currentColor; display: grid; place-items: center; font: 400 19px/1 var(--display); transform: rotate(-12deg); margin-top: -6px; }
  .suggest :global(.stamp-s.thump) { animation: thump .5s var(--ease-spring); }
  @keyframes -global-thump { 0% { transform: scale(1.8) rotate(-30deg); opacity: 0; } 60% { transform: scale(.92) rotate(-10deg); opacity: 1; } 100% { transform: rotate(-12deg); } }
  .suggest :global(.stamp-s.ok) { color: var(--green); }
  .suggest :global(.stamp-s.warn) { color: var(--yellow-ink, #a87800); }
  .suggest :global(.stamp-s.fail) { color: var(--pink); }
  .suggest :global(.morae) { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin: 12px 0 4px; }
  .suggest :global(.morae .box) { width: 44px; height: 44px; border-radius: 10px; box-shadow: inset 0 0 0 2px var(--line); display: grid; place-items: center; font: 700 17px var(--text); }
  .suggest :global(.morae .box.on) { box-shadow: none; background: var(--yellow); color: var(--on-yellow); }
  .suggest :global(.morae .box.pop) { animation: thump-box .4s var(--ease-spring); }
  @keyframes -global-thump-box { from { transform: scale(.4) rotate(-20deg); } }
  .suggest :global(.morae .box.over) { background: var(--pink-ink); color: #1d1a3a; }
  .suggest :global(.morae small) { color: var(--muted); font-size: 13.5px; margin-left: 6px; }
  .suggest :global(.checks) { list-style: none; margin: 8px 0 0; padding: 0; }
  .suggest :global(.ck) { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 10px; padding: 11px 0; border-top: 2px dashed var(--line); }
  .suggest :global(.ck.new) { animation: row-in .4s var(--ease-out); }
  .suggest :global(.ck > i) { width: 20px; height: 20px; border-radius: 50%; border: 2px solid currentColor; margin-top: 3px; position: relative; }
  .suggest :global(.ck.ok > i) { color: var(--green); background: var(--green); }
  .suggest :global(.ck.ok > i::after) { content: ""; position: absolute; left: 5px; top: 1px; width: 5px; height: 9px; border: solid var(--sheet); border-width: 0 2.5px 2.5px 0; transform: rotate(45deg); }
  .suggest :global(.ck.warn > i) { color: var(--yellow-ink, #a87800); background: var(--yellow); }
  .suggest :global(.ck.warn > i::after) { content: "!"; position: absolute; inset: 0; display: grid; place-items: center; font: 700 12px/1 var(--text); color: var(--on-yellow); }
  .suggest :global(.ck.fail > i) { color: var(--pink); background: var(--pink); }
  .suggest :global(.ck.fail > i::after) { content: "×"; position: absolute; inset: 0; display: grid; place-items: center; font: 700 15px/1 var(--text); color: var(--sheet); }
  .suggest :global(.ck.idle > i) { color: var(--line); border-style: dashed; }
  .suggest :global(.ck.idle b) { color: var(--muted); }
  .suggest :global(.ck b) { font-size: 16px; }
  .suggest :global(.ck p) { margin: 2px 0 0; font-size: 14.5px; color: var(--muted); }
  .suggest :global(.ck.fail b) { color: var(--pink); }
  .suggest :global(.hits) { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 3px; font-size: 14.5px; }
  .suggest :global(.hits li) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .suggest :global(.hits .gl), .suggest :global(.hits .more) { color: var(--muted); }
  .suggest :global(.send) { border-top: 3px solid var(--ink); margin-top: 10px; padding-top: 16px; display: grid; gap: 12px; }
  .suggest :global(.ack) { display: flex; gap: 10px; align-items: flex-start; font-size: 15px; background: var(--yellow-tint); padding: 10px 12px; border-radius: 8px; }
  .suggest :global(.ack input) { width: 18px; height: 18px; margin-top: 3px; accent-color: var(--blue); flex: none; }
  .suggest :global(.todo) { margin: 0; font-size: 15px; }
  .suggest :global(.fine) { margin: 0; font-size: 13px; color: var(--muted); }
  .suggest :global(.tryfix) { font: 700 15px var(--text); color: var(--on-yellow); background: var(--yellow); border: 0; border-radius: 6px; padding: 2px 10px; cursor: pointer; margin-left: 2px; transition: transform .2s var(--ease-spring); }
  .suggest :global(.tryfix:hover) { transform: rotate(-3deg) scale(1.06); }

  @media (max-width: 900px) {
    .suggest { grid-template-columns: minmax(0, 1fr); }
    .suggest :global(.checkcard) { position: relative; top: 0; margin: 24px 10px 0 0; }
  }
  @media (max-width: 520px) {
    .suggest :global(.erow) { grid-template-columns: minmax(0, 1fr) 40px; }
    .suggest :global(.erow select), .suggest :global(.erow .src) { grid-column: 1; }
    .suggest :global(.erow .x) { grid-column: 2; grid-row: 1; }
    .suggest :global(.erow .other) { grid-row: auto; }
  }
</style>
