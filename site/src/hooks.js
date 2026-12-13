/* Old links (and links people saved) use file names: dictionary.html#kato,
   translator.html#en=..., ringa/02-grammar.html, ringa/index.html. The pages are
   prerendered to exactly those files, and this maps the names back to routes so
   the client-side router also understands them. */
export function reroute({ url }) {
  const p = url.pathname;
  if (p.endsWith('/index.html')) return p.slice(0, -'index.html'.length);
  if (p.endsWith('.html')) return p.slice(0, -'.html'.length);
}
