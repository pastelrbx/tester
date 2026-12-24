import { ids, readingText } from '#lib/texts.server.js';
export const entries = ids;
export const load = ({ params }) => readingText(params.id);
