import LEX from '#lib/generated/lexicon.json';
import { gameWords, BEATS } from '#lib/games.js';

/* 2 to 4 beats for the sprint; the 3-beat ones are also the daily words and carry their etymology */
export function load() {
  return {
    words: gameWords(LEX).filter((w) => w.beats.length <= 4)
      .map(({ etyms, ...w }) => (w.beats.length === BEATS ? { ...w, etyms } : w)),
  };
}
