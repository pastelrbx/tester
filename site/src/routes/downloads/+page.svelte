<script>
  /* Ringa outside the website: phrasebook, Anki deck, fonts and the dictionary as data.
     Every file, size and number comes from tools/build_downloads.py. */
  import { asset } from '$app/paths';
  import PageHead from '#lib/components/PageHead.svelte';
  import Sh from '#lib/components/Sh.svelte';
  import { REPO, calm } from '#lib/site.js';
  import { convert } from '#lib/shibo.js';

  let { data } = $props();

  const size = (f) => {
    const kb = data.sizes[f] / 1000;
    return kb < 1000 ? `${Math.max(1, Math.round(kb))} KB` : `${(kb / 1000).toFixed(1)} MB`;
  };
  const num = (n) => n.toLocaleString('en');

  /* ---- the flashcard ---- */
  let at = $state(0), turned = $state(false), leaving = $state(false);
  const card = $derived(data.cards[at]);
  const after = $derived(data.cards[(at + 1) % data.cards.length]);
  function flip() {
    if (leaving) return;
    if (!turned) { turned = true; return; }
    const next = () => { at = (at + 1) % data.cards.length; turned = false; leaving = false; };
    if (calm()) return next();
    leaving = true;
    setTimeout(next, 320);
  }

  /* ---- fonts ---- */
  const FONTS = [
    { file: 'ShiboLatin-Regular.ttf', name: 'Shibo Latin', family: '"Shibo Latin"', latin: true, what: 'Type letters, get Shibo. Start with this one.' },
    { file: 'ShiboLatin-Sans.ttf', name: 'Shibo Latin Sans', family: '"Shibo Latin Sans"', latin: true, what: 'The same, with plain, even lines.' },
    { file: 'Shibo-Regular.ttf', name: 'Shibo', family: '"Shibo"', what: 'For Shibo text copied from this site.' },
    { file: 'Shibo-Sans.ttf', name: 'Shibo Sans', family: '"Shibo Sans"', what: 'The same, with plain, even lines.', by: true },
  ];
  const INSTALL = {
    Windows: ['Open the zip and drag the folder out of it.', 'Select the four .ttf files, right-click and choose Install.', 'Restart Word or whatever you write in.'],
    Mac: ['Open the zip.', 'Double-click each .ttf file and choose Install.', 'Restart Pages, Word or whatever you write in.'],
    Linux: ['Unpack the zip into ~/.local/share/fonts', 'Run fc-cache in a terminal.', 'Restart the program you write in.'],
    Phone: ['On iPhone, iPad and most Android phones you need a font app from the app store.', 'Open the .ttf file in that app and follow its steps.'],
  };
  let os = $state('Windows');

  /* ---- the address ---- */
  const API = '/api/v1/dictionary.json';
  const url = $derived(data.site.replace(/\/$/, '') + API);
  const CODE = $derived({
    JavaScript: `const answer = await fetch('${url}');\nconst ringa = await answer.json();\nconst word = ringa.entries.find((e) => e.id === 'kato');\nconsole.log(word.meaning);`,
    Python: `import json, urllib.request\nringa = json.load(urllib.request.urlopen('${url}'))\nword = next(e for e in ringa['entries'] if e['id'] == 'kato')\nprint(word['meaning'])`,
    Terminal: `curl -s ${url} |\n  jq -r '.entries[] | select(.id == "kato") | .meaning'`,
  });
  let lang = $state('JavaScript');
  let copied = $state('');
  async function copy(what, text) {
    try { await navigator.clipboard.writeText(text); copied = what; } catch { copied = 'blocked'; }
    setTimeout(() => (copied = ''), 1500);
  }
  let dict, answer = $state(null), busy = $state(false), failed = $state(false);
  async function draw() {
    busy = true; failed = false;
    try {
      dict ??= await fetch(asset(API)).then((r) => { if (!r.ok) throw r.status; return r.json(); });
      const { id, word, shibo, pos, meaning, etymology, topic } = dict.entries[Math.floor(Math.random() * dict.entries.length)];
      answer = { word, shibo, json: JSON.stringify({ id, word, shibo, pos, meaning, etymology: { text: etymology.text }, topic }, null, 2) };
    } catch { failed = true; }
    busy = false;
  }
</script>

<svelte:head>
  <title>Downloads · Ringa</title>
  <meta name="description" content="Take Ringa with you: a printable phrasebook, an Anki flashcard deck, the Shibo fonts and the whole dictionary as JSON." />
