import LEX from '#lib/generated/lexicon.json';
import { isAffix } from '#lib/count.js';
import { strip } from '#lib/site.js';

/* Ringa words a name may happen to match, with their first meaning only
   (Mira, Runa...). Crude words are left out. */
export function load() {
  const words = {};
  for (const e of LEX) {
    if (isAffix(e.word) || e.word.length < 3 || e.section === 'Sex & intimacy' || words[e.word]) continue;
    const first = strip(e.meaning).replace(/\([^)]*\)/g, '').split(/[;,]/)[0].trim();
    if (first && !/\b(fuck|cock|dick|pussy)\b/.test(first)) words[e.word] = first;
  }
  return { words };
}
