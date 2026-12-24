import COURSE from '#lib/generated/course.json';

/* every word card and every sentence exercise of the course, with the lesson it belongs to */
export const load = () => ({
  lessons: COURSE.lessons.map(({ id, number, title, words, practice }) => ({
    id, number, title,
    words: words.filter((w) => w.card).map(({ word, en, from }) => ({ word, en, from })),
    sentences: practice.filter((x) => x.do !== 'pick' && x.tiles.length > 2),
  })),
});
