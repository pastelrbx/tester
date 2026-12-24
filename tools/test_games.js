#!/usr/bin/env node
// Tests the rules of the games page (site/src/lib/games.js): which words may appear, how a guess
// is marked, the word of the day, streaks, and typing beat by beat.
// Usage: python3 tools/build_site.py && node tools/test_games.js
const fs = require('fs'), path = require('path');
const LIB = path.join(__dirname, '..', 'site', 'src', 'lib');

(async () => {
  const G = await import(path.join(LIB, 'games.js'));
  const LEX = JSON.parse(fs.readFileSync(path.join(LIB, 'generated', 'lexicon.json'), 'utf8'));
  let fails = 0, n = 0;
  const eq = (what, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { fails++; console.log(`FAIL ${what}: got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`); } };
  const ok = (what, x) => eq(what, !!x, true);

  // beats
  eq('beats suten', G.beats('suten'), ['su', 'te', 'n']);
  eq('beats aisu', G.beats('aisu'), ['a', 'i', 'su']);
  eq('beats tak (bare)', G.beats('tak'), null);

  // which words
  const words = G.gameWords(LEX), pool = words.filter((w) => w.beats.length === G.BEATS).map((w) => w.word);
  ok(`enough daily words (${pool.length})`, pool.length > 365);
  for (const e of LEX) {
    if (/^(Sex|Gender)/.test(e.section) || (e.also || []).some((s) => /^Sex/.test(s)) || /vulgar/.test(e.meaning)) {
      ok(`${e.word} (${e.meaning}) kept out of the games`, !words.some((w) => w.word === e.word));
    }
  }
  const made = (o) => G.gameWords([{ word: 'suten', meaning: 'stone', etym: '', section: 'Nature', ...o }]).length;
  eq('plain word kept', made({}), 1);
  eq('vulgar sense dropped', made({ meaning: 'stone; testicle (casual, vulgar)' }), 0);

  // marking: heads and stems on their own, never more marks than the answer has
  const m = (g, a) => G.mark(g, a).map((x) => x.map((y) => y[0]).join('')).join(' ');
  eq('all right', m(['su', 'te', 'n'], ['su', 'te', 'n']), 'hh hh hh');
  eq('halves apart', m(['ta', 'se', 'ku'], ['su', 'te', 'n']), 'nm nh mn');
  eq('hook elsewhere', m(['ka', 'n', 'to'], ['su', 'te', 'n']), 'mm nn nm');
  eq('doubles counted once', m(['ka', 'ka', 'ka'], ['ka', 'ri', 'no']), 'hh mm mm');
  eq('no head is a head', m(['a', 'mi', 'go'], ['mi', 'a', 'go']), 'nn nn hh');
  eq('keys keep their best mark', G.keyMarks([['ta', 'se', 'ku'], ['ke', 'te', 'se']], ['su', 'te', 'n']).heads.t, 'hit');
  const share = G.shareText({ day: 4, guesses: [['ta', 'se', 'ku'], ['su', 'te', 'n']], answer: ['su', 'te', 'n'], hint: true, url: 'u' });
  eq('share text', share, 'Ringa voruto 4 · 2/6 💡\n🟨⬜ 🟨🟩 ⬜🟨\n🟩🟩 🟩🟩 🟩🟩\nu');

  // the word of the day
  eq('day 1', G.dayNumber(new Date(2026, 11, 24, 0, 1)), 1);
  eq('late the same day', G.dayNumber(new Date(2026, 11, 24, 23, 59)), 1);
  eq('across summer time', G.dayNumber(new Date(2027, 5, 1)), 160);
  const year = Array.from({ length: 300 }, (_, i) => G.wordOfDay(pool, i + 1));
  eq('no repeats in 300 days', new Set(year).size, 300);
  eq('order of the dictionary does not matter', G.wordOfDay([...pool].reverse(), 40), year[39]);
  const more = [...pool, 'bakodu', 'migefu', 'sorabe'];
  const moved = year.slice(0, 100).filter((w, i) => G.wordOfDay(more, i + 1) !== w).length;
  ok(`three new words leave most days alone (${moved} of 100 moved)`, moved < 15);

  // streaks
  let s = G.record(undefined, 5, true); s = G.record(s, 6, true); s = G.record(s, 6, true);
  eq('two days', [s.streak, s.played, s.won], [2, 2, 2]);
  eq('still alive tomorrow', G.streakNow(s, 7), 2);
  eq('gone after a missed day', G.streakNow(s, 8), 0);
  s = G.record(s, 8, true); eq('starts again', [s.streak, s.best], [1, 2]);
  s = G.record(s, 9, false); eq('a loss ends it', [s.streak, s.best, s.played, s.won], [0, 2, 4, 3]);

  // typing: every word typed on a keyboard gives its own beats back
  for (const w of words) {
    const t = [...w.word].reduce((st, l) => G.type(st, l, w.beats.length), G.EMPTY);
    eq(`typing ${w.word}`, G.settle(t, w.beats.length).beats, w.beats);
    let sp = G.EMPTY, wrong = 0;
    for (const l of w.word) { const r = G.sprintKey(sp, w.beats, l, true); sp = r.s; wrong += r.result === 'wrong'; }
    eq(`sprinting ${w.word}`, [sp.beats, wrong], [w.beats, 0]);
  }
  eq('no hook at the start', G.press(G.EMPTY, '-n'), G.EMPTY);
  eq('erase', G.erase({ beats: ['ka'], pend: 't' }), { beats: ['ka'], pend: '' });
  eq('sprint, wrong sign', G.sprintKey({ beats: [], pend: 't' }, ['ka'], 'a'), { s: { beats: [], pend: '' }, result: 'wrong' });
  for (const lv of G.LEVELS) for (let i = 0; i < 200; i++) if (!G.nextItem(lv, words, { zo: 2 }, 'ka').beats.length) ok('sprint item', false);

  if (fails) { console.log(`${fails} of ${n} games check(s) failed`); process.exit(1); }
  console.log(`games: ${n} checks, ${pool.length} daily words`);
})();
