import COURSE from '#lib/generated/course.json';

export const load = () => ({
  parts: COURSE.parts,
  lessons: COURSE.lessons.map(({ number, part, id, title, can, stamp, words }) => ({
    number, part, id, title, can, stamp, words: words.filter((w) => w.card).map((w) => w.word),
  })),
});
