/* Counts and groupings for the Origins page, all taken from the dictionary's etymologies. */
import { countWords } from '../count.js';
import { PLACES, FAMILIES, extraOf } from './places.js';

/** the language codes of an etymology, in dictionary order */
export const codesOf = (etymology) => Object.keys(etymology).filter((k) => k !== 'comment');

/** dictionary entries -> everything the page counts. A word is counted once, as on every other page. */
export function origins(entries) {
  const byCode = new Map(), byExtra = new Map();
  const add = (map, key, e) => { if (!map.has(key)) map.set(key, []); map.get(key).push(e); };
  const all = entries.map((e, i) => {
    const codes = codesOf(e.etymology);
    const item = { ...e, i, codes, extra: codes.length ? null : extraOf(e.etymology.comment) };
    for (const c of codes) add(byCode, c, item);
    if (item.extra) add(byExtra, item.extra, item);
    return item;
  });
  const tally = (map) => [...map].map(([code, list]) => ({ code, list, ...countWords(list) }))
    .sort((a, b) => b.words - a.words || a.code.localeCompare(b.code));
  return { all, total: countWords(all).words, byCode, byExtra, langs: tally(byCode), extras: tally(byExtra) };
}

export const family = (code) => FAMILIES[PLACES[code]?.[0]] ?? FAMILIES.none;
export const kindOf = (code) => PLACES[code]?.[3];
export const isGroup = (code) => kindOf(code) === 'group';

/** the group codes a language belongs to: someone who knows Russian also knows the word listed as Slavic "brat" */
const NORTH = ['sv', 'no', 'da', 'is', 'fo', 'non'];
export function groupsOf(code) {
  const f = PLACES[code]?.[0];
  return [...({ slavic: ['sla'], germanic: ['gem'], romance: ['roa'] }[f] ?? []), ...(NORTH.includes(code) ? ['gmq'] : [])];
}
