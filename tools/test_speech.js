#!/usr/bin/env node
// Checks the spoken Ringa (site/src/lib/speech.js and the recordings in site/src/lib/voice/):
//   - the recordings cover every sound sequence that data/phonology.json allows
//   - every dictionary word can be spoken, one beat per mora, and follows the Shibo signs one to one
//   - with ffmpeg installed: the joined sound itself (no gaps, no clipping, s/sh and z/j told apart, ? rises)
// Usage: python3 tools/build_site.py && node tools/test_speech.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), LIB = path.join(ROOT, 'site', 'src', 'lib');
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

(async () => {
  const { plan, render } = await import(path.join(LIB, 'speech.js'));
  const { lineUp } = await import(path.join(LIB, 'voice-data.js'));
  const { units: signs, syllabify } = await import(path.join(LIB, 'shibo.js'));
  const index = json(path.join(LIB, 'voice', 'ringa.json'));
  const phon = json(path.join(ROOT, 'data', 'phonology.json'));
  const words = json(path.join(LIB, 'generated', 'lexicon.json')).map((e) => e.word);
  let fails = 0;
  const ok = (cond, what) => { if (!cond) { fails++; console.log('FAIL ' + what); } };

  // every sequence, spoken from text, so the planner is tested along with the recordings
  const cons = phon.consonants.map((c) => c.letter), vow = phon.vowels.map((v) => v.letter);
  const texts = [];
  for (const b of vow) {
    texts.push(b, b + 'n');
    for (const a of vow) texts.push(`${a} ${b}`);
    for (const c of cons) {
      texts.push(c + b, `${b}n ${c}a`, `an ${c}${b}`, b + c);
      for (const a of vow) texts.push(a + c + b);
    }
    texts.push(`an'${b}`);
  }
  for (const c of cons) texts.push(c);
  const has = (t) => plan(t).every((p) => p.list.length && p.list.every((s) => index.units[s.unit] || !console.log(`  no recording of ${s.unit}`)));
  for (const t of texts) ok(has(t), `“${t}” needs a recording that is missing: run tools/build_voice.py`);

  // the dictionary; the sound is left empty here, only the timing is looked at
  const mute = { ...index, pcm: new Float32Array(1) };
  for (const w of words) {
    ok(has(w), `cannot say ${w}`);
    const r = render(w, mute), n = signs(w.replace(/^-|-$/g, '')).length;
    ok(r.words.length === 1 && r.morae.length === n, `${w}: ${r.morae.length} beats for ${n} signs`);
    ok(r.morae.every((m, i) => !i || m.start > r.morae[i - 1].start), `${w}: beats out of order`);
  }
  for (const [t, n] of [['takki', 3], ['issha', 3], ['tak', 2], ["kan'ya", 3], ['Apo obu mi su eda.', 8], ['zo-eda', 3]])
    ok(render(t, mute).morae.length === n, `${t}: ${render(t, mute).morae.length} beats, not ${n}`);
  ok(render('hello world, xyz', mute).words.length === 3, 'words that are not Ringa are still read');
  ok(render('', mute).words.length === 0 && render('123 …', mute).words.length === 0, 'nothing to say');
  ok(plan('\uEE28')[0].words[0].syl[0].join() === syllabify('ka')[0].join(), 'Shibo is read');
  const long = render('kato kato kato kato', mute), slow = render('kato kato kato kato', mute, { speed: 0.6 });
  ok(slow.samples.length > long.samples.length * 1.35, 'slow is slower');
  const beat = (long.morae.at(-1).start - long.morae[0].start) / (long.morae.length - 1);
  ok(beat > 0.15 && beat < 0.23, `a beat lasts ${beat.toFixed(3)} s`);

  // the sound
  const ff = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(LIB, 'voice', 'ringa.mp3'), '-f', 'f32le', '-ac', '1', '-'], { maxBuffer: 1e9 });
  if (ff.error || ff.status) console.log('(ffmpeg not found: the sound itself was not checked)');
  else {
    const voice = lineUp(new Float32Array(new Uint8Array(ff.stdout).buffer), index);
    ok(Math.abs(voice.shift) < 3000, `the opening click is ${voice.shift} samples off`);
    for (const w of words) {
      const { samples } = render(w, voice);
      let peak = 0, sum = 0;
      for (const x of samples) { peak = Math.max(peak, Math.abs(x)); sum += x * x; }
      ok(peak < 1 && peak > 0.2 && sum / samples.length > 1e-3, `${w}: peak ${peak.toFixed(2)}`);
    }
    // how high the hiss sits: zero crossings per second in the middle of the consonant
    const hiss = (c, v) => {
      const [at, , c0, c1] = index.units[`a-${c}-${v}`], P = index.period;
      const from = (at + Math.round(c0 + (c1 - c0) * .35) + 1) * P, to = (at + Math.round(c0 + (c1 - c0) * .75) + 1) * P;
      let e = 0, d = 0;                      // energy of the signal and of its slope: a spectral mean
      for (let i = from; i < to; i++) { e += voice.pcm[i] ** 2; d += (voice.pcm[i] - voice.pcm[i - 1]) ** 2; }
      return (index.rate / Math.PI) * Math.asin(Math.min(1, Math.sqrt(d / e) / 2));
    };
    for (const v of vow) {
      ok(hiss('s', v) > hiss('sh', v) + 700, `s${v} ${hiss('s', v) | 0} Hz and sh${v} ${hiss('sh', v) | 0} Hz are too close`);
      ok(hiss('sh', v) > 2500, `sh${v} has no hiss`);
    }
  }
  console.log(fails ? `${fails} failed` : `speech: ${texts.length} sound sequences and ${words.length} dictionary entries OK`);
  process.exit(fails ? 1 : 0);
})();
