#!/usr/bin/env node
// Checks the sentence playground (site/src/lib/playground.js): thousands of block sentences are read
// by the translator, which has to find the same subject and object as the playground shows, and moving
// marked blocks must never change the English. Needs tools/build_translator.py first.
// Usage: node tools/test_playground.js
const fs = require('fs'), path = require('path');
const LIB = path.join(__dirname, '..', 'site', 'src', 'lib');

(async () => {
  const P = await import(path.join(LIB, 'playground.js'));
  const R = (await import(path.join(LIB, 'generated', 'translator.js'))).default(JSON.parse(fs.readFileSync(path.join(LIB, 'generated', 'translator-lexicon.json'), 'utf8')));
  const LEX = JSON.parse(fs.readFileSync(path.join(LIB, 'generated', 'translator-lexicon.json'), 'utf8'));
  let fails = 0, n = 0;
  const fail = (m) => { if (++fails <= 40) console.log('FAIL ' + m); };
  const is = (got, want, what) => { n++; if (got !== want) fail(`${what}: got “${got}”, wanted “${want}”`); };
  const entry = (w, kinds) => LEX.find((e) => e.r === w && kinds.includes(P.kindOf(e)));
  const en = (s) => R.ringaToEn(P.write(P.plain(s)).text).english;
  const from = (t) => { const s = P.unpack(t, entry); if (!s) throw new Error('cannot read ' + t); return s; };

  // every word of the drawer is in the dictionary, as the kind its shelf says
  const kinds = [['noun'], ['verb'], ['adj'], ['how', 'adj']];
  Object.values(P.SHELF).forEach((ws, i) => ws.forEach((w) => { n++; if (!entry(w, kinds[i])) fail(`${w} is not in the dictionary as ${kinds[i]}`); }));
  for (const w of P.PLACES) if (!entry(w, ['noun'])) fail(`${w} (a place) is not in the dictionary`);

  // all particle choices x all orders x two verbs: same roles as the translator, same English in any marked order
  const perms = (a) => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]));
  const marks = ['', 'su', 'obu', 'tema', 'anka'];
  for (const [n1, n2] of [['fisu', 'kato'], ['apo', 'mi'], ['hundo', 'onu']]) for (const v of ['eda', 'veda', 'ribu', 'doma']) for (const extra of [null, 'gesuta', 'ofute', 'in']) {
    for (const m1 of marks) for (const m2 of [...marks, null]) {
      if (m1 && m1 === m2) continue;
      const mk = (w, pt) => P.noun(w, { pt, living: P.isLiving(entry(w, ['noun'])) });
      const row = [mk(n1, m1), ...(m2 === null ? [] : [mk(n2, m2)]), P.verb(v, { t: 'zo' }), ...(extra ? [extra === 'in' ? P.noun('hausu', { in: true }) : P.word(extra)] : [])];
      const seen = {};
      for (const order of perms(row)) {
        const s = P.sentence(order), r = P.read(s);
        if (r.problem) continue;
        n++;
        const text = P.write(s).text, got = R.ringaToEn(P.write(P.plain(s)).text);
        if (got.unknown.length || /«/.test(got.english)) fail(`${text}: the translator does not know ${got.unknown}`);
        const gloss = R.ringaGloss(text);
        // left out: a topic beside a verb without an object, or after a place, which the word-by-word view mistakes
        const topic = order.some((b) => b.pt === 'tema' || b.pt === 'anka');
        if (v !== 'doma' && !(topic && extra === 'in')) for (const b of order) {
          const role = r.roles[b.id]?.role, g = gloss.find((x) => !x.br && x.w.toLowerCase() === b.w)?.role;
          if ((role === 's' && !['subj', 'topic', 'also'].includes(g)) || (role === 'o' && !['obj', 'topic', 'also'].includes(g))) fail(`${text}: ${b.w} is ${role} here, ${g} in the translator (${got.english})`);
          if (role === 'set' && !got.english.startsWith('As for')) fail(`${text}: ${b.w} is only the setting, but the English is ${got.english}`);
        }
        // the English has to name the subject before the verb and the object after it
        const key = order.map((b) => b.w + ':' + (r.roles[b.id]?.role || '')).sort().join() + (order.some((b) => b.pt === 'anka'));
        if (order.every((b) => b.k !== 'noun' || b.in || b.pt)) { seen[key] ??= [got.english, text]; if (seen[key][0] !== got.english) fail(`order changed the English: ${seen[key].join(' = ')} but ${text} = ${got.english}`); }
      }
    }
  }

  // sentences and their English
  for (const [t, want] of [
    ['n.apo...obu_n.mi...su_v.eda', 'I eat an apple.'], ['n.mi_n.apo_v.eda', 'The apple eats me.'], ['n.apo_n.mi_v.eda', 'I eat an apple.'],
    ['n.kato...su_i.guroto.nyu.zo', 'The cat was not big.'], ['n.apo...obu_v.eda.nyu_po', 'Please don\'t eat an apple.'],
  ]) { is(P.read(from(t)).problem, '', t); is(en(from(t)), want, t); is(P.pack(from(t)), t, 'address'); }
  is(P.unpack('n.xyz', entry), null, 'an unknown word'); is(P.unpack('v.eda_v.doma', entry), null, 'two verbs');

  // what must be called a problem
  for (const t of ['n.kato_i.guroto', 'v.eda_n.apo_n.mi', 'n.kato...obu_v.doma', 'n.kato...su_v.doma_h.ofute', 'n.kato_a.rapa_v.ran', 'n.kato...su', 'n.apo_n.kato_n.mi_v.eda'])
    { n++; if (!P.read(from(t)).problem) fail(`${t} (${P.write(from(t)).text}) should be a problem`); }

  // changes
  const s = from('n.apo...obu_n.mi...su_v.eda'), [apo, mi, eda] = s.row;
  const swap = P.snap(s, 'su', apo.id); is(P.write(swap.s).text, 'Apo su mi obu eda.', 'su changes hands');
  is(en(swap.s), 'The apple eats me.', 'su changes hands');
  is(P.write(P.snap(s, 'zo', apo.id).s).text, 'Apo obu mi su zoeda.', 'a tense finds the verb');
  is(P.write(P.move(s, eda.id, 0).s).text, 'Eda apo obu mi su.', 'move');
  const mv = P.move(s, eda.id, 0); if (!/meaning did not/.test(P.tell(s, mv, en(s), en(mv.s)))) fail('a free move should say that the meaning stays');
  const c = from('n.apo_n.mi_v.eda'), cm = P.move(c, c.row[1].id, 0); if (!/order changed the meaning/i.test(P.tell(c, cm, '', ''))) fail('a casual move should say that the meaning changed');
  is(P.write(P.put(s, entry('hausu', ['noun'])).s).text, 'In-hausu, apo obu mi su eda.', 'a place');
  is(P.write(P.put(s, entry('guroto', ['adj']), apo.id).s).text, 'Apo guroto obu mi su eda.', 'an adjective');
  void mi;

  // puzzles can be read, are not solved from the start, and have the answer we had in mind
  const answers = ['n.kato...obu_n.fisu...su_v.eda', 'v.eda_n.apo...obu_n.mi...su', 'n.kafe_n.mi_v.dirinka', 'n.kato.ju..su_v.doma.nyu.zo_kue', 'n.apo...obu_v.eda.nyu_po', 'n.dorake..piti.su_i.gurado.nyu.zo'];
  P.PUZZLES.forEach((p, i) => { n++; if (p.done(from(p.from))) fail(`puzzle ${i + 1} starts solved`); if (!p.done(from(answers[i]))) fail(`puzzle ${i + 1}: the answer is not accepted`); });
  console.log(answers.map((a) => en(from(a))).join(' | '));

  // shaken sentences are always fine
  for (let i = 0; i < 3000; i++) { n++; const x = P.shake(), r = P.read(x), t = P.write(x).text; if (r.problem || r.note || R.ringaToEn(t).unknown.length) fail(`shaken: ${t} ${r.problem || r.note}`); if (process.argv[2] && i < 40) console.log(t, '=>', en(x)); }

  if (fails) { console.log(`${fails} of ${n} playground checks failed`); process.exit(1); }
  console.log(`playground: ${n} checks passed`);
})();
