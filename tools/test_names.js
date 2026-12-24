#!/usr/bin/env node
// Tests the name page (site/src/lib/names/): how names are adapted to Ringa, and that whatever
// is typed always comes out as legal Ringa that the Shibo converter can write and read back.
// Usage: node tools/test_names.js
const path = require('path');
const LIB = path.join(__dirname, '..', 'site', 'src', 'lib');

const CASES = `
  Mark=Maruku Alexander=Arekusanda Christopher=Kurisutofa Charlotte=Sharoto Michael=Maikeru George=Joruju
  Siobhán=Shivon Hunter=Hanta Knight=Naito Blue=Buru Smith=Sumito O'Brien=Oburaian
  Bjørn=Biorun Åse=Ose Søren=Soren Kjersti=Shesuti Sigurðardóttir=Sigurudarudotiru Müller=Mureru
  Chloé=Kuroe François=Furansua José=Hose Jorge=Horuhe Juan=Huan João=Joan Giuseppe=Juzeppe
  Łukasz=Wukashu Dvořák=Dovorujaku Şeyma=Sheima Nguyễn=Nuen Priya=Puriya Tanaka=Tanaka
  Михаил=Mihairu Юрий=Yuri Γιώργος=Yorugosu 지민=Jimin さくら=Sakura けんいち=Ken'ichi
`.trim().split(/\s+/).map((c) => c.split('='));

const HELD = [['Mark', 'Maruk'], ['Robert', 'Robat'], ['Anna', 'Ana'], ['John', 'Jon']];
const SHORT = [['Alexander', 'Areku'], ['Christopher', 'Kurisu'], ['Elizabeth', 'Eriza'], ['Benjamin', 'Benja'], ['Mark', null]];
const LETTERS = [...'aabcdeefghiijklmnoopqrstuuvwxyzáàâäãåæçéèêëíîïñóôöøœúüßłśżšžřğış'];

(async () => {
  const { adapt, readings, shorten } = await import(path.join(LIB, 'names', 'adapt.js'));
  const { READINGS } = await import(path.join(LIB, 'names', 'rules.js'));
  const { KNOWN } = await import(path.join(LIB, 'names', 'known.js'));
  const { default: S } = await import(path.join(LIB, 'shibo.js'));
  let fails = 0, legal = 0;
  const eq = (what, got, want) => { if (got !== want) { fails++; console.log(`FAIL ${what}: ${got}, expected ${want}`); } };

  for (const [name, want] of CASES) eq(name, adapt(name).text, want);
  for (const [name, want] of HELD) eq(`${name}, cut short`, adapt(name, { clip: true }).text, want);
  for (const [name, want] of SHORT) eq(`${name}, short form`, shorten(adapt(name)), want);
  eq('two words', adapt('Anne-Marie  Berg').words.length, 3);
  eq('a script that is not read', adapt('محمد').unread.length, 1);
  eq('nothing to read', adapt(' 42 !').text, '');
  if (!readings('George').some((r) => r.text === 'Horuhe' || r.text === 'Heoruhe')) { fails++; console.log('FAIL George has no Spanish reading'); }

  // legal, one unit per sign, and the same word when read back from Shibo
  function check(name, opts) {
    const r = adapt(name, opts), word = r.text.toLowerCase();
    try {
      const signs = S.units(word);
      const n = r.words.reduce((a, w) => a + w.units.length, 0);
      if (signs.filter((u) => u.l).length !== n) throw `${n} beats, but other signs`;
      if (S.toLatin(signs.map((u) => u.s).join('')) !== word) throw 'reads back differently';
      legal++;
    } catch (e) { if (fails++ < 20) console.log(`FAIL ${name} (${JSON.stringify(opts)}) -> ${word}: ${e}`); }
  }
  const all = [...CASES.map((c) => c[0]), ...Object.values(KNOWN).flatMap((t) => Object.keys(t))];
  let seed = 7;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 4000; i++) all.push(Array.from({ length: 1 + rnd(9) }, () => LETTERS[rnd(LETTERS.length)]).join(''));
  for (const name of all) for (const as of ['auto', ...Object.keys(READINGS)]) for (const clip of [false, true]) check(name, { as, clip });

  if (fails) { console.log(`${fails} name check(s) failed`); process.exit(1); }
  console.log(`names: ${CASES.length + HELD.length + SHORT.length} spellings as expected, ${legal} results are legal Ringa`);
})();
