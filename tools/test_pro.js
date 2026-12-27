#!/usr/bin/env node
// Checks the joke product page (/pro): its Ringa means what the page says it means, and its
// numbers are right. The jokes are only funny while the grammar in them is correct.
// Usage: python3 tools/build_translator.py && node tools/test_pro.js
const path = require('path');
const SITE = path.join(__dirname, '..', 'site', 'src', 'lib');
(async () => {
  const P = await import(path.join(SITE, 'pro', 'pitch.js'));
  const lex = require(path.join(SITE, 'generated', 'translator-lexicon.json'));
  const R = require('./translator_engine.js')(lex);
  let fails = 0;
  const eq = (what, got, want) => { if (got !== want) { fails++; console.log(`FAIL ${what}: ${got}, wanted ${want}`); } };

  for (const p of P.PROGRAMS) eq(p.ringa, R.ringaToEn(p.ringa).english, p.says);
  for (const [, w] of P.QUOTES) eq(`${w} is a word`, lex.some((e) => e.r === w), true);

  const letters = (s) => s.replace(/[^a-z]/gi, '').length, syllables = (s) => s.match(/[aeiou]/gi).length;
  const full = 'Apo obu mi su eda.', small = P.PROGRAMS.find((p) => p.file === 'minified');
  eq('how much smaller the casual sentence is', small.note.match(/(\d+)%/)[1], String(Math.round((1 - letters(small.ringa) / letters(full)) * 100)));
  eq('syllables per apple', P.benchmarks(1000).find((b) => /apple/.test(b.name)).ringa, syllables(full));

  let at = 0;
  for (const [a, b, what] of P.DAY) { eq(`the day has no gap before “${what}”`, a, at); at = b; }
  eq('the day ends at', at, 24);
  for (const part of P.STATEMENT.filter((_, i) => i % 2)) eq(`words for the blank “${part}”`, P.BLANKS[part]?.length > 1, true);

  if (fails) { console.log(`${fails} Ringa Pro check(s) failed`); process.exit(1); }
  console.log(`Ringa Pro: ${P.PROGRAMS.length} programs compile, uptime ${P.uptime().toFixed(1)}%`);
})();
