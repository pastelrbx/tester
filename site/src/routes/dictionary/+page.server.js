import LEX from '#lib/generated/lexicon.json';

export function load() {
  return {
    entries: LEX.map(({ word, posName, meaning, etym, section, also, related }) => ({ word, posName, meaning, etym, section, also, related })),
  };
}
