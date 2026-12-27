/* Which word belongs to which day. The site is static, so the visitor's browser works it out:
   everyone with the same date gets the same word. tools/test_words.js tests this file.

   Every word draws a number for the day and the highest one wins. That way a new dictionary word
   leaves nearly every other day as it was, which an index into the list would not. A word that has
   been shown rests for a year (or for most of the list, if the list is shorter than that). */
const EPOCH = Date.UTC(2026, 11, 1);     // day 1
const SALT = 0x52696e67;                 // so that these draws match no other daily thing on the site

/** a local calendar date -> day number, 1 or more */
export const dayNumber = (d) => Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1);

function seed(word) {
  let h = 0x811c9dc5 ^ SALT;
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 0x01000193);
  return h;
}
function draw(s, day) {
  let h = Math.imul(s ^ Math.imul(day, 0x9e3779b1), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** the words of days 1 to `day`, in order */
export function wordsUntil(words, day) {
  const seeds = words.map(seed), last = new Array(words.length).fill(-Infinity);
  const rest = Math.min(365, Math.floor(words.length * 0.7));
  const out = [];
  for (let d = 1; d <= day; d++) {
    let best = -1, win = 0;
    for (let i = 0; i < words.length; i++) {
      if (d - last[i] <= rest) continue;
      const n = draw(seeds[i], d);
      if (n > best) { best = n; win = i; }
    }
    last[win] = d;
    out.push(words[win]);
  }
  return out;
}
