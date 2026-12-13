<script>
  import { onMount } from 'svelte';
  import PageHead from '#lib/components/PageHead.svelte';
  import Sh from '#lib/components/Sh.svelte';
  import Gloss from '#lib/components/Gloss.svelte';
  import { convert } from '#lib/shibo.js';
  import { link } from '#lib/site.js';

  let lessonsEl;
  let lessons = $state([]);        // [{id, title}]
  let current = $state(0);
  let done = $state([]);

  function save() { try { localStorage.setItem('ringa-done', JSON.stringify(done)); } catch {} }

  /* "Show" in a self-check: the answer is highlighted in, with its Shibo spelling.
     When every answer of a lesson has been shown, the lesson counts as done. */
  function reveal(e) {
    const b = e.target.closest('.q .show');
    if (!b) return;
    const q = b.parentElement;
    q.classList.add('shown');
    const a = q.querySelector('.a');
    if (!a.dataset.sh) {
      a.dataset.sh = '1';
      const s = document.createElement('span');
      s.className = 'sh ash';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = convert(a.textContent);
      a.append(s);
    }
    a.setAttribute('tabindex', '-1');
    a.focus({ preventScroll: true });
    const l = q.closest('.lesson');
    if (!l.querySelector('.q:not(.shown)') && !done.includes(l.id)) { done = [...done, l.id]; save(); }
  }

  onMount(() => {
    try { done = JSON.parse(localStorage.getItem('ringa-done') || '[]'); } catch {}
    const ls = [...lessonsEl.querySelectorAll('.lesson')];
    lessons = ls.map((l) => ({ id: l.id, title: l.dataset.title }));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) current = ls.indexOf(e.target);
    }), { rootMargin: '-40% 0px -55% 0px' });
    ls.forEach((l) => io.observe(l));
    return () => io.disconnect();
  });
  const pct = $derived(lessons.length ? (done.length / lessons.length) * 100 : 0);
</script>

<svelte:head>
  <title>Learn Ringa in ten lessons · Ringa</title>
  <meta name="description" content="Ten short Ringa lessons: sounds, word order, particles, prefixes, adjectives, questions and relative clauses." />
</svelte:head>

<PageHead title="Ringa in ten short lessons" shibo="apuna">
  Each lesson takes about ten minutes. Read the rule, read the examples, then test yourself. The small tags under each word show what it does: <b class="r">pink</b> tags are particles, <b class="x">blue</b> ones are prefixes.
</PageHead>

