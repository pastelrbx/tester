/* The data of the word pages, made by tools/build_words.py. It is split by first letter, so a
   page loads one small file; the files are part of the built site, so they work offline too. */
const FILES = import.meta.glob('./generated/words/*.json', { import: 'default' });

/** the word's page data (see pages() in tools/build_words.py), or undefined when there is no such word */
export async function loadWord(word) {
  const file = FILES[`./generated/words/${word.includes('-') ? 'affix' : word[0]}.json`];
  const part = file && await file();
  return part && Object.hasOwn(part, word) ? part[word] : undefined;
}

/** the address of a word's page */
export const wordRoute = (word) => `/word/${word}`;
