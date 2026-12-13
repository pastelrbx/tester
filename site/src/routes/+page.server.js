import LEX from '#lib/generated/lexicon.json';
import { countWords } from '#lib/count.js';

/* Only what the home page shows goes to the browser, not the whole dictionary. */
export function load() {
  const pick = ['vata', 'buku', 'hausu', 'muzika', 'furen', 'runa', 'oko', 'gurashi'];
  return {
    words: countWords(LEX).words.toLocaleString('en'),
    roots: pick.map((w) => LEX.find((e) => e.word === w)).filter(Boolean)
      .map(({ word, meaning, etym }) => ({ word, meaning, etym })),
  };
}
