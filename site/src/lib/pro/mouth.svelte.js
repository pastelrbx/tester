/* One mouth for the whole page: speak() says Ringa with the site's voice, and every
   Mouth.svelte on the page follows the vowels through `mouth.shape`. */
import { say, hush } from '#lib/voice.js';
import { units } from '#lib/shibo.js';

export const mouth = $state({ shape: 'rest', word: -1, text: '', busy: false, failed: false });

const settle = () => { mouth.shape = 'rest'; mouth.word = -1; mouth.text = ''; mouth.busy = false; };

export async function speak(text) {
  if (mouth.busy) { hush(); settle(); return; }
  const beats = units(text).filter((u) => u.l && /[a-z]/.test(u.l));
  Object.assign(mouth, { text, word: -1, busy: true, failed: false });
  try {
    await say(text, {
      onword: (i) => (mouth.word = i),
      onbeat: (i) => (mouth.shape = beats[i]?.v || 'n'),
      onend: settle,
    });
  } catch { settle(); mouth.failed = true; }
}
export function quiet() { if (mouth.busy) hush(); settle(); }
