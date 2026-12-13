#!/usr/bin/env node
// Checks that every page of the site shows the same number of Ringa words: the home page and
// the Dictionary page (generated lexicon.json), the translator (translator-lexicon.json and its
// engine) and the docs' {{words}} (rules.json "words", from tools/ringa_data.py count()).
// They all count with site/src/lib/count.js; this test makes sure the data they count agrees.
// Usage: python3 tools/build_site.py && python3 tools/build_translator.py && node tools/test_counts.js
const fs = require('fs'), path = require('path');
const GEN = path.join(__dirname, '..', 'site', 'src', 'lib', 'generated');
const SRC = path.join(__dirname, '..', 'site', 'src');
const read = (f) => JSON.parse(fs.readFileSync(path.join(GEN, f), 'utf8'));

(async () => {
  const { countWords, isAffix } = await import(path.join(SRC, 'lib', 'count.js'));
  const dict = read('lexicon.json'), trans = read('translator-lexicon.json'), rules = read('rules.json');
  const R = require('./translator_engine.js')(trans);
  let fails = 0;
  const eq = (what, a, b) => { if (a !== b) { fails++; console.log(`FAIL ${what}: ${a} != ${b}`); } };

  const n = countWords(dict).words;
  eq('Dictionary/home page words vs tools/ringa_data.py count()', n, rules.words);
  eq('translator words vs Dictionary words', countWords(trans).words, n);
  eq('translator engine size vs Dictionary words', R.size, n);

  // the same words, not just the same number
  const dw = new Set(dict.filter((e) => !isAffix(e.word)).map((e) => e.word));
  const tw = new Set(trans.map((e) => e.r));
  for (const w of dw) if (!tw.has(w)) { fails++; console.log(`FAIL ${w}: in the Dictionary, not in the translator`); }
  for (const w of tw) if (!dw.has(w)) { fails++; console.log(`FAIL ${w}: in the translator, not in the Dictionary`); }

  // no page may write a word count by hand
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? (f.name === 'generated' ? [] : walk(path.join(d, f.name))) : [path.join(d, f.name)]);
  for (const f of walk(SRC).filter((f) => /\.(svelte|js)$/.test(f))) {
    const m = fs.readFileSync(f, 'utf8').match(/\b\d[\d,]{2,}\s+(core\s+)?words\b/);
    if (m) { fails++; console.log(`FAIL ${path.relative(SRC, f)}: hard-coded "${m[0]}"; use countWords() from #lib/count.js`); }
  }

  if (fails) { console.log(`${fails} count check(s) failed`); process.exit(1); }
  console.log(`counts: ${n} words on every page (home, Dictionary, translator, docs)`);
})();
