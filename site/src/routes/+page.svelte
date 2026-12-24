<script>
  import { link } from '#lib/site.js';
  import { convert } from '#lib/shibo.js';
  import Sh from '#lib/components/Sh.svelte';
  import SentenceMachine from '#lib/components/SentenceMachine.svelte';
  import WordOfDay from '#lib/components/WordOfDay.svelte';

  let { data } = $props();

  const INDEX = [
    ['/learn', 'Learn', 'apuna', 'Short lessons from your first hello to whole stories, with sentences to build and words to review.'],
    ['/dictionary', 'Dictionary', 'buku', 'Every word, where it comes from, and how it looks in Shibo. Search in English, Ringa or Shibo.'],
    ['/translator', 'Translator', 'tara', 'English in, Ringa out, and back again, with a word-by-word breakdown.'],
    ['/script', 'Shibo script', 'shibo', 'The shape is the sound: 4 heads, 4 changes and 5 endings spell all 137 signs.'],
    ['/texts', 'Texts', 'rese', 'Stories, dialogues, poems, a lullaby and a recipe, from easy to hard.'],
    ['/games', 'Games', 'supiru', 'A new word to guess every day, and a one-minute race through the script.'],
    ['/playground', 'Sentence playground', 'baue', 'Build a sentence from blocks, move the parts around, and see and hear what each change does.'],
    ['/name', 'Your name in Shibo', 'noma', 'Type your name, hear how Ringa says it, and keep it as a picture.'],
    ['/write', 'Write by hand', 'shibo', 'Draw Shibo with a finger or a mouse. The page reads it and shows you the strokes.'],
    ['/origins', 'Word origins', 'voruto', 'A map of the languages behind the words, and how many of them you already know.'],
    ['/downloads', 'Downloads', 'taku', 'A phrasebook to print, flashcards, the Shibo fonts and the whole dictionary as data.'],
    ['/suggest', 'Suggest a word', 'nova', 'Missing a word? The page checks your idea and files it for review.'],
  ];

  const HELLO = [['Hayo!', 'hello'], ['Mogen gudo!', 'good morning'], ['Gurashi!', 'thanks'], ['Padon!', 'sorry, excuse me'], ['Ya', 'yes'], ['Chao!', 'bye']];
  let flipped = $state(HELLO.map(() => false));
</script>

<svelte:head>
  <title>Ringa · a small language that sounds like Japanese and belongs to everyone</title>
  <meta name="description" content="Ringa is a constructed language: Japanese-style sounds, international words, about 45 small grammar rules, and its own brush script, Shibo." />
</svelte:head>

<section class="hero">
  <div class="wrap grid">
    <div class="intro">
      <h1 class="title"><span class="print">Ringa</span><span class="ghost sh brush" aria-hidden="true" data-deco>{convert('ringa')}</span></h1>
      <p class="lede">A small made-up language. It sounds like Japanese, but its words come from all over the world, so you already half-know them: <span class="hl">vata</span> is water, <span class="hl">buku</span> is book, <span class="hl">muzika</span> is music.</p>
      <div class="cta">
        <a class="btn" href={link('/learn/sounds')}>Start lesson 1</a>
        <a class="more" href={link('/dictionary')}>or browse the dictionary →</a>
      </div>
      <p class="facts"><b>{data.words}</b> words, 115 syllables, about 45 small grammar rules, nothing that conjugates, and not a single word borrowed from Japanese. Written in its own brush script, Shibo.</p>
    </div>
    <SentenceMachine />
  </div>
</section>

<WordOfDay />

