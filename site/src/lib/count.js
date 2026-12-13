/* How the site counts Ringa words. Every page that shows a number of words uses this,
   and it is the same rule as count() in tools/ringa_data.py (the {{words}} in the docs):
   a word is counted once however many entries it has (homonyms like baru "bear" and
   baru "ball", cross-references, slang senses listed under a second section), and the
   prefixes and suffixes (zo-, -esu ...) are grammar, not words.
   tools/test_counts.js checks that all the numbers agree. */

/** true for a prefix or suffix such as zo- or -esu */
export const isAffix = (word) => word.includes('-');

/** entries (anything with a .word or .r) -> { words, affixes }: distinct words and distinct affixes */
export function countWords(entries) {
  const words = new Set(), affixes = new Set();
  for (const e of entries) {
    const w = e.word ?? e.r;
    (isAffix(w) ? affixes : words).add(w);
  }
  return { words: words.size, affixes: affixes.size };
}
