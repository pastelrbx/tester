/* Where each language in data/languages.json sits on the Origins map, and which ink it gets.

   PLACES: code -> [family, longitude, latitude, kind]
     family      a key of FAMILIES
     lon, lat    a spot in the middle of where the language is or was mostly spoken in Europe
                 and around it; null for languages that sit in the "further away" row
     kind        'old' for languages nobody grows up speaking now, 'group' for codes that
                 stand for a whole family (sla "Slavic"), so they are not counted as a language

   A language missing here still works: it lands in the "further away" row in the fourth ink.
   tools/test_origins.js fails until it has a line, so the map does not quietly go wrong. */

/* ink: which of the four spot inks a family prints in */
export const FAMILIES = {
  germanic: { name: 'Germanic', ink: 'blue' },
  romance: { name: 'Romance and Latin', ink: 'pink' },
  slavic: { name: 'Slavic', ink: 'green' },
  baltic: { name: 'Baltic', ink: 'yellow' },
  greek: { name: 'Greek', ink: 'yellow' },
  celtic: { name: 'Celtic', ink: 'yellow' },
  albanian: { name: 'Albanian', ink: 'yellow' },
  armenian: { name: 'Armenian', ink: 'yellow' },
  indoiranian: { name: 'Indo-Iranian', ink: 'yellow' },
  indoeuropean: { name: 'Indo-European', ink: 'yellow' },
  uralic: { name: 'Uralic', ink: 'yellow' },
  turkic: { name: 'Turkic', ink: 'yellow' },
  semitic: { name: 'Semitic', ink: 'yellow' },
  basque: { name: 'Basque', ink: 'yellow' },
  kartvelian: { name: 'Kartvelian', ink: 'yellow' },
  japonic: { name: 'Japonic', ink: 'yellow' },
  koreanic: { name: 'Koreanic', ink: 'yellow' },
  sinitic: { name: 'Sinitic', ink: 'yellow' },
  dravidian: { name: 'Dravidian', ink: 'yellow' },
  taikadai: { name: 'Kra-Dai', ink: 'yellow' },
  austroasiatic: { name: 'Austroasiatic', ink: 'yellow' },
  austronesian: { name: 'Austronesian', ink: 'yellow' },
  bantu: { name: 'Bantu', ink: 'yellow' },
  quechuan: { name: 'Quechuan', ink: 'yellow' },
  utoaztecan: { name: 'Uto-Aztecan', ink: 'yellow' },
  arawakan: { name: 'Arawakan', ink: 'yellow' },
  constructed: { name: 'Constructed', ink: 'yellow' },
  none: { name: '', ink: 'yellow' },
};

