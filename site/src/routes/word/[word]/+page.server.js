import LEX from '#lib/generated/lexicon.json';

/* One page per spelling. There is no load() here on purpose: the data comes from +page.js, as
   files shared by all word pages, so the build does not write a data file for every word. */
export const entries = () => [...new Set(LEX.map((e) => e.word))].map((word) => ({ word }));
