import lexicon from '#lib/generated/lexicon.json';
import strokes from '#lib/generated/strokes.json';
import { isAffix } from '#lib/count.js';

/* The strokes of every sign, and a pocket dictionary: each word with the first sense of its meaning. */
export function load() {
  const words = {};
  for (const e of lexicon) {
    if (isAffix(e.word) || e.word in words) continue;
    words[e.word] = e.meaning.replace(/<[^>]+>/g, '').replace(/\s*\([^)]*\)/g, '').split(/[;,]/)[0].trim();
  }
  return { strokes, words };
}
