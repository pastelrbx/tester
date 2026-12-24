/* Speaks Ringa in the browser.

     import { say, hush } from '#lib/voice.js';
     const talk = await say('Apo obu mi su eda.', { slow, onword, onbeat, onend });

   onword(i, word)   word i (0, 1, 2...) starts          onbeat(i, beat)  mora i starts
   onend(finished)   it ended (true) or was stopped (false)
   talk = { words, morae, duration, stop() }, times in seconds.

   Call it straight from a click or key press, or the browser keeps the sound off. One thing is
   spoken at a time: a new say() stops the last one. The voice (1.4 MB) is fetched on first use. */
import mp3 from './voice/ringa.mp3?url';
import { render } from './speech.js';
import { lineUp } from './voice-data.js';

let ctx, loading, current, turn = 0;

/** Fetch and decode the voice ahead of time (optional). */
export function load() {
  loading ??= (async () => {
    const [index, file] = await Promise.all([
      import('./voice/ringa.json').then((m) => m.default),
      fetch(mp3).then((r) => { if (!r.ok) throw new Error(`voice: ${r.status}`); return r.arrayBuffer(); }),
    ]);
    // decoded at its own rate, so a pitch period stays a whole number of samples
    const audio = await new OfflineAudioContext(1, 1, index.rate).decodeAudioData(file);
    return lineUp(audio.getChannelData(0), index);
  })().catch((e) => { loading = undefined; throw e; });      // offline now is not offline for ever
  return loading;
}

/* An iPhone takes the sound away during a call, after Siri or when the screen locks, and resume()
   may then stay unanswered. Give up after a moment, and start with a new context on the next press. */
async function awake(context, resumed) {
  await Promise.race([resumed.catch(() => {}), new Promise((done) => setTimeout(done, 1500))]);
  if (context.state === 'running') return;
  if (ctx === context) ctx = undefined;
  context.close().catch(() => {});
  throw new Error('the sound is not available');
}

/** Stop speaking. */
export function hush() {
  turn++;
  current?.stop();
}

export async function say(text, { slow = false, onword, onbeat, onend } = {}) {
  hush();
  const mine = turn;
  if (!ctx) {
    const context = ctx = new AudioContext();
    context.onstatechange = () => { if (context.state !== 'running') current?.stop(); };   // cut off: do not hang half-way
  }
  const context = ctx;
  if (navigator.audioSession) navigator.audioSession.type = 'playback';     // iPhone: also with the ring switch off
  const resumed = context.resume();                                           // inside the click, before any waiting
  const [voice] = await Promise.all([load(), awake(context, resumed)]);
  const speech = render(text, voice, { speed: slow ? 0.6 : 1 });
  const talk = { words: speech.words, morae: speech.morae, duration: speech.samples.length / speech.rate, stop() {} };
  if (mine !== turn || !speech.words.length) { onend?.(false); return talk; }

  const buffer = context.createBuffer(1, speech.samples.length, speech.rate);
  buffer.copyToChannel(speech.samples, 0);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  const start = context.currentTime + 0.02;
  source.start(start);

  let frame, word = 0, beat = 0;
  const lag = context.outputLatency || 0;                                        // Bluetooth headphones: wait for the ear
  const follow = () => {
    const t = context.currentTime - start - lag;
    while (word < talk.words.length && talk.words[word].start <= t) { onword?.(word, talk.words[word]); word++; }
    while (beat < talk.morae.length && talk.morae[beat].start <= t) { onbeat?.(beat, talk.morae[beat]); beat++; }
    frame = requestAnimationFrame(follow);
  };
  if (onword || onbeat) follow();

  const finish = (whole) => {
    if (current !== talk) return;
    current = undefined;
    cancelAnimationFrame(frame);
    onend?.(whole);
  };
  talk.stop = () => { if (current === talk) { finish(false); source.stop(); } };
  source.onended = () => finish(true);
  current = talk;
  return talk;
}