</svelte:head>

{#snippet get(file, label, cls = '')}
  <a class="btn {cls}" href={asset(file)} download>{label} <small>{size(file)}</small></a>
{/snippet}

<PageHead title="Take Ringa with you" shibo="Ringa obu taku!">
  A phrasebook for your pocket, flashcards for the bus, fonts for your computer, and the whole dictionary for anything you want to build. All of it is made fresh from the dictionary each time this site is updated.
</PageHead>

<section class="wrap book-row" id="phrasebook">
  <div class="stage" aria-hidden="true">
    <div class="book">
      <div class="leaf inside">
        <div class="band"><b>{data.page.title}</b><Sh text={data.page.ringa} /></div>
        <ul>
          {#each data.page.phrases as p}<li><b>{p.ringa}</b><span>{p.english}</span></li>{/each}
        </ul>
      </div>
      <div class="leaf lining"></div>
      <div class="leaf cover">
        <i class="d1"></i><i class="d2"></i><i class="d3"></i>
        <Sh text="Hayo!" class="hi" />
        <span class="t1">Ringa</span><span class="t2">phrasebook</span>
      </div>
    </div>
  </div>
  <div class="text">
    <h2>A phrasebook to print and fold</h2>
    <p>{data.phrases} sentences for real situations, each in Ringa, Shibo and English: ordering coffee, finding the station, losing your passport, saying <i>I love you</i>. Words marked in yellow can be swapped for others. At the back are the numbers, the Shibo chart and a word list.</p>
    <p class="btns">
      {@render get('/files/ringa-phrasebook-booklet.pdf', 'Booklet to print')}
      {@render get('/files/ringa-phrasebook.pdf', 'Pages for a screen', 'ghost')}
    </p>
    <p class="how"><b>To make the booklet:</b> print it on {data.phrasebook.sheets} sheets of A4, on both sides, flipping on the short edge. Fold the stack in the middle and staple the fold.</p>
  </div>
</section>

<section class="wrap deck-row" id="flashcards">
  <div class="text">
    <h2>Flashcards for Anki</h2>
    <p><a href="https://apps.ankiweb.net/">Anki</a> is a flashcard program that shows you a word again just before you would forget it. This deck has every word in the dictionary, all the phrasebook sentences and the {data.deck.signs} Shibo signs: {num(data.deck.cards)} cards.</p>
    <p class="btns">{@render get('/files/ringa.apkg', 'Anki deck', 'pink')}</p>
    <ol class="steps">
      <li>Install Anki on your computer or phone.</li>
      <li>Open the file you downloaded. Anki adds a deck called Ringa.</li>
      <li>Start with <b>First words</b>, then <b>Sentences</b>. The rest is sorted by subject, so skip what you don't need.</li>
    </ol>
    <p class="how">New words later? Download the deck again and open it. Your cards are updated and your progress stays.</p>
  </div>
  <div class="cards">
    <div class="fc under" aria-hidden="true"><span class="face"><span class="w">{after.word}</span></span></div>
    <button class="fc top" class:turned class:leaving onclick={flip} aria-label={turned ? `${card.word}: ${card.meaning}. Next card` : `${card.word}. Turn the card`}>
      <span class="face front"><span class="w">{card.word}</span><span class="hint">Turn the card</span></span>
      <span class="face back"><span class="sh">{card.shibo}</span><span class="m">{card.meaning}</span><span class="hint">{card.topic}</span></span>
    </button>
  </div>
</section>

<section class="fonts" id="fonts">
  <div class="wrap">
    <div class="fonts-head">
      <div>
        <h2>Shibo on your computer</h2>
        <p>Install the fonts and write Shibo in Word, Photoshop or anywhere else. With <b>Shibo Latin</b> you type ordinary letters, <code>kato</code>, and the font draws the signs.</p>
      </div>
      <p class="btns">{@render get('/files/shibo-fonts.zip', 'All four fonts')}</p>
    </div>
    <ul class="faces">
      {#each FONTS as f}
        <li>
          <p class="spec" style="font-family:{f.family}" aria-hidden="true">{#if f.latin}Kato su eda!{:else}<Sh text="Kato su eda!" class="inherit" />{/if}</p>
          <p class="about"><b>{f.name}</b> {f.what}{#if f.by}{' '}Made by <a href="https://github.com/{data.shiboSansBy}">{data.shiboSansBy}</a>.{/if}</p>
          <a class="one" href={asset('/files/' + f.file)} download aria-label="Download {f.name} on its own">.ttf <small>{size('/files/' + f.file)}</small></a>
        </li>
      {/each}
    </ul>
    <div class="install">
      <div class="tabs" role="group" aria-label="Install steps for">
        {#each Object.keys(INSTALL) as k}<button class="chip" aria-pressed={os === k} onclick={() => (os = k)}>{k}</button>{/each}
      </div>
      <ol class="steps">{#each INSTALL[os] as s}<li>{s}</li>{/each}</ol>
      <p class="how">Still seeing ordinary letters? Turn on ligatures. In Word that is Font, Advanced, Ligatures, Standard Only.</p>
    </div>
  </div>
</section>

<section class="wrap api" id="data">
  <div class="text">
    <h2>The dictionary, for your own projects</h2>
    <p>Make a bot, a game or a quiz. The whole dictionary is one JSON file at an address that stays the same: spelling, Shibo, meaning, part of speech, topic and etymology of every word. It needs no key, and web pages can load it directly.</p>
  </div>
  <div class="address">
    <code>{url}</code>
    <button class="btn small" onclick={() => copy('url', url)}>{copied === 'url' ? 'Copied' : copied === 'blocked' ? 'Copying is blocked here' : 'Copy the address'}</button>
  </div>
  <div class="try">
    <div class="code">
      <div class="tabs" role="group" aria-label="Example in">
        {#each Object.keys(CODE) as k}<button class="chip" aria-pressed={lang === k} onclick={() => (lang = k)}>{k}</button>{/each}
      </div>
      <pre><code>{CODE[lang]}</code></pre>
    </div>
    <div class="answer">
      <button class="btn small pink" onclick={draw} disabled={busy}>{answer ? 'Another word' : 'Fetch a random word'}</button>
      <div aria-live="polite">
        {#if failed}<p>The file did not load. Check your connection and try again.</p>
        {:else if answer}
          {#key answer}<div class="hit"><p class="big"><span class="sh" aria-hidden="true">{answer.shibo}</span> <b>{answer.word}</b></p><pre><code>{answer.json}</code></pre></div>{/key}
        {:else}<p class="muted">This button asks the address above, as your own program would, and shows one entry of the answer.</p>{/if}
      </div>
    </div>
  </div>
  <div class="more">
    <p>Everything the file holds is described in its <a href={asset('/api/v1/dictionary.schema.json')}>JSON Schema</a>. As long as the address says <code>v1</code>, fields may be added but nothing is renamed or removed. <code>revision</code> changes only when the contents do.</p>
    <ul>
      <li><a href={asset('/api/v1/phrases.json')}>phrases.json</a> the phrasebook sentences <small>{size('/api/v1/phrases.json')}</small></li>
      <li><a href={asset('/files/ringa-dictionary.csv')} download>ringa-dictionary.csv</a> the words as a table, for Excel or Google Sheets <small>{size('/files/ringa-dictionary.csv')}</small></li>
      <li><a href="{REPO}/tree/main/data">data/</a> the source files on GitHub</li>
    </ul>
  </div>
</section>

<section class="free" id="free">
  <div class="wrap free-row">
    <p class="seal" aria-hidden="true"><span class="sh">{convert('ringa')}</span><b>Free</b><small>no credit needed</small></p>
    <div class="text">
      <h2>Use it for anything</h2>
      <p>The words, the texts, the code, the voice, and all four Shibo fonts belong to everyone. Put them in a game, a book, a video or something you sell. Change them as you like. You don't have to ask, and you don't have to say where they came from.</p>
      <p>In legal terms, Ringa is dedicated to the public domain with <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>.</p>
      <p class="how">The website itself also uses <a href={asset('/files/licences.txt')}>fonts and code by others</a>, under their own licences. A few dictionary entries came from <a href="{REPO}/blob/main/THIRD-PARTY.md">someone else</a> too.</p>
    </div>
  </div>
</section>

<style>
  section { scroll-margin-top: 20px; }
  .text h2 { margin-bottom: .4em; }
  .text p { max-width: 58ch; }
  .btns { display: flex; flex-wrap: wrap; gap: 12px 16px; margin: 1.4em 0; }
  .btn small { font: 500 13px var(--mono); }
  .how { color: var(--muted); font-size: 15.5px; }
  .how b { color: var(--ink); }
  .steps { margin: 0 0 1.2em; padding-left: 1.4em; max-width: 58ch; }
  .steps li { padding-left: .3em; margin-bottom: .35em; }
  .steps li::marker { font-family: var(--display); color: var(--pink); }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }

  /* ---- the phrasebook: a cover that opens on its real first lines ---- */
  .book-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 36px clamp(36px, 6vw, 90px); align-items: center; }
  .stage { perspective: 1500px; display: grid; place-items: center; padding: 24px 0; }
  .book { position: relative; width: min(280px, 60vw); aspect-ratio: 148 / 210; transform-style: preserve-3d; transform: rotate(-4deg); transition: transform .7s var(--ease-out); }
  .leaf { position: absolute; inset: 0; border-radius: 3px 10px 10px 3px; overflow: hidden; }
  .inside { background: #fff; color: #1d1a3a; box-shadow: 8px 8px 0 var(--line); }
  .inside .band { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 20px 18px 12px; background: #ffd23f; font: 400 20px/1.1 var(--display); }
  .inside .band b { font-weight: 400; }
  .inside ul { list-style: none; margin: 0; padding: 8px 18px; }
  .inside li { display: flex; flex-direction: column; padding: 8px 0; border-bottom: 1.5px dashed #c9cac0; font-size: 14px; line-height: 1.35; }
  .inside li span { color: #585670; font-size: 13px; }
  .cover { background: #2a55c0; color: #fff; transform-origin: left center; transition: transform .9s var(--ease-out); backface-visibility: hidden; }
  /* the inside of the cover: seen once it has turned past the edge */
  .lining { background: #ff5aac; transform-origin: left center; transform: translateZ(-1px); transition: transform .9s var(--ease-out); }
  .cover i { position: absolute; border-radius: 50%; }
  .d1 { width: 92%; aspect-ratio: 1; right: -32%; top: -12%; background: #ff5aac; }
  .d2 { width: 44%; aspect-ratio: 1; left: 43%; top: 38%; background: #ff5aac; mix-blend-mode: multiply; }
  .d3 { width: 80%; aspect-ratio: 1; left: -26%; bottom: -28%; background: #ffd23f; }
  .cover :global(.hi) { position: absolute; left: 9%; top: 6%; font-size: 62px; line-height: 1.2; }
  .t1, .t2 { position: absolute; left: 9%; font-family: var(--display); line-height: 1; }
  .t1 { top: 47%; font-size: 62px; text-shadow: 2px 2px 0 #ff5aac; }
  .t2 { top: 65%; font-size: 25px; }
  .stage:hover .book { transform: rotate(0) translateX(18%); }
  .stage:hover .cover { transform: rotateY(-118deg); }
  .stage:hover .lining { transform: rotateY(-118deg) translateZ(-1px); }
  /* no pointer to hover with: the book lies open */
  @media (hover: none), (prefers-reduced-motion: reduce) {
    .stage .book, .stage:hover .book { transform: rotate(0) translateX(18%); }
    .stage .cover, .stage:hover .cover { transform: rotateY(-118deg); }
    .stage .lining, .stage:hover .lining { transform: rotateY(-118deg) translateZ(-1px); }
  }

  /* ---- the flashcards ---- */
  .deck-row { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 36px clamp(36px, 6vw, 90px); align-items: center; padding-block: clamp(56px, 8vw, 110px); }
  .cards { position: relative; width: min(380px, 100%); height: 260px; margin-inline: auto; perspective: 1200px; }
  .fc { position: absolute; inset: 0; padding: 0; border: 0; background: none; color: var(--ink); }
  .face { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 22px; text-align: center; border-radius: 22px 8px 22px 8px; background: var(--sheet); box-shadow: inset 0 0 0 3px var(--ink); backface-visibility: hidden; }
  .under { transform: translate(12px, 12px) rotate(3.5deg); }
  .under .face { background: var(--pink-ink); color: #1d1a3a; }
  .under .w { opacity: 0; }
  .top { cursor: pointer; transform-style: preserve-3d; transition: transform .6s var(--ease-spring); }
  .top:hover:not(.turned) { transform: rotate(-2deg) translateY(-4px); }
  .top.turned { transform: rotateY(180deg); }
  .top.leaving { transform: rotateY(180deg) translate(120%, -10%) rotate(-14deg); opacity: 0; transition: transform .32s ease-in, opacity .32s ease-in; }
  .back { transform: rotateY(180deg); background: var(--blue-tint); }
  .w { font: 400 clamp(40px, 5vw, 54px)/1.1 var(--display); }
  .back .sh { font-size: 60px; line-height: 1.25; color: var(--blue); }
  .m { font-weight: 700; font-size: 20px; line-height: 1.35; }
  .hint { font-size: 14px; color: var(--muted); margin-top: 6px; }

  /* ---- the fonts ---- */
  .fonts { background: var(--blue-tint); padding: clamp(44px, 6vw, 80px) 0; }
  .fonts-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 40px; align-items: end; }
  .fonts-head p { max-width: 58ch; margin-bottom: 0; }
  .fonts-head .btns { margin: 0 6px 6px 0; }
  .faces { list-style: none; margin: 28px 0 36px; padding: 0; border-top: 3px solid var(--ink); }
  .faces li { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) auto; gap: 4px 28px; align-items: center; padding: 14px 0; border-bottom: 2px dashed color-mix(in srgb, var(--blue) 35%, transparent); }
  .spec { margin: 0; font-size: clamp(38px, 5.4vw, 66px); line-height: 1.35; color: var(--blue); white-space: nowrap; }
  .spec :global(.inherit) { font-family: inherit; letter-spacing: 0; }
  .about { margin: 0; font-size: 15.5px; line-height: 1.5; }
  .about b { display: block; font: 400 21px/1.3 var(--display); }
  .one { font-weight: 700; white-space: nowrap; padding: 8px 0; }
  .one small { font: 500 12.5px var(--mono); color: var(--muted); }

  /* ---- free to use: a rubber stamp, printed a little off ---- */
  .free { margin-top: clamp(56px, 8vw, 110px); margin-bottom: calc(-1 * clamp(40px, 6vw, 80px)); padding: clamp(44px, 6vw, 80px) 0; background: var(--yellow-tint); overflow: hidden; }
  .free-row { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 32px clamp(36px, 6vw, 90px); align-items: center; }
  .seal { display: flex; flex-direction: column; align-items: center; justify-content: center; width: clamp(200px, 24vw, 270px); aspect-ratio: 1; margin: 0; border-radius: 50%; color: var(--blue); border: 6px solid currentColor; outline: 2.5px dashed currentColor; outline-offset: -18px; transform: rotate(-9deg); }
  .seal .sh { font-size: 40px; line-height: 1.2; }
  .seal b { font: 400 clamp(54px, 6.5vw, 74px)/1 var(--display); text-shadow: 3px 3px 0 var(--pink-ink); }
  .seal small { font: 700 15px/1.4 var(--text, inherit); margin-top: 6px; }

  /* ---- the address ---- */
  .api { padding-top: clamp(56px, 8vw, 110px); }
  .address { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; margin: 24px 0; padding: 16px 20px; border-radius: 14px 4px 14px 4px; background: var(--yellow-tint); }
  .address code { flex: 1 1 320px; background: none; padding: 0; font-size: clamp(14px, 1.7vw, 19px); overflow-wrap: anywhere; }
  .try { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); border-radius: 22px 8px 22px 8px; overflow: hidden; background: var(--sheet); }
  .code, .answer { padding: clamp(18px, 2.6vw, 28px); }
  .answer { background: var(--pink-tint); min-height: 330px; }
  .answer p { margin: 18px 0 0; }
  pre { margin: 0; overflow-x: auto; font-size: 14px; line-height: 1.65; }
  pre code { background: none; padding: 0; font-size: 14px; }
  .hit pre code { font-family: var(--mono), var(--shibo); }
  .code pre { white-space: pre-wrap; overflow-wrap: anywhere; }
  .hit pre { margin-top: 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
  .big { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; }
  .big .sh { font-size: 44px; line-height: 1.3; color: var(--blue); }
  .big b { font: 400 30px/1.2 var(--display); }
  @media (prefers-reduced-motion: no-preference) {
    .hit { animation: hit .45s var(--ease-spring) both; }
  }
  @keyframes hit { from { transform: translateY(14px) rotate(1deg); opacity: 0; } }
  .more { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px 48px; margin: 28px 0; }
  .more p { margin: 0; }
  .more ul { margin: 0; padding-left: 1.1em; }
  .more li { margin-bottom: .35em; }
  .more li a { font-weight: 700; }
  .more small { font: 500 12.5px var(--mono); color: var(--muted); white-space: nowrap; }

  @media (max-width: 820px) {
    .book-row, .deck-row, .try, .more, .fonts-head, .free-row { grid-template-columns: minmax(0, 1fr); }
    .faces li { grid-template-columns: minmax(0, 1fr) auto; }
    .spec { grid-column: 1 / -1; }
    .seal { width: 230px; }
    .seal small { font-size: 13.5px; }
  }
</style>
