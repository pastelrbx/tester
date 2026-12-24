import { resolve } from '$app/paths';

/* The pages, in menu order. href is the route; the file on disk is <route>.html. */
export const PAGES = [
  ['/', 'Home'],
  ['/dictionary', 'Dictionary'],
  ['/origins', 'Origins'],
  ['/learn', 'Learn'],
  ['/script', 'Shibo script'],
  ['/texts', 'Texts'],
  ['/games', 'Games'],
  ['/translator', 'Translator'],
  ['/downloads', 'Downloads'],
  ['/suggest', 'Suggest'],
  ['/ringa/', 'Reference'],
];

export const REPO = 'https://github.com/pastelrbx/tester';

/** where the site is published, for the few links that have to be absolute (preview pictures);
    set by SITE_URL in vite.config.js */
export const SITE_URL = __SITE_URL__;

/** a route ('/dictionary', '/ringa/02-grammar') -> a link that works under the site's base path */
export const link = (route) => resolve(route);

export const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
export const strip = (h) => String(h).replace(/<[^>]+>/g, '');

/** true when the visitor asked for less motion */
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
