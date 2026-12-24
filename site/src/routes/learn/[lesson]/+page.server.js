import { error } from '@sveltejs/kit';
import COURSE from '#lib/generated/course.json';

const near = (l) => l && { id: l.id, number: l.number, title: l.title };

export const entries = () => COURSE.lessons.map((l) => ({ lesson: l.id }));
export function load({ params }) {
  const i = COURSE.lessons.findIndex((l) => l.id === params.lesson);
  if (i < 0) error(404, 'There is no such lesson');
  const lesson = COURSE.lessons[i];
  return {
    lesson, total: COURSE.lessons.length, part: COURSE.parts.find((p) => p.number === lesson.part),
    prev: near(COURSE.lessons[i - 1]), next: near(COURSE.lessons[i + 1]),
  };
}
