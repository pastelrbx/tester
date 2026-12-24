import { resolve } from '$app/paths';

/* The pages, in menu order. href is the route; the file on disk is <route>.html.
   'more' puts a page under More in the header, so that the menu stays on one row. */
export const PAGES = [
  ['/', 'Home'],
  ['/dictionary', 'Dictionary'],
  ['/learn', 'Learn'],
  ['/script', 'Shibo script'],
  ['/texts', 'Texts'],
  ['/games', 'Games'],
  ['/translator', 'Translator'],
  ['/ringa/', 'Reference'],
  ['/playground', 'Sentence playground', 'more'],
  ['/name', 'Your name in Shibo', 'more'],
  ['/write', 'Write by hand', 'more'],
  ['/origins', 'Word origins', 'more'],
  ['/downloads', 'Downloads', 'more'],
  ['/suggest', 'Suggest a word', 'more'],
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
