import { referencePage, slugs } from '#lib/reference.server.js';
export const entries = slugs;
export const load = ({ params }) => referencePage(params.page);
