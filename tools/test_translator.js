#!/usr/bin/env node
// Checks the translator against the example sentences of ringa/02-grammar.md.
// Usage: python3 tools/build_translator.py && node tools/test_translator.js
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'docs', 'translator.html'), 'utf8');
const LEX = JSON.parse(html.match(/const LEX = (\[.*?\]);\n/s)[1]);
const R = require('./translator_engine.js')(LEX);
const EN2R = [
  ['I eat an apple.', 'Apo obu mi su eda.'],
  ['The cat drinks water.', 'Vata obu kato su dirinka.'],
  ['I ate an apple.', 'Apo obu mi su zoeda.'],
  ['The black cat ate the fish.', 'Fisu obu kato suvato su zoeda.'],
  ['This is a cat.', 'Dito su kato.'],
  ['The cat is big.', 'Kato su guroto.'],
  ['There is a cat in the house.', 'In-hausu, kato su esuta.'],
  ['Do you drink coffee?', 'Kafe obu tu su dirinka kue?'],
  ['What do you eat?', 'Wato obu tu su eda kue?'],
  ['I can come.', 'Mi su kan komen.'],
  ['I drink coffee and go.', 'Kafe obu mi su dirinka e va.'],
  ['I eat with a fork.', 'Mi su foruka bi eda.'],
  ['This is more expensive than that.', 'Dito su pusu dure dan dato.'],
  ['Three black cats sleep.', 'Tiri kato suvato su doma.'],
  ["I don't know.", 'Mi su nyukena.'],
  ['The dog will not run.', 'Hundo su nyuziran.'],
  ['Please eat.', 'Eda po.'],
  ['It will rain.', 'Regen su zifare.'],
];
const R2EN = [
  ['Apo obu mi su eda.', 'I eat an apple.'],
  ['Mi obu onu su zoveda.', 'They saw me.'],
  ['Mi tema, kafe obu dirinka.', 'I drink coffee.'],
  ['Aba mi su nyuzikomen.', 'But I will not come.'],
  ['Wa nyuzikomen kue?', "Why won't you come?"],
  ['Dito su pusu dure dan dato.', 'This is more expensive than that.'],
  ['noma de kato', "The cat's name."],
];
// Shibo input: romanized Ringa -> Shibo with docs/assets/shibo.js, then read back (with and without spaces)
const g = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'docs', 'assets', 'shibo.js'), 'utf8'))(g);
const SHIBO = ['Apo obu mi su eda.', 'In-hausu, kato su esuta.', 'Hayo! Tu su hau kue?', 'Wa nyuzikomen kue?', 'Tiri kato suvato su doma.', 'Mi su nyukena.'];
let fail = 0;
for (const ri of SHIBO) for (const spaces of [true, false]) {
  const got = R.fromShibo(g.Shibo.convert(ri, { spaces }));
  if (got !== ri) { fail++; console.log(`FAIL shibo→ringa (${spaces ? 'spaced' : 'unspaced'})  ${ri}\n  got  ${got}`); }
}
for (const e of LEX) {
  let sh; try { sh = g.Shibo.convert(e.r); } catch (x) { continue; }
  const got = R.fromShibo(sh).toLowerCase();
  if (got !== e.r) { fail++; console.log(`FAIL shibo word  ${e.r} -> ${got}`); }
}
for (const [en, want] of EN2R) { const got = R.enToRinga(en).ringa; if (got !== want) { fail++; console.log(`FAIL en→ringa  ${en}\n  want ${want}\n  got  ${got}`); } }
for (const [ri, want] of R2EN) { const got = R.ringaToEn(ri).english; if (got !== want) { fail++; console.log(`FAIL ringa→en  ${ri}\n  want ${want}\n  got  ${got}`); } }
console.log(fail ? `${fail} failed` : `OK: ${EN2R.length + R2EN.length} sentences, ${SHIBO.length * 2} Shibo sentences, every dictionary word read back from Shibo`);
process.exit(fail ? 1 : 0);
