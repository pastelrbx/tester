#!/usr/bin/env node
// Checks the Origins page (site/src/routes/origins/): every language has a place on the map, every
// word is counted, no circles overlap at any width, and source words line up with Ringa words correctly.
// Usage: python3 tools/build_site.py && node tools/test_origins.js
const fs = require('fs'), path = require('path');
const LIB = path.join(__dirname, '..', 'site', 'src', 'lib');
const read = (f) => JSON.parse(fs.readFileSync(path.join(LIB, 'generated', f), 'utf8'));

(async () => {
  const lib = (f) => import(path.join(LIB, f));
  const { PLACES, FAMILIES } = await lib('origins/places.js');
  const { origins } = await lib('origins/model.js');
  const { layout } = await lib('origins/layout.js');
  const { align, closest, forms, sounds } = await lib('origins/align.js');
  const { countWords } = await lib('count.js');
  const dict = read('lexicon.json'), rules = read('rules.json');
  let fails = 0;
  const fail = (msg) => { fails++; console.log('FAIL ' + msg); };

  // places
  for (const [code, l] of Object.entries(rules.languages)) {
    if (!PLACES[code]) fail(`${code} (${l.name}) is in data/languages.json but has no line in site/src/lib/origins/places.js`);
    else if (!FAMILIES[PLACES[code][0]]) fail(`${code}: unknown family ${PLACES[code][0]}`);
  }

  // counts: every entry is on the page, and each language's number matches the data
  const O = origins(dict);
  if (O.total !== rules.words) fail(`${O.total} words on the page, ${rules.words} in the dictionary`);
  for (const l of O.langs) {
    const want = countWords(dict.filter((e) => l.code in e.etymology)).words;
    if (l.words !== want) fail(`${l.code}: ${l.words} words on the page, ${want} in the dictionary`);
  }
  for (const e of O.byExtra.get('other') ?? []) console.log(`note: ${e.word} is shown under "No language listed" (its comment does not say international, invented or x + y)`);

  // map: circles stay inside and apart
  for (const width of [280, 335, 390, 520, 640, 900]) {
    const m = layout(O.langs, width), n = Object.entries(m.nodes);
    n.forEach(([a, p], i) => {
      if (p.x - p.r < 0 || p.x + p.r > m.W || p.y - p.r < 0 || p.y + p.r > m.H) fail(`map ${width}px: ${a} is outside`);
      for (const [b, q] of n.slice(i + 1)) if (Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r - 1) fail(`map ${width}px: ${a} and ${b} overlap`);
    });
  }

  // alignment: reading the steps back gives both words, for every source in the dictionary
  for (const e of dict) for (const [code, value] of Object.entries(e.etymology)) {
    if (code === 'comment') continue;
    const t = closest(value, e.word);
    if (!t) { fail(`${e.word}: no source word found in ${code} "${value}"`); continue; }
    if (t.steps.map((s) => s.to).join('') !== sounds(e.word).join('')) fail(`${e.word} < ${t.form}: the tiles do not spell the Ringa word`);
    if (t.steps.map((s) => s.from).join('') !== (t.form.normalize('NFC').toLowerCase().match(/\p{L}/gu) || []).join('')) fail(`${e.word} < ${t.form}: the tiles do not spell the source word`);
  }
  const show = (f, w) => align(f, w).steps.map((s) => ({ same: s.to, changed: `${s.from}>${s.to}`, added: `+${s.to}`, dropped: `-${s.from}` })[s.kind]).join(' ');
  for (const [f, w, want] of [
    ['kasteel', 'kasuteru', 'k a s +u t e l>r +u'],
    ['Schatten', 'shaten', 'sh a t e n'],
    ['Telefon', 'terefon', 't e l>r e f o n'],
    ['Teppich', 'tepi', 't e p i -c -h'],
  ]) if (show(f, w) !== want) fail(`${f} -> ${w}: ${show(f, w)}, expected ${want}`);
  if (forms('est\' "there is"').join() !== "est'" || forms('Henne/Huhn').join() !== 'Henne,Huhn') fail('forms() reads etymology values wrongly');

  if (fails) { console.log(`${fails} Origins check(s) failed`); process.exit(1); }
  console.log(`origins: ${O.total} words, ${O.langs.length} languages and families, map and letter tiles OK`);
})();
