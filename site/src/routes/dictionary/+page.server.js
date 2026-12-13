import LEX from '#lib/generated/lexicon.json';

export function load() {
  return {
    entries: LEX.map(({ word, posName, meaning, etym, section, related }) => ({ word, posName, meaning, etym, section, related })),
  };
}
