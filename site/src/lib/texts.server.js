import TEXTS from '#lib/generated/texts.json';
import { error } from '@sveltejs/kit';

/* The reading texts built by tools/build_texts.py from data/texts/. */
const cover = ({ id, title, english, kind, level, beats }) => ({ id, title, english, kind, level, beats });

/** what the Texts index needs: covers only, not the texts themselves */
export const covers = () => TEXTS.map((t) => ({ ...cover(t), intro: t.intro }));

export function readingText(id) {
  const i = TEXTS.findIndex((t) => t.id === id);
  if (i < 0) error(404, 'No such text');
  return { text: TEXTS[i], next: TEXTS[i + 1] ? cover(TEXTS[i + 1]) : null, prev: i ? cover(TEXTS[i - 1]) : null };
}
export const ids = () => TEXTS.map(({ id }) => ({ id }));
