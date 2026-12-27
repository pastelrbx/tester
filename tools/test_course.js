#!/usr/bin/env node
// Tests the Learn page's exercise marking (site/src/lib/practice.js) on every exercise of the course.
// Usage: python3 tools/build_course.py && node tools/test_course.js
const fs = require('fs'), path = require('path');
const LIB = path.join(__dirname, '..', 'site', 'src', 'lib');

(async () => {
  const P = await import(path.join(LIB, 'practice.js'));
  const course = JSON.parse(fs.readFileSync(path.join(LIB, 'generated', 'course.json'), 'utf8'));
  let fails = 0, n = 0;
  const ok = (cond, what) => { n++; if (!cond) { fails++; console.log('FAIL', what); } };
  const all = course.lessons.flatMap((l) => l.practice.filter((x) => x.ri).map((x) => ({ ...x, at: `lesson ${l.number}: ${x.ri}` })));
  const find = (ri) => { const x = all.find((y) => y.ri === ri); if (!x) throw new Error(`no exercise ${ri}: update tools/test_course.js`); return x; };

  for (const x of all) {
    ok(P.mark(x, x.ri) === 'exact', `${x.at}: the model answer is not accepted`);
    // the first accepted form must be the model answer itself, or the word-order pieces are wrong
    const plain = x.accept[0].map((c) => [...c.move, c.last, c.end].filter(Boolean).join(' ')).join(' ');
    ok(P.norm(plain) === P.norm(x.ri), `${x.at}: pieces rebuild "${plain}"`);
    ok(P.norm(P.join(x.tiles)) === P.norm(x.ri), `${x.at}: tiles rebuild "${P.join(x.tiles)}"`);
    ok(!x.decoys.some((d) => x.tiles.includes(d)), `${x.at}: a decoy tile is also in the answer`);
    if (x.tiles.length > 2 && x.accept.length === 1) ok(P.mark(x, P.join(x.tiles.slice(1))) === null, `${x.at}: accepted without its first word`);
    for (let i = 0; i < x.tiles.length; i++) {
      const cut = P.join(x.tiles.filter((_, k) => k !== i));
      ok(typeof P.diagnose(x, cut) === 'string', `${x.at}: no feedback for "${cut}"`);
    }
    for (const d of x.decoys) ok(P.mark(x, P.join([...x.tiles, d])) === null, `${x.at}: accepted with the extra tile ${d}`);
  }

  // [exercise, answer, verdict]
  const M = [
    ['Apo obu mi su eda.', 'apo obu mi su eda', 'exact'],
    ['Apo obu mi su eda.', 'Mi su apo obu eda.', 'order'],
    ['Apo obu mi su eda.', 'Mi su eda apo obu', 'order'],
    ['Apo obu mi su eda.', 'Apo mi eda', 'casual'],
    ['Apo obu mi su eda.', 'Mi apo eda', null],
    ['Apo obu mi su eda.', 'Apo su mi obu eda', null],
    ['Apo obu mi su eda.', 'obu apo mi su eda', null],
    ['Kato suvato su doma.', 'suvato kato su doma', null],
    ['Kato su nyuzikomen.', 'kato su zinyukomen', null],
    ['Hausu su guroto.', 'hausu guroto', null],                      // a description keeps su
    ['Hausu su guroto.', 'guroto hausu su', null],
    ['In-hausu, kato su esuta.', 'Kato su in-hausu esuta', 'order'],
    ['In-hausu, kato su esuta.', 'in hausu tema kato su esuta', 'order'],
    ['Mi su fati kauza, mi su doma.', 'mi su doma mi su fati kauza', null],
    ['Tu su komen kue?', 'kue tu su komen', null],
    ['Onu su zikomen dato obu mi su kena.', 'Mi su kena onu su zikomen dato obu', 'order'],
    ['Kafe tu dirinka kue?', 'tu kafe dirinka kue', null],             // no tags: the order is fixed
  ];
  for (const [ri, ans, want] of M) { const got = P.mark(find(ri), ans); ok(got === want, `"${ans}" for "${ri}": ${got}, expected ${want}`); }

  // [exercise, wrong answer, a piece of the feedback]
  const D = [
    ['Apo obu mi su eda.', 'Apo su mi obu eda', 'wrong way round'],
    ['Apo obu mi su eda.', 'Apo obu mi eda', 'marks who does it'],
    ['Apo obu mi su zoeda.', 'Apo obu mi su zieda', 'Check the time'],
    ['Kato su nyuzikomen.', 'Kato su zinyukomen', 'nyu-'],
    ['Cha obu mi su dirinka.', 'Cha obu mi su dirinke', 'spelling'],
    ['Cha obu mi su dirinka.', 'Cha obu mi su', '“drink”'],
    ['Tu su komen kue?', 'kue tu su komen', 'very end'],
    ['Kafe obu mi su nyuzodirinka.', 'Kafe obu mi su zodirinka', 'not'],
  ];
  for (const [ri, ans, want] of D) { const got = P.diagnose(find(ri), ans); ok(got.includes(want), `feedback on "${ans}": "${got}", expected "...${want}..."`); }

  // word cards
  const t = 1e12, day = 86400000;
  let c = P.grade(undefined, true, t);
  ok(c.b === 1 && c.due === t + day, 'a new card answered right comes back in a day');
  ok(!P.isDue(c, t) && P.isDue(c, t + day), 'a card is due when its day has come');
  for (let i = 0; i < 9; i++) c = P.grade(c, true, t);
  ok(c.b === P.BOX_DAYS.length - 1, 'the last box is the last');
  ok(P.grade(c, false, t).b === 0, 'a miss goes back to the first box');

  if (fails) { console.log(`${fails} of ${n} course checks failed`); process.exit(1); }
  console.log(`course exercises: ${n} checks passed (${all.length} sentences)`);
})();
