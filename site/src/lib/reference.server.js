import PAGES from '#lib/generated/reference.json';
import { error } from '@sveltejs/kit';

/* The reference pages built by tools/build_docs.py from ringa/*.md and data/. */
export function referencePage(slug) {
  const page = PAGES.find((p) => p.slug === slug);
  if (!page) error(404, 'No such reference page');
  return { page, nav: PAGES.map(({ slug, label }) => ({ slug, label })) };
}
export const slugs = () => PAGES.filter((p) => p.slug).map((p) => ({ page: p.slug }));
