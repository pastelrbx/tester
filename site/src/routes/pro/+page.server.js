import LEX from '#lib/generated/lexicon.json';
import { countWords } from '#lib/count.js';

export const load = () => ({ words: countWords(LEX).words });
