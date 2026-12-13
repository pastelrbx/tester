#!/usr/bin/env node
// Checks the translator against the example sentences of ringa/02-grammar.md.
// Usage: python3 tools/build_translator.py && node tools/test_translator.js
const fs = require('fs'), path = require('path');
const LEX = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site', 'src', 'lib', 'generated', 'translator-lexicon.json'), 'utf8'));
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
  ['This is more expensive than that.', 'Dito su mera dure dan dato.'],
  ['Three black cats sleep.', 'Tiri kato suvato su doma.'],
  ["I don't know.", 'Mi su nyukena.'],
  ['The dog will not run.', 'Hundo su nyuziran.'],
  ['Please eat.', 'Eda po.'],
  ['It will rain.', 'Regen su zifare.'],
  ['The cat is not big.', 'Kato su nyuguroto.'],
  ['The cat was big.', 'Kato su zoguroto.'],
  ['This is not a cat.', 'Dito su nyukato.'],
  ['The cat is wet.', 'Kato su nate.'],
  ['I need help.', 'Herupu obu mi su nodi.'],
  ['I write a letter.', 'Burefu obu mi su shibo.'],
  ['The child goes to school.', 'Kindu su shure na va.'],
  ['All cats sleep.', 'Aro kato su doma.'],
  // negation together with tense (nyu- + zo-/zi-)
  ["I didn't see.", 'Mi su nyuzoveda.'],
  ["Didn't see.", 'Nyuzoveda.'],
  ["I won't see the cat.", 'Kato obu mi su nyuziveda.'],
  ["I haven't seen it.", 'Eto obu mi su nyuzoveda.'],
  ["She hasn't eaten.", 'Ona su nyuzoeda.'],
  ["The cats didn't sleep.", 'Jukato su nyuzodoma.'],
  ["The cats weren't big.", 'Jukato su nyuzoguroto.'],
  ["I couldn't come.", 'Mi su nyuzokan komen.'],
  ["There won't be a cat in the house.", 'In-hausu, kato su nyuziesuta.'],
  // adjective ending -ji (grammar §6.2): whole noun + ji
  ['I like anal sex.', 'Sekusu anusoji obu mi su mage.'],
  ['I like anusic sex.', 'Sekusu anusoji obu mi su mage.'],
  ['The musical child sings.', 'Kindu muzikaji su singa.'],
  ['The wooden table is big.', 'Tabu houtoji su guroto.'],
  ['The solar wind is hot.', 'Vindo soruji su heisu.'],
  ['This is natural.', 'Dito su naturaji.'],
  ['This is not natural.', 'Dito su nyunaturaji.'],
  ['This was not natural.', 'Dito su nyuzonaturaji.'],
];
const R2EN = [
  ['Apo obu mi su eda.', 'I eat an apple.'],
  ['Mi obu onu su zoveda.', 'They saw me.'],
  ['Mi tema, kafe obu dirinka.', 'I drink coffee.'],
  ['Aba mi su nyuzikomen.', 'But I will not come.'],
  ['Wa nyuzikomen kue?', "Why won't you come?"],
  ['Dito su mera dure dan dato.', 'This is more expensive than that.'],
  ['noma de kato', "The cat's name."],
  ['Kato su nyuguroto.', 'The cat is not big.'],
  ['Kato su nyuzonate.', 'The cat was not wet.'],
  ['Herupu obu mi su nodi.', 'I need help.'],
  // flexible order (grammar §1.2): the verb is the word with no particle
  ['Mi su apo obu eda.', 'I eat an apple.'],
  ['Mi su eda apo obu.', 'I eat an apple.'],
  ['Eda mi su apo obu.', 'I eat an apple.'],
  // casual speech without su/obu (grammar §1.5): bare nouns read in OSV order
  ['Apo mi eda.', 'I eat an apple.'],
  ['Vata kato dirinka.', 'The cat drinks water.'],
  ['Kato doma.', 'The cat sleeps.'],
  ['Kafe tu dirinka kue?', 'Do you drink coffee?'],
  ['Fisu kato zoeda.', 'The cat ate a fish.'],
  ['Kato suvato fisu zoeda.', 'The fish ate a black cat.'],
  ['Mi su apo eda.', 'I eat an apple.'],
  ['Apo obu eda.', 'Eat an apple.'],
  ['Mi tema, kafe dirinka.', 'I drink coffee.'],
  // no subject: only a bare present verb is a command; with zo-/zi- it is a statement
  ['Nyuzoveda.', "Didn't see."],
  ['Nyuziveda.', "Won't see."],
  ['Zoveda.', 'Saw.'],
  ['Nyuveda.', "Don't see."],
  ['Apo obu nyuzoeda.', "Didn't eat an apple."],
  ['Nyuzokan komen.', "Couldn't come."],
  ['Nyuzikan komen.', "Won't be able to come."],
  ['Kan nyuzokomen.', "Couldn't come."],
  ['Nyuzoveda po.', "Didn't see."],
  ['Nyuzoveda kue?', "Didn't you see?"],
  // plural and be with negation + tense
  ['Jukato su nyuzodoma.', 'Cats did not sleep.'],
  ['Jukato su nyuziguroto.', 'Cats will not be big.'],
  ['Mi su nyuzoesuta.', 'I was not.'],
  ['Kato su nyuziesuta.', 'The cat will not be.'],
  ['In-hausu, kato su nyuziesuta.', 'There will be no cat at home.'],
  // adjective ending -ji (grammar §6.2)
  ['Sekusu anusoji obu mi su mage.', 'I like anal sex.'],
  ['Sekusu munji obu mi su mage.', 'I like oral sex.'],
  ['Tabu houtoji su guroto.', 'The wooden table is big.'],
  ['Dito su naturaji.', 'This is natural.'],
  ['Dito su nyunaturaji.', 'This is not natural.'],
  ['Kato su zomuzikaji.', 'The cat was musical.'],
  ['Fesuta famiyaji su gudo.', 'The family party is good.'],
  ['Dito su kinduji.', 'This is child-related.'],
  ['Sekusu anusoji mi mage.', 'I like anal sex.'],
];
let fail = 0;
// every grammar word the engine knows must be in the dictionary (data/lexicon/)
for (const w of Object.keys(R.FUNC)) if (!LEX.some(e => e.r === w)) { fail++; console.log(`FAIL engine grammar word ${w} is not in data/lexicon/`); }
for (const [en, want] of EN2R) { const got = R.enToRinga(en).ringa; if (got !== want) { fail++; console.log(`FAIL en→ringa  ${en}\n  want ${want}\n  got  ${got}`); } }
for (const [ri, want] of R2EN) { const got = R.ringaToEn(ri).english; if (got !== want) { fail++; console.log(`FAIL ringa→en  ${ri}\n  want ${want}\n  got  ${got}`); } }
console.log(fail ? `${fail} failed` : `OK: ${EN2R.length + R2EN.length} sentences`);
process.exit(fail ? 1 : 0);
