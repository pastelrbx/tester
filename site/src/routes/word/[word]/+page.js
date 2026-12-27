import { error } from '@sveltejs/kit';
import { loadWord } from '#lib/words.js';

export async function load({ params }) {
  const word = await loadWord(params.word);
  if (!word) error(404, `There is no Ringa word “${params.word}”.`);
  return { word };
}
