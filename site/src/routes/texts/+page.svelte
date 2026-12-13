<script>
  import { onMount } from 'svelte';
  import PageHead from '#lib/components/PageHead.svelte';
  import Gloss from '#lib/components/Gloss.svelte';
  import { convert } from '#lib/shibo.js';

  /* Each line: [Ringa, gloss (word:GLOSS|...), English]. Every word is in the dictionary. */
  const TEXTS = [
    { id: 'hello', title: 'First meeting', level: ['Beginner', ''], intro: 'Two people meet in the morning.', lines: [
      ['Hayo! Mogen gudo!', 'Hayo:hello|Mogen:morning|gudo:good', 'Hello! Good morning!'],
      ['Hayo! Verukon po!', 'Hayo:hello|Verukon:welcome|po:POLITE', 'Hello! Welcome!'],
      ['Ringa obu tu su tara kue?', 'Ringa:Ringa|obu:OBJ|tu:you|su:SUBJ|tara:speak|kue:Q', 'Do you speak Ringa?'],
      ['Ya! Ringa su reti.', 'Ya:yes|Ringa:Ringa|su:SUBJ|reti:easy', 'Yes! Ringa is easy.'],
      ['Padon, mi su nyukapi.', 'Padon:sorry|mi:I|su:SUBJ|nyukapi:NOT-understand', 'Sorry, I don\'t understand.'],
      ['Gurashi! Chao!', 'Gurashi:thanks|Chao:bye', 'Thanks! Bye!'],
    ]},
    { id: 'cafe', title: 'At the café', level: ['Beginner', ''], intro: 'Ordering is easy when the object comes first: you name what you want, then who wants it.', lines: [
      ['Hayo! Kafe o cha?', 'Hayo:hello|Kafe:coffee|o:or|cha:tea', 'Hello! Coffee or tea?'],
      ['Cha obu mi su vori dirinka po.', 'Cha:tea|obu:OBJ|mi:I|su:SUBJ|vori:want|dirinka:drink|po:POLITE', 'I would like to drink tea, please.'],
      ['Piza anka kue?', 'Piza:pizza|anka:also|kue:Q', 'Pizza too?'],
      ['Ya! Kafe su dure kue?', 'Ya:yes|Kafe:coffee|su:SUBJ|dure:expensive|kue:Q', 'Yes! Is coffee expensive?'],
      ['Nei, kafe su birigu.', 'Nei:no|kafe:coffee|su:SUBJ|birigu:cheap', 'No, coffee is cheap.'],
      ['Piza su gusuta ya?', 'Piza:pizza|su:SUBJ|gusuta:delicious|ya:RIGHT?', 'The pizza is delicious, right?'],
    ]},
    { id: 'cat', title: 'The cat and the bird', level: ['Intermediate', 'mid'], intro: 'A tiny story. Notice the place phrases at the start of the sentence, and how “is” is never needed.', lines: [
      ['In-hausu, kato suvato su esuta.', 'In-hausu:at-house|kato:cat|suvato:black|su:SUBJ|esuta:exist', 'In the house there is a black cat.'],
      ['Supura tabu, fogu su esuta.', 'Supura:above|tabu:table|fogu:bird|su:SUBJ|esuta:exist', 'On the table there is a bird.'],
      ['Fogu obu kato su veda.', 'Fogu:bird|obu:OBJ|kato:cat|su:SUBJ|veda:see', 'The cat sees the bird.'],
      ['Aba fogu su rapa!', 'Aba:but|fogu:bird|su:SUBJ|rapa:fast', 'But the bird is fast!'],
      ['Kato su torisuto. Kato su pura.', 'Kato:cat|su:SUBJ|torisuto:sad|Kato:cat|su:SUBJ|pura:cry', 'The cat is sad. The cat cries.'],
      ['Aben tema, fisu obu kato su eda.', 'Aben:evening|tema:TOPIC|fisu:fish|obu:OBJ|kato:cat|su:SUBJ|eda:eat', 'In the evening, the cat eats fish.'],
      ['Kato su gurado!', 'Kato:cat|su:SUBJ|gurado:happy', 'The cat is happy!'],
    ]},
    { id: 'graduation', title: 'Graduation text', level: ['After lesson 10', 'adv'], intro: 'The last text of the ten-lesson course. It uses every rule in the grammar.', lines: [
      ['Gesuta tema, in-kafe, piza obu mi su zoeda e cha obu furen su zodirinka.', 'Gesuta:yesterday|tema:TOPIC|in-kafe:at-café|piza:pizza|obu:OBJ|mi:I|su:SUBJ|zoeda:PAST-eat|e:and|cha:tea|obu:OBJ|furen:friend|su:SUBJ|zodirinka:PAST-drink', 'Yesterday at the café I ate pizza and my friend drank tea.'],
      ['Gusuta po ya!', 'Gusuta:delicious|po:POLITE|ya:RIGHT?', 'Tasty, right?'],
      ['Hoite tema, in-hausu, jukato su esuta.', 'Hoite:today|tema:TOPIC|in-hausu:at-house|jukato:PL-cat|su:SUBJ|esuta:exist', 'Today the cats are at home.'],
      ['Gesuta fisu obu zoeda dato kato suvato su pura ya?', 'Gesuta:yesterday|fisu:fish|obu:OBJ|zoeda:PAST-eat|dato:that|kato:cat|suvato:black|su:SUBJ|pura:cry|ya:RIGHT?', 'The black cat that ate the fish yesterday is crying, right?'],
      ['Dito su buku de furen.', 'Dito:this|su:SUBJ|buku:book|de:OF|furen:friend', 'This is my friend\'s book.'],
      ['Kato suvato su subu sutoru doma.', 'Kato:cat|suvato:black|su:SUBJ|subu:under|sutoru:chair|doma:sleep', 'The black cat sleeps under the chair.'],
      ['Venta! Imogen anka, kafe na mi su zikomen.', 'Venta:wait|Imogen:tomorrow|anka:also|kafe:café|na:TO|mi:I|su:SUBJ|zikomen:FUT-come', 'Wait! Tomorrow too, I\'ll come to the café.'],
      ['Gurashi, chao!', 'Gurashi:thanks|chao:bye', 'Thanks, bye!'],
    ]},
  ];

  const TOGGLES = [['gloss', 'Word-by-word gloss'], ['shibo', 'Shibo script'], ['hideEn', 'Hide English (tap to peek)']];
  let on = $state({ gloss: false, shibo: false, hideEn: false });
  let peek = $state({});
  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ringa-text-toggles') || '{}');
      on = { gloss: !!(saved.gloss ?? saved['show-gloss']), shibo: !!(saved.shibo ?? saved['show-shibo']), hideEn: !!(saved.hideEn ?? saved['hide-en']) };
    } catch {}
  });
  function toggle(k) {
    on[k] = !on[k];
    peek = {};
    try { localStorage.setItem('ringa-text-toggles', JSON.stringify(on)); } catch {}
  }