export const PLACES = {
  // Germanic
  en: ['germanic', -1.5, 52.5], de: ['germanic', 10.5, 50.8], nl: ['germanic', 5.3, 52.2],
  sv: ['germanic', 15.5, 60], no: ['germanic', 8.5, 61.5], da: ['germanic', 9.3, 56], is: ['germanic', -18.5, 65],
  fy: ['germanic', 5.8, 53.2], nds: ['germanic', 9.5, 53.3], yi: ['germanic', 23, 53], af: ['germanic', null, null],
  lb: ['germanic', 6.1, 49.8], fo: ['germanic', -6.9, 62], gsw: ['germanic', 8.2, 47],
  ang: ['germanic', -2, 54, 'old'], enm: ['germanic', -1, 51.5, 'old'], osx: ['germanic', 9, 52.3, 'old'],
  goh: ['germanic', 11, 48.7, 'old'], gmh: ['germanic', 10, 49.5, 'old'], non: ['germanic', 7, 60, 'old'],
  gem: ['germanic', 11, 54.8, 'group'], gmq: ['germanic', 13, 63, 'group'],
  // Romance and Latin
  la: ['romance', 12.5, 41.9, 'old'], fr: ['romance', 2.5, 47], es: ['romance', -3.7, 40.2], it: ['romance', 11.5, 43.8],
  pt: ['romance', -8.2, 39.7], ca: ['romance', 1.8, 41.7], gl: ['romance', -8, 42.8], ro: ['romance', 25, 45.8],
  fro: ['romance', 2, 49, 'old'], roa: ['romance', 6, 44, 'group'],
  // Slavic
  ru: ['slavic', 38, 56], uk: ['slavic', 31, 49.5], be: ['slavic', 28, 53.5], pl: ['slavic', 19.4, 52], cs: ['slavic', 15, 49.8],
  sk: ['slavic', 19.5, 48.7], sl: ['slavic', 14.8, 46.1], hr: ['slavic', 16, 45.5], bs: ['slavic', 17.8, 44.2],
  sr: ['slavic', 20.8, 44], sh: ['slavic', 18.5, 44.8], mk: ['slavic', 21.7, 41.6], bg: ['slavic', 25, 42.8],
  orv: ['slavic', 32, 58.5, 'old'], sla: ['slavic', 25, 51, 'group'],
  // the rest of Europe and its neighbours
  lt: ['baltic', 24, 55.3], lv: ['baltic', 25, 57], el: ['greek', 22.5, 39], grc: ['greek', 25, 37.5, 'old'],
  ga: ['celtic', -8, 53.2], cy: ['celtic', -3.8, 52.3], gd: ['celtic', -4.5, 57.2], sq: ['albanian', 20, 41],
  hy: ['armenian', 44.8, 40.2], ka: ['kartvelian', 43.5, 42], eu: ['basque', -2, 43], mt: ['semitic', 14.4, 35.9],
  hu: ['uralic', 19.3, 47.1], fi: ['uralic', 26, 62.5], et: ['uralic', 25.5, 58.7],
  tr: ['turkic', 33, 39], az: ['turkic', 48, 40.4], ar: ['semitic', 31, 34], he: ['semitic', 35, 33],
  // further away
  kk: ['turkic', null, null], fa: ['indoiranian', null, null], hi: ['indoiranian', null, null], ur: ['indoiranian', null, null],
  sa: ['indoiranian', null, null, 'old'], bn: ['indoiranian', null, null], ta: ['dravidian', null, null],
  ms: ['austronesian', null, null], id: ['austronesian', null, null], tl: ['austronesian', null, null],
  mi: ['austronesian', null, null], haw: ['austronesian', null, null], ja: ['japonic', null, null], ko: ['koreanic', null, null],
  zh: ['sinitic', null, null], th: ['taikadai', null, null], vi: ['austroasiatic', null, null], sw: ['bantu', null, null],
  qu: ['quechuan', null, null], nah: ['utoaztecan', null, null, 'group'], tnq: ['arawakan', null, null, 'old'],
  eo: ['constructed', null, null], ine: ['indoeuropean', null, null, 'group'],
};

/* Words with no language in their etymology, only a comment, get one of these instead. */
export const EXTRA = {
  world: { name: 'International words', note: 'These are listed as international: the same word in so many languages that the dictionary does not pick any out.' },
  own: { name: 'Made in Ringa', note: 'These were made up for Ringa, or put together from other Ringa words.' },
  other: { name: 'No language listed', note: 'The dictionary gives no source language for these.' },
};

/** which EXTRA an etymology without languages belongs to */
export function extraOf(comment = '') {
  if (/^(inter|uni)(national|versal)\b/.test(comment)) return 'world';
  if (/^(invented|compound)\b|\S \+ \S/.test(comment)) return 'own';
  return 'other';
}

/** longitude, latitude -> map units; the same projection as tools/make_map_land.mjs (y grows downwards) */
export function project(lon, lat) {
  const r = Math.PI / 180, l = (lon - 15) * r, p = lat * r, p0 = 52 * r;
  const k = 1000 * Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  return [k * Math.cos(p) * Math.sin(l), -k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l))];
}
