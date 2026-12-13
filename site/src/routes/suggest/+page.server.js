import LEX from '#lib/generated/lexicon.json';
import RULES from '#lib/generated/rules.json';

export function load() {
  return {
    lexicon: LEX.map(({ word, meaning, pos, section }) => ({ word, meaning, pos, section })),
    rules: RULES,
  };
}