<section class="band">
  <div class="wrap">
    <h2 class="sec">What's in here</h2>
    <ol class="index">
      {#each INDEX as [href, title, sh, text], i}
        <li>
          <a href={link(href)}>
            <span class="no">{String(i + 1).padStart(2, '0')}</span>
            <span class="t">{title}</span>
            <span class="d">{text}</span>
            <Sh text={sh} class="g" />
          </a>
        </li>
      {/each}
    </ol>
  </div>
</section>

<section class="band">
  <div class="wrap rules-grid">
    <div class="rules-head">
      <h2 class="sec">The whole grammar in five rules</h2>
      <p class="muted">Every noun carries a small tag saying what it does. That is why Ringa can put the object first and still never be confusing.</p>
    </div>
    <ol class="rules">
      <li><h3>Object, then subject, then verb</h3><p><b>Apo obu mi su eda.</b> “I eat an apple.” Word for word: <i>apple, I, eat</i>.</p></li>
      <li><h3>Particles tag every noun</h3><p><b class="r">su</b> marks who does it, <b class="r">obu</b> what it is done to, <b class="r">tema</b> what we are talking about, <b class="r">de</b> means “of”. Ten particles in all.</p></li>
      <li><h3>Four prefixes do all the bending</h3><p><b class="x">zo-</b> past, <b class="x">zi-</b> future, <b class="x">nyu-</b> not, <b class="x">ju-</b> plural. <b>nyuzoveda</b> is “did not see”. Verbs never change.</p></li>
      <li><h3>Adjectives follow the noun</h3><p><b>kato suvato</b> “black cat”. Numbers go first: <b>tiri kato suvato</b> “three black cats”.</p></li>
      <li><h3>Prepositions go first too</h3><p><b>in-hausu</b> “at home”, <b>poru tu</b> “for you”, <b>subu tabu</b> “under the table”.</p></li>
    </ol>
  </div>
</section>

<section class="band roots-band">
  <div class="wrap">
    <h2 class="sec">Roots you already know</h2>
    <p class="muted intro-p">Each word starts as an international root and goes through Ringa's sound filter: <i>l</i> becomes <i>r</i>, consonant clusters get a vowel, and words stay short.</p>
    <ul class="roots">
      {#each data.roots as e}
        <li>
          <span class="w">{e.word}</span>
          <Sh text={e.word} class="g" />
          <span class="m">{e.meaning}</span>
          <span class="e">{@html e.etym}</span>
        </li>
      {/each}
    </ul>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2 class="sec">Your first six words</h2>
    <p class="muted intro-p">Read the Shibo, guess, then tap the card to check.</p>
    <div class="flash">
      {#each HELLO as [r, t], i}
        <button class="fc" class:on={flipped[i]} aria-pressed={flipped[i]} aria-label="Flashcard: {r}" onclick={() => (flipped[i] = !flipped[i])} style="--tilt:{[-1.5, 1, -.5, 1.5, -1, .5][i]}deg">
          <span class="in">
            <span class="face front" data-flipside={flipped[i] || undefined}><span class="sh">{convert(r)}</span><small>tap to flip</small></span>
            <span class="face back" data-flipside={!flipped[i] || undefined}><b>{r}</b><span>{t}</span></span>
          </span>
        </button>
      {/each}
    </div>
    <p class="after"><a class="btn pink" href={link('/learn')}>Take the course</a></p>
  </div>
</section>

<style>
  .hero { padding: clamp(28px, 5vw, 64px) 0 clamp(36px, 5vw, 70px); }
  .grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: center; }
  .title { display: flex; flex-wrap: wrap; align-items: flex-end; margin: 0 0 .3em; font-size: clamp(76px, 15vw, 170px); line-height: .95; }
  .title .print { position: relative; z-index: 1; }
  /* the Shibo spelling printed in blue under the black plate, overlapping on purpose */
  .ghost { position: relative; z-index: 2; margin: 0 0 .05em -.12em; font-size: .5em; line-height: 1; color: var(--blue); mix-blend-mode: var(--overprint); pointer-events: none; white-space: nowrap; }
  .lede { font-size: clamp(18px, 1.8vw, 21px); max-width: 34ch; }
  .cta { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 22px; margin: 26px 0 22px; }
  .more { font-weight: 700; color: var(--ink); }
  .facts { font-size: 15px; color: var(--muted); max-width: 46ch; margin: 0; }
  .facts b { color: var(--ink); font-family: var(--mono); }

  .band { padding: clamp(36px, 6vw, 80px) 0; }
  .sec { margin-bottom: .5em; }
  .intro-p { max-width: 60ch; margin-bottom: 26px; }

  /* the contents page of a zine, not a card grid */
  .index { list-style: none; margin: 18px 0 0; padding: 0; border-top: 3px solid var(--ink); }
  .index li { border-bottom: 2px dashed var(--line); }
  .index a { position: relative; isolation: isolate; display: grid; grid-template-columns: 3.2em minmax(0, 15rem) minmax(0, 1fr) auto; gap: 4px 20px; align-items: center; padding: 18px 8px; color: var(--ink); text-decoration: none; overflow: hidden; }
  .index a::before { content: ""; position: absolute; inset: 0; z-index: -1; background: var(--blue-tint); transform: scaleX(0); transform-origin: left; transition: transform .45s var(--ease-out); }
  .index a:hover::before, .index a:focus-visible::before { transform: scaleX(1); }
  .no { font: 500 14px var(--mono); color: var(--muted); }
  .t { font: 400 clamp(24px, 3vw, 34px)/1.1 var(--display); transition: transform .35s var(--ease-spring); }
  .index a:hover .t { transform: translateX(8px); }
  .d { color: var(--muted); font-size: 15.5px; }
  .index :global(.g) { font-size: 44px; line-height: 1; color: var(--blue); transition: transform .5s var(--ease-spring); }
  .index a:hover :global(.g) { transform: rotate(-8deg) scale(1.15); }

  .rules-grid { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: 32px clamp(32px, 5vw, 72px); align-items: start; }
  .rules-head { position: sticky; top: 24px; }
  .rules { list-style: none; counter-reset: r; margin: 0; padding: 0; display: grid; gap: 26px; }
  .rules li { counter-increment: r; position: relative; padding-left: 64px; }
  .rules li::before { content: counter(r); position: absolute; left: 0; top: -4px; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 50%; background: var(--pink-ink); color: #1d1a3a; font: 400 22px/1 var(--display); transform: rotate(-8deg); }
  .rules li:nth-child(even)::before { background: var(--yellow); transform: rotate(6deg); }
  .rules li:nth-child(3)::before { background: var(--blue); color: #fff; }
  .rules h3 { margin-bottom: .3em; }
  .rules p { margin: 0; color: var(--muted); }
  .rules p b { color: var(--ink); }
  .rules p b.r { color: var(--pink); }
  .rules p b.x { color: var(--blue); }

  .roots-band { background: var(--ink); color: var(--paper); }
  .roots-band .muted { color: color-mix(in srgb, var(--paper) 70%, var(--ink)); }
  .roots { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 0 28px; }
  .roots li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 12px; padding: 14px 0; border-top: 2px dashed color-mix(in srgb, var(--paper) 28%, var(--ink)); }
  .roots .w { font: 400 26px/1.2 var(--display); color: var(--yellow-on-ink); }
  .roots :global(.g) { grid-row: span 3; font-size: 40px; line-height: 1.1; color: color-mix(in srgb, var(--blue) 40%, var(--paper)); text-align: right; }
  .roots .m { font-weight: 700; }
  .roots .e { font-size: 14px; color: color-mix(in srgb, var(--paper) 66%, var(--ink)); }

  .flash { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr)); gap: 18px; }
  .fc { height: 170px; padding: 0; border: 0; background: none; cursor: pointer; perspective: 900px; transform: rotate(var(--tilt)); transition: transform .3s var(--ease-spring); }
  .fc:hover { transform: rotate(0) translateY(-4px); }
  .fc .in { position: relative; display: block; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .6s var(--ease-spring); }
  .fc.on .in { transform: rotateY(180deg); }
  .face { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; border-radius: 10px; backface-visibility: hidden; -webkit-backface-visibility: hidden; padding: 10px; }
  .front { background: var(--sheet); background-image: linear-gradient(transparent 31px, var(--faint) 32px); background-size: 100% 32px; }
  .front .sh { font-size: 46px; line-height: 1.2; color: var(--blue); }
  .front small { color: var(--muted); font: 500 12px var(--mono); }
  .back { background: var(--yellow); color: var(--on-yellow); transform: rotateY(180deg); }
  .back b { font: 400 26px/1.1 var(--display); }
  .after { margin: 34px 0 0; }

  @media (max-width: 900px) {
    .grid, .rules-grid { grid-template-columns: minmax(0, 1fr); }
    .rules-head { position: static; }
  }
  @media (max-width: 700px) {
    .index a { grid-template-columns: 2.4em minmax(0, 1fr) auto; }
    .index .d { grid-column: 2 / 3; }
    .index :global(.g) { grid-column: 3; grid-row: 1 / span 2; font-size: 36px; }
  }
</style>
