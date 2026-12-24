#!/usr/bin/env node
// Checks the word pages of the built site and the word of the day. npm run build runs it at the end.
// Usage: (cd site && npm run build) && node tools/test_words.js
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'site'), BUILD = path.join(SITE, 'build'), GEN = path.join(SITE, 'src', 'lib', 'generated');
const read = (f) => JSON.parse(fs.readFileSync(path.join(GEN, f), 'utf8'));

(async () => {
  let fails = 0;
  const fail = (m) => { fails++; console.log('FAIL ' + m); };
  const lex = read('lexicon.json');
  const pages = Object.assign({}, ...fs.readdirSync(path.join(GEN, 'words')).map((f) => read('words/' + f)));
  const names = [...new Set(lex.map((e) => e.word))];

  // every dictionary word has a page with all its meanings, and a preview picture
  const text = (html) => html.replace(/<!--.*?-->|<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  for (const w of names) {
    const page = path.join(BUILD, 'word', w + '.html');
    if (!pages[w] || !fs.existsSync(page)) { fail(`${w} has no page`); continue; }
    const html = fs.readFileSync(page, 'utf8'), body = text(html);
    for (const e of lex.filter((x) => x.word === w)) if (!body.includes(text(e.meaning))) fail(`/word/${w} does not show “${text(e.meaning)}”`);
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? '';
    if (!/^https:\/\//.test(image) || !image.endsWith(`/word-cards/${w}.png`)) fail(`/word/${w} names the preview picture “${image}”`);
    if (!fs.existsSync(path.join(BUILD, 'word-cards', w + '.png'))) fail(`${w} has no preview picture`);
  }

  // examples really use the word, and lists only name words that exist
  for (const [w, p] of Object.entries(pages)) {
    const bare = w.replace(/^-|-$/g, '');
    for (const ex of p.ex) {
      if (!ex.r.includes(ex.t) || !ex.t.toLowerCase().includes(bare)) fail(`/word/${w}: “${ex.r}” does not use it`);
      for (const to of Object.values(ex.l ?? {})) if (to && !pages[to]) fail(`/word/${w}: an example links to ${to}, which is not a word`);
    }
    for (const k of ['set', 'root', 'near', 'mix']) for (const [x] of p[k] ?? []) if (!pages[x] || x === w) fail(`/word/${w}: ${k} lists ${x}`);
  }

  // the word of the day
  const { wordsUntil, dayNumber } = await import(path.join(SITE, 'src', 'lib', 'word-of-day.js'));
  const daily = read('daily.json');
  const days = wordsUntil(daily, 800);
  if (days.slice(0, 100).join() !== wordsUntil(daily, 100).join()) fail('earlier days change as time goes on');
  const rest = Math.min(365, Math.floor(daily.length * 0.7));
  days.forEach((w, i) => { if (days.slice(Math.max(0, i - rest), i).includes(w)) fail(`${w} comes back too soon, on day ${i + 1}`); });
  // three new dictionary words may take a few days over, not reshuffle the calendar
  const moved = wordsUntil([...daily, 'nova-a', 'nova-b', 'nova-c'], 200).filter((w, i) => w !== days[i]).length;
  if (moved > 20) fail(`three new words change ${moved} of 200 days`);
  if (dayNumber(new Date(2026, 11, 1)) !== 1 || dayNumber(new Date(2027, 0, 1, 23, 59)) !== 32) fail('dayNumber() counts wrong');
  const off = /vulgar|slang|casual|\bsex|testicle|penis|vagina/i;
  for (const w of daily) for (const e of lex.filter((x) => x.word === w)) {
    if (off.test(e.meaning) || /gender|sex/i.test([e.section, ...(e.also ?? [])].join())) fail(`${w} (${e.meaning}) may not be a word of the day`);
  }

  if (fails) { console.log(`${fails} word page check(s) failed`); process.exit(1); }
  const shown = Object.values(pages).filter((p) => p.ex.length).length;
  console.log(`words: ${names.length} pages with preview pictures, ${shown} with example sentences, ${daily.length} words of the day`);
})();