</script>

<svelte:head>
  <title>Read Ringa · sample texts · Ringa</title>
  <meta name="description" content="Short Ringa texts with word-by-word glosses, English translations and the Shibo spelling." />
</svelte:head>

<PageHead title="Read real Ringa" shibo="rese">
  Short texts, from first greetings to the course's graduation text. Turn on the word-by-word gloss to see how each sentence is built, switch on Shibo to read it in the native script, or hide the English and test yourself.
</PageHead>

<div class="wrap narrow">
  <div class="toggles" role="group" aria-label="Show">
    {#each TOGGLES as [k, label]}
      <button class="tg" aria-pressed={on[k]} onclick={() => toggle(k)}><span class="sw" aria-hidden="true"></span>{label}</button>
    {/each}
  </div>

  {#each TEXTS as t}
    <article class="text" id={t.id}>
      <header>
        <div><h2>{t.title}</h2><p class="muted">{t.intro}</p></div>
        <span class="level {t.level[1]}">{t.level[0]}</span>
      </header>
      {#each t.lines as [r, g, e], i}
        <div class="line" class:with-gloss={on.gloss} class:with-sh={on.shibo}>
          <div class="fold sh-fold"><div><p class="shibo sh" aria-hidden="true">{convert(r)}</p></div></div>
          <p class="ro">{r}</p>
          <div class="fold"><div><Gloss g={g} class="lg" /></div></div>
          {#if on.hideEn}
            <button class="en hidden" class:peek={peek[t.id + i]} onclick={() => (peek[t.id + i] = !peek[t.id + i])} aria-label={peek[t.id + i] ? e : 'Show the English'}><span>{e}</span></button>
          {:else}
            <p class="en">{e}</p>
          {/if}
        </div>
      {/each}
    </article>
  {/each}
</div>

<style>
  .toggles { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 28px; }
  .tg { display: inline-flex; align-items: center; gap: 10px; padding: 8px 16px 8px 10px; border: 2px solid var(--line); border-radius: 999px; background: transparent; font: 700 15px var(--text); cursor: pointer; transition: border-color .2s; }
  .tg:hover { border-color: var(--ink); }
  .sw { position: relative; width: 36px; height: 22px; border-radius: 999px; background: var(--faint); transition: background-color .25s; }
  .sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--ink); transition: transform .35s var(--ease-spring); }
  .tg[aria-pressed="true"] { border-color: var(--ink); }
  .tg[aria-pressed="true"] .sw { background: var(--green); }
  .tg[aria-pressed="true"] .sw::after { transform: translateX(14px); background: #fff; }

  .text { margin-bottom: clamp(30px, 5vw, 56px); padding: clamp(18px, 3vw, 32px); background: var(--sheet); border-radius: 20px 6px 20px 6px; scroll-margin-top: 20px; }
  .text:nth-child(odd) { border-radius: 6px 20px 6px 20px; }
  .text header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 14px; margin-bottom: 6px; border-bottom: 3px solid var(--ink); }
  .text h2 { margin-bottom: .2em; }
  .text header p { margin: 0; }
  .level { flex: none; padding: 4px 12px; border-radius: 999px; font: 700 13px var(--text); background: var(--green); color: #fff; transform: rotate(3deg); }
  .level.mid { background: var(--yellow); color: var(--on-yellow); }
  .level.adv { background: var(--pink-ink); color: #1d1a3a; }
  .line { padding: 14px 0; border-bottom: 2px dashed var(--line); }
  .line:last-child { border-bottom: 0; }
  .ro { margin: 0; font-size: 19px; font-weight: 700; }
  .en { margin: 2px 0 0; color: var(--muted); }

  /* the gloss and the Shibo line unfold (grid rows 0fr -> 1fr animates the real height) */
  .fold { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .45s var(--ease-out); }
  .fold > div { overflow: hidden; }
  .line.with-gloss .fold:not(.sh-fold), .line.with-sh .sh-fold { grid-template-rows: 1fr; }
  .line :global(.lg) { padding: 8px 0 4px; }
  .line :global(.lg > span) { opacity: 0; transform: translateY(-6px); transition: opacity .3s, transform .4s var(--ease-spring); transition-delay: calc(var(--i) * 25ms); }
  .line.with-gloss :global(.lg > span) { opacity: 1; transform: none; }
  .shibo { margin: 0; padding-bottom: 4px; font-size: clamp(30px, 3.6vw, 40px); line-height: 1.45; color: var(--blue); overflow-wrap: anywhere; clip-path: inset(0 100% 0 0); transition: clip-path .8s var(--ease-out) .1s; }
  .line.with-sh .shibo { clip-path: inset(-.2em -.2em -.2em 0); }

  .en.hidden { display: block; margin-top: 4px; padding: 2px 0; border: 0; background: none; font: inherit; color: var(--muted); text-align: left; cursor: pointer; }
  .en.hidden span { filter: blur(6px); transition: filter .35s; background: var(--faint); border-radius: 6px; }
  .en.hidden:hover span, .en.hidden.peek span, .en.hidden:focus-visible span { filter: none; background: none; }
  @media (max-width: 560px) { .text header { flex-direction: column; } }
</style>
