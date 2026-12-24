import { covers } from '#lib/texts.server.js';
export const load = () => ({ texts: covers() });