<div class="wrap learn">
  <nav class="toc" aria-label="Lessons">
    <div class="prog"><span>{done.length} of 10 done</span><i style="--p:{pct}%"></i></div>
    <ol>
      {#each lessons as l, i}
        <li><a href="#{l.id}" class:on={current === i} aria-current={current === i ? 'step' : undefined}>
          <b>{i + 1}</b><span>{l.title}</span>{#if done.includes(l.id)}<em class="tick" aria-label="done">✓</em>{/if}
        </a></li>
      {/each}
    </ol>
  </nav>

<div id="lessons" bind:this={lessonsEl} onclick={reveal} role="presentation">

<article class="lesson" id="l1" data-title="Sounds and the grid">
  <div class="num">Lesson 1 <Sh text="un" /></div>
  <h2>Sounds and the grid</h2>
  <p>Ringa has <b>5 vowels</b>, always pure and always pronounced: <b>a e i o u</b>, as in Spanish or Italian. It has <b>22 consonants</b>: p b t d k g f v s z sh j h m n ny w r y ts dz ch. The pairs <i>sh, ch, ts, dz, ny</i> each count as one sound, and <i>j</i> is the sound in <i>vision</i>.</p>
  <p>Every consonant goes with every vowel, so there are <b>110 syllables, plus 5 bare vowels</b>, with no gaps. Where Japanese has lost <i>si, ti, tu, wi, we</i>, Ringa keeps all of them. Every syllable gets one even beat.</p>
  <div class="tip"><b>The sound filter.</b> Ringa has no <i>l</i>. Words borrowed from other languages turn <i>l</i> into <i>r</i>, break up consonant clusters with a vowel, and stay short (four beats at most). <i>lingua</i> becomes <b>ringa</b>, <i>lesen</i> becomes <b>rese</b> (read), <i>student</i> becomes <b>sutuden</b>.</div>
  <p><b>Say these aloud:</b> ka ki ku ke ko · si ti tu zi · fu hu · shi chi tsu ji · wi we wu · nya nyu nyo.</p>
  <div class="quiz">
    <h3>Check yourself: run these through the filter</h3>
    <div class="q"><span><i>gracias</i></span><button class="show">Show</button><div class="a">gurashi</div></div>
    <div class="q"><span><i>teléfono</i></span><button class="show">Show</button><div class="a">terefon</div></div>
    <div class="q"><span><i>música</i></span><button class="show">Show</button><div class="a">muzika</div></div>
    <div class="q"><span><i>hotel</i></span><button class="show">Show</button><div class="a">hotere</div></div>
  </div>
</article>

<article class="lesson" id="l2" data-title="Object, subject, verb">
  <div class="num">Lesson 2 <Sh text="du" /></div>
  <h2>Object, subject, verb</h2>
  <p>Every sentence goes <b>object, then subject, then verb</b>. A particle follows each noun to say what it does: <b class="r">obu</b> marks the object, <b class="r">su</b> the subject. The verb always ends the sentence.</p>
  <div class="ex-block">
    <Gloss g="Apo:apple|obu:OBJ|mi:I|su:SUBJ|eda:eat" />
    <p class="free">I eat an apple.</p>
  </div>
  <div class="ex-block">
    <Gloss g="Vata:water|obu:OBJ|kato:cat|su:SUBJ|dirinka:drink" />
    <p class="free">The cat drinks water.</p>
  </div>
  <p>No object? Then it is just subject and verb: <b>Kato su doma.</b> The cat sleeps.</p>
  <div class="tip"><b>Why it never gets confusing.</b> Because every noun is tagged, you can move words around for emphasis and the meaning stays the same. But if you always say object-subject-verb, you are never wrong.</div>
  <div class="quiz">
    <h3>Check yourself: say it in Ringa</h3>
    <div class="q"><span>The dog sees the cat. <span class="muted">(dog = hundo, see = veda)</span></span><button class="show">Show</button><div class="a">Kato obu hundo su veda.</div></div>
    <div class="q"><span>I drink coffee. <span class="muted">(coffee = kafe)</span></span><button class="show">Show</button><div class="a">Kafe obu mi su dirinka.</div></div>
    <div class="q"><span>The child eats bread. <span class="muted">(child = kindu, bread = pan)</span></span><button class="show">Show</button><div class="a">Pan obu kindu su eda.</div></div>
  </div>
</article>

<article class="lesson" id="l3" data-title="The topic: tema">
  <div class="num">Lesson 3 <Sh text="tiri" /></div>
  <h2>The topic: <i>tema</i></h2>
  <p>When a noun is already known from the conversation, swap its <b>su</b> or <b>obu</b> for <b class="r">tema</b>, “as for”. Everything else stays the same.</p>
  <div class="ex-block">
    <Gloss g="Apo:apple|tema:TOPIC|mi:I|su:SUBJ|eda:eat" />
    <p class="free">As for that apple, I'll eat it.</p>
  </div>
  <div class="ex-block">
    <Gloss g="Mi:I|tema:TOPIC|kafe:coffee|obu:OBJ|dirinka:drink" />
    <p class="free">Me? I drink coffee.</p>
  </div>
  <div class="quiz">
    <h3>Check yourself</h3>
    <div class="q"><span>As for the taxi, I ride it. <span class="muted">(ride = rija)</span></span><button class="show">Show</button><div class="a">Takusi tema mi su rija.</div></div>
  </div>
</article>

<article class="lesson" id="l4" data-title="Past and future">
  <div class="num">Lesson 4 <Sh text="fia" /></div>
  <h2>Past and future</h2>
  <p>Verbs never change their ending. Time is a prefix: <b class="x">zo-</b> for the past, <b class="x">zi-</b> for the future, and nothing for now. Think of the back vowel <i>o</i> pointing behind you and the front vowel <i>i</i> pointing ahead.</p>
  <div class="table-wrap"><table class="table">
    <thead><tr><th>Past</th><th>Now</th><th>Future</th></tr></thead>
    <tbody><tr><td><b>zoeda</b> ate</td><td><b>eda</b> eat</td><td><b>zieda</b> will eat</td></tr><tr><td><b>zoveda</b> saw</td><td><b>veda</b> see</td><td><b>ziveda</b> will see</td></tr><tr><td><b>zokomen</b> came</td><td><b>komen</b> come</td><td><b>zikomen</b> will come</td></tr></tbody>
  </table></div>
  <div class="ex-block">
    <Gloss g="Kafe:coffee|obu:OBJ|mi:I|su:SUBJ|zodirinka:PAST-drink" />
    <p class="free">I drank coffee.</p>
  </div>
  <div class="quiz">
    <h3>Check yourself</h3>
    <div class="q"><span>I saw the dog.</span><button class="show">Show</button><div class="a">Hundo obu mi su zoveda.</div></div>
    <div class="q"><span>The cat will sleep.</span><button class="show">Show</button><div class="a">Kato su zidoma.</div></div>
    <div class="q"><span>You ate the pizza. <span class="muted">(you = tu)</span></span><button class="show">Show</button><div class="a">Piza obu tu su zoeda.</div></div>
  </div>
</article>

<article class="lesson" id="l5" data-title="Saying no: nyu-">
  <div class="num">Lesson 5 <Sh text="fifu" /></div>
  <h2>Saying no: <i>nyu-</i></h2>
  <p>Put <b class="x">nyu-</b> in front of the verb, before any tense prefix: <b>nyuveda</b> doesn't see, <b>nyuzoveda</b> didn't see, <b>nyuziveda</b> won't see. No ordinary word starts with <i>nyu</i>, so you can always spot it.</p>
  <div class="ex-block">
    <Gloss g="Fisu:fish|obu:OBJ|hundo:dog|su:SUBJ|nyueda:NOT-eat" />
    <p class="free">The dog does not eat fish.</p>
  </div>
  <p>To answer: <b>ya</b> yes, <b>nei</b> no, <b>Mi su nyukapi.</b> I don't understand.</p>
  <div class="quiz">
    <h3>Check yourself</h3>
    <div class="q"><span>I didn't drink coffee.</span><button class="show">Show</button><div class="a">Kafe obu mi su nyuzodirinka.</div></div>
    <div class="q"><span>The cat won't come.</span><button class="show">Show</button><div class="a">Kato su nyuzikomen.</div></div>
  </div>
</article>

<article class="lesson" id="l6" data-title="Adjectives come after">
  <div class="num">Lesson 6 <Sh text="se" /></div>
  <h2>Adjectives come after</h2>
  <p>Describe a noun by putting the adjective <b>after</b> it: <b>kato suvato</b> black cat, <b>hausu guroto</b> big house. Adjectives never change form. The particle goes after the whole phrase.</p>
  <div class="ex-block">
    <Gloss g="Fisu:fish|obu:OBJ|kato:cat|suvato:black|su:SUBJ|zoeda:PAST-eat" />
    <p class="free">The black cat ate the fish.</p>
  </div>
  <div class="tip"><b>Being something.</b> Ringa has no word for “is”. Just put the adjective where the verb goes: <b>Kato su guroto.</b> The cat is big. For “this is a cat”, put the nouns side by side: <b>Dito su kato.</b></div>
  <div class="quiz">
    <h3>Check yourself</h3>
    <div class="q"><span>a big dog</span><button class="show">Show</button><div class="a">hundo guroto</div></div>
    <div class="q"><span>I eat the red apple.</span><button class="show">Show</button><div class="a">Apo roto obu mi su eda.</div></div>
    <div class="q"><span>The cute baby sleeps. <span class="muted">(baby = bebe, cute = sote)</span></span><button class="show">Show</button><div class="a">Bebe sote su doma.</div></div>
  </div>
</article>

<article class="lesson" id="l7" data-title="Plural and “of”">
  <div class="num">Lesson 7 <Sh text="sete" /></div>
  <h2>More than one, and “of”</h2>
  <p><b class="x">ju-</b> makes a plural when the number matters: <b>jukato</b> cats, <b>jupeso</b> people, <b>jumi</b> we. Most of the time you can leave it off.</p>
  <p><b class="r">de</b> means “of”, and the main noun comes first: <b>noma de kato</b> the name of the cat, <b>buku de mesutoro</b> the teacher's book.</p>
  <div class="ex-block">
    <Gloss g="Juapo:PL-apple|obu:OBJ|jukindu:PL-child|su:SUBJ|eda:eat" />
    <p class="free">The children eat apples.</p>
  </div>
  <div class="tip"><b>Gender only when it matters.</b> Family words have a neutral form ending in <i>-u</i>, plus <i>-o</i> and <i>-a</i> forms: <b>kindu</b> child, <b>kindo</b> son, <b>kinda</b> daughter. The pronoun <b>onu</b> is “they” for one person, and the default.</div>
  <div class="quiz">
    <h3>Check yourself</h3>
    <div class="q"><span>the friends' names</span><button class="show">Show</button><div class="a">noma de jufuren</div></div>
    <div class="q"><span>The cats saw the birds. <span class="muted">(bird = fogu)</span></span><button class="show">Show</button><div class="a">Jufogu obu jukato su zoveda.</div></div>
  </div>
</article>

<article class="lesson" id="l8" data-title="Where: prepositions">
  <div class="num">Lesson 8 <Sh text="oto" /></div>
  <h2>Where and when: prepositions</h2>
  <p>Prepositions come <b>before</b> the noun, and the whole phrase goes at the start of the sentence. <b>in-</b> (at, in) is joined to its noun with a hyphen.</p>
  <div class="table-wrap"><table class="table">
    <thead><tr><th>Ringa</th><th>Meaning</th><th>Ringa</th><th>Meaning</th></tr></thead>
    <tbody><tr><td><b>in-</b></td><td>at, in</td><td><b>poru</b></td><td>for</td></tr><tr><td><b>minu</b></td><td>without</td><td><b>kontora</b></td><td>against</td></tr><tr><td><b>bifo</b></td><td>before</td><td><b>posu</b></td><td>after</td></tr><tr><td><b>supura</b></td><td>above, on</td><td><b>subu</b></td><td>under</td></tr><tr><td><b>toran</b></td><td>through</td><td><b>intera</b></td><td>between</td></tr></tbody>
  </table></div>
  <div class="ex-block">
    <Gloss g="In-kafe:at-café|tema:TOPIC|cha:tea|obu:OBJ|mi:I|su:SUBJ|dirinka:drink" />
    <p class="free">At the café, I drink tea.</p>
  </div>
  <div class="quiz">
    <h3>Check yourself</h3>
    <div class="q"><span>In the house, the baby sleeps.</span><button class="show">Show</button><div class="a">In-hausu tema, bebe su doma.</div></div>
    <div class="q"><span>After night, the sun shines. <span class="muted">(sun = soru, shine = radia)</span></span><button class="show">Show</button><div class="a">Posu nota, soru su radia.</div></div>
  </div>
</article>

<article class="lesson" id="l9" data-title="Questions">
  <div class="num">Lesson 9 <Sh text="nove" /></div>
  <h2>Asking questions</h2>
  <p>Add <b class="r">kue</b> to the end of any sentence to make it a yes/no question. Question words sit where the answer would go: <b>wi</b> who, <b>wato</b> what, <b>wara</b> where, <b>wen</b> when, <b>wa</b> why, <b>hu</b> how.</p>
  <div class="ex-block">
    <Gloss g="Cha:tea|obu:OBJ|wi:who|su:SUBJ|dirinka:drink|kue:Q" />
    <p class="free">Who drinks tea?</p>
  </div>
  <p>Three small helpers: <b class="r">anka</b> also (<b>Mi anka!</b> Me too!), <b class="r">e</b> and (<b>mama e papa</b>), and <b class="r">ya</b> “right?” at the end (<b>Gusuta ya?</b> Tasty, right?). Add <b>po</b> to be polite: <b>Gusuta po ya?</b></p>
  <div class="quiz">
    <h3>Check yourself</h3>
    <div class="q"><span>Are you coming tomorrow? <span class="muted">(tomorrow = imogen)</span></span><button class="show">Show</button><div class="a">Tu su imogen zikomen kue?</div></div>
    <div class="q"><span>You'll come tomorrow, right?</span><button class="show">Show</button><div class="a">Tu su imogen zikomen ya?</div></div>
    <div class="q"><span>Me too!</span><button class="show">Show</button><div class="a">Mi anka!</div></div>
  </div>
</article>

<article class="lesson" id="l10" data-title="Longer sentences">
  <div class="num">Lesson 10 <Sh text="deka" /></div>
  <h2>Longer sentences</h2>
  <p><b>“The cat that…”</b> Put the describing clause <b>before</b> the noun and join it with <b class="r">dato</b>, just like English <i>that</i>. The clause keeps its own object-subject-verb order and leaves a gap where the noun would be.</p>
  <div class="ex-block">
    <Gloss g="Gesuta:yesterday|fisu:fish|obu:OBJ|zoeda:PAST-eat|dato:that|kato:cat|su:SUBJ|pura:cry" />
    <p class="free">The cat that ate the fish yesterday is crying.</p>
  </div>
  <p><b>Comparing.</b> <b>mera … dan</b> more … than, <b>masima</b> most, <b>samu</b> the same as.</p>
  <div class="ex-block">
    <Gloss g="Dito:this|su:SUBJ|mera:more|dure:expensive|dan:than|dato:that" />
    <p class="free">This is more expensive than that.</p>
  </div>
  <div class="quiz">
    <h3>Check yourself</h3>
    <div class="q"><span>This is the cat that I saw.</span><button class="show">Show</button><div class="a">Dito su mi su zoveda dato kato.</div></div>
    <div class="q"><span>Coffee is more expensive than water.</span><button class="show">Show</button><div class="a">Kafe su mera dure dan vata.</div></div>
    <div class="q"><span>The taxi is the most expensive.</span><button class="show">Show</button><div class="a">Takusi su masima dure.</div></div>
  </div>
  <div class="tip"><b>You made it.</b> That is the whole grammar. Now read the <a href={link('/texts') + '#graduation'}>graduation text</a>: you know every word and rule in it.</div>
</article>

</div>
</div>

<style>
  .learn { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: clamp(28px, 4vw, 64px); align-items: start; padding-bottom: 20px; }
  .toc { position: sticky; top: 18px; }
  .toc ol { list-style: none; margin: 0; padding: 0; }
  .toc a { position: relative; display: grid; grid-template-columns: 2em minmax(0, 1fr) auto; align-items: baseline; gap: 6px; padding: 7px 10px; border-radius: 10px; color: var(--muted); text-decoration: none; font-size: 15px; font-weight: 700; transition: color .2s, background-color .3s; }
  .toc a b { font: 500 13px var(--mono); }
  .toc a:hover { color: var(--ink); }
  .toc a.on { color: var(--ink); background: var(--yellow-tint); }
  .tick { font-style: normal; color: var(--green); animation: pop .5s var(--ease-spring); }
  @keyframes pop { from { transform: scale(2.4) rotate(-20deg); opacity: 0; } }
  .prog { margin: 0 10px 12px; font: 500 12.5px var(--mono); color: var(--muted); }
  .prog i { display: block; height: 8px; margin-top: 6px; border-radius: 999px; background: var(--faint); overflow: hidden; position: relative; }
  .prog i::after { content: ""; position: absolute; inset: 0; width: var(--p); background: var(--green); border-radius: inherit; transition: width .8s var(--ease-spring); }

  #lessons { display: grid; gap: clamp(36px, 5vw, 64px); }
  :global(.lesson) { scroll-margin-top: 20px; }
  :global(.lesson .num) { display: flex; align-items: center; gap: 12px; font: 500 14px var(--mono); color: var(--pink); margin-bottom: 6px; }
  :global(.lesson .num .sh) { font-size: 28px; line-height: 1; color: var(--blue); }
  :global(.lesson h2) { margin-bottom: .45em; }
  :global(.lesson > p) { max-width: 68ch; }
  :global(.ex-block) { margin: 18px 0; padding: 16px 20px; background: var(--sheet); border-left: 5px solid var(--blue); border-radius: 0 12px 12px 0; }
  :global(.ex-block .free) { margin: 10px 0 0; color: var(--muted); font-style: italic; }
  :global(.quiz) { margin-top: 24px; padding: 20px clamp(16px, 2.4vw, 24px); border-radius: 16px 6px 16px 6px; background: var(--blue-tint); }
  :global(.quiz h3) { font-size: 20px; }
  :global(.q) { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px 12px; align-items: center; padding: 10px 0; border-top: 2px dashed color-mix(in srgb, var(--blue) 25%, transparent); }
  :global(.q .show) { font: 700 14px var(--text); padding: 6px 16px; border-radius: 999px; border: 2px solid var(--ink); background: var(--paper); cursor: pointer; transition: transform .2s var(--ease-spring); }
  :global(.q .show:hover) { transform: rotate(-3deg) scale(1.05); }
  :global(.q .a) { display: none; grid-column: 1 / -1; font-weight: 700; outline: none; }
  :global(.q.shown .show) { display: none; }
  :global(.q.shown .a) { display: block; justify-self: start; padding: 2px 10px; border-radius: 6px; color: var(--on-yellow);
    background: linear-gradient(var(--yellow), var(--yellow)) no-repeat left / 100% 100%; animation: marker .55s var(--ease-out) both; }
  :global(.q .ash) { margin-left: 10px; font-weight: 400; color: var(--blue); font-size: 1.25em; }
  @keyframes -global-marker { from { background-size: 0% 100%; } }
  :global(.lesson .table-wrap) { margin: 18px 0; }

  @media (max-width: 900px) {
    .learn { grid-template-columns: minmax(0, 1fr); }
    .toc { position: static; }
    .toc ol { display: flex; flex-wrap: wrap; gap: 4px; }
    .toc a { display: inline-flex; padding: 6px 10px; background: var(--sheet); }
    .toc a span { display: none; }
    .toc a.on span { display: inline; }
  }
</style>
