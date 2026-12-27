import LEX from '#lib/generated/lexicon.json';
import RULES from '#lib/generated/rules.json';

export function load() {
  const entries = LEX.map(({ word, posName, meaning, etymology }) => ({ word, posName, meaning, etymology }));
  const used = new Set(entries.flatMap((e) => Object.keys(e.etymology)));
  return {
    entries,
    names: Object.fromEntries(Object.entries(RULES.languages).filter(([code]) => used.has(code)).map(([code, l]) => [code, l.name])),
  };
}
