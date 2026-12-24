/* Shared by the Texts index and the reading pages. */
export const LEVELS = [
  [1, 'First texts', 'Short sentences in the present tense. A few lessons are enough.'],
  [2, 'A bit longer', 'Past and future, places, instructions and a lullaby.'],
  [3, 'Longer sentences', 'Clauses inside clauses, quotes and a small mystery.'],
  [4, 'After the course', 'Whole stories that use everything.'],
];
export const KIND = { story: 'Story', dialogue: 'Dialogue', poem: 'Poem', song: 'Song', recipe: 'Recipe', letter: 'Letter', news: 'News' };

/** minutes for a learner reading aloud: about 150 beats (morae) a minute */
export const minutes = (beats) => Math.max(1, Math.round(beats / 150));

const KEY = 'ringa-texts-read';
export function readTexts() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function markRead(id, done) {
  const v = readTexts().filter((x) => x !== id);
  if (done) v.push(id);
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: the stamp lasts for this visit */ }
}

/** the text opened last, so its cover can fly back to its place on the shelf */
export const shelf = { last: '' };
