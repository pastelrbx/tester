#!/usr/bin/env node
// Checks the quick search on the built site: known queries find the right thing, typos are
// forgiven, and every link in the index leads to a page and a heading that exist.
// Also checks that the pages linked from the site's code and everything the web app manifest names are there.
// Usage: (cd site && npm run build) && node tools/test_search.js
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'site'), BUILD = path.join(SITE, 'build');
const index = JSON.parse(fs.readFileSync(path.join(BUILD, 'search.json'), 'utf8'));

(async () => {
  const { createSearch, distance } = await import(path.join(SITE, 'src', 'lib', 'search.js'));
  const search = createSearch(index);
  let fails = 0;
  const fail = (m) => { fails++; console.log('FAIL ' + m); };

  // query -> the first word found. Built from the dictionary, so a changed word does not break the test.
  const wordFor = (en) => index.words.filter(([, m]) => m.toLowerCase().split(/[,;(/]/).some((s) => s.trim().replace(/^to /, '') === en)).map(([w]) => w);
  const first = (q, en) => {
    const want = wordFor(en), got = search(q).words[0]?.word;
    if (!want.length) return console.log(`(skipped “${q}”: no word means “${en}”)`);
    if (!want.includes(got)) fail(`“${q}”: found ${got}, wanted ${want.join(' or ')}`);
  };
  first('water', 'water'); first('Water ', 'water'); first('to eat', 'eat'); first('book', 'book'); first('friend', 'friend');
  first('watre', 'water'); first('freind', 'friend'); first('langauge', 'language'); first('morningg', 'morning'); first('keybaord', 'keyboard');

  first('how do i say thanks', 'thanks'); first('eating', 'eat'); first('running', 'run'); first('cars', 'car');

  // every Ringa word finds itself first (or a homonym of it)
  for (const [w] of index.words) {
    const got = search(w).words[0]?.word.replace(/-/g, '');
    if (got !== w.replace(/-/g, '')) fail(`“${w}” finds ${got} first`);
  }
  // a right spelling is not mixed with near misses
  for (const w of search('water', { maxWords: 99 }).words) if (!/water/i.test(w.meaning) && !w.word.includes('water')) fail(`“water” also lists ${w.word} (${w.meaning})`);

  const topic = (q, re) => { if (!search(q).topics.some((t) => re.test(t.t))) fail(`“${q}”: no topic like ${re}, got ${search(q).topics.map((t) => t.t).join(' | ')}`); };
  topic('negation', /negat/i); topic('plurel', /plural/i); topic('questions', /question/i); topic('word order', /order/i); topic('pronuns', /pronoun/i);
  for (const id of fs.readdirSync(path.join(BUILD, 'learn')).filter((f) => f.endsWith('.html') && f !== 'practice.html').map((f) => f.slice(0, -5)))
    if (!index.topics.some((t) => t.h === '/learn/' + id)) fail(`lesson ${id} is not in the search`);
  for (const [w] of index.words) if (!fs.existsSync(path.join(BUILD, 'word', w + '.html'))) fail(`“${w}” has no page`);
  const page = (q, h) => { if (search(q).pages[0]?.h !== h) fail(`“${q}”: first page is ${search(q).pages[0]?.h}, wanted ${h}`); };
  page('translater', '/translator'); page('dictionary', '/dictionary'); page('shibo script', '/script');
  page('write', '/write'); page('your name', '/name'); page('origins', '/origins'); page('games', '/games'); page('playground', '/playground'); page('downloads', '/downloads'); page('review', '/learn/practice');
  if (search('xqzvwk').total || search('').total) fail('nonsense or nothing should find nothing');
  if (distance('freind', 'friend') !== 1) fail('swapped letters should be one typo');

  // links
  const files = {};
  for (const { h, t } of [...index.pages, ...index.topics]) {
    const [route, id] = h.split('#');
    const f = route.endsWith('/') ? route + 'index.html' : route + '.html';
    files[f] ??= fs.existsSync(path.join(BUILD, f)) ? fs.readFileSync(path.join(BUILD, f), 'utf8') : '';
    if (!files[f]) fail(`“${t}” links to ${h}, which is not a page`);
    else if (id && !files[f].includes(`id="${id}"`)) fail(`“${t}” links to ${h}, which is not on that page`);
  }
  // links written in the pages' code: the build only follows those it can see, not those that appear after a click
  const sources = fs.readdirSync(path.join(SITE, 'src'), { recursive: true }).filter((f) => /\.(svelte|js)$/.test(f) && !f.includes('generated'));
  for (const f of sources) for (const [, route] of fs.readFileSync(path.join(SITE, 'src', f), 'utf8').matchAll(/\blink\(['"`]([^'"`$#?]+)['"`]\)/g))
    if (!fs.existsSync(path.join(BUILD, route.endsWith('/') ? route + 'index.html' : path.extname(route) ? route : route + '.html'))) fail(`${f} links to ${route}, which is not a page`);
  const app = JSON.parse(fs.readFileSync(path.join(BUILD, 'manifest.webmanifest'), 'utf8'));
  for (const { src } of app.icons) if (!fs.existsSync(path.join(BUILD, src))) fail(`manifest icon ${src} is missing`);
  for (const { url } of app.shortcuts) if (!fs.existsSync(path.join(BUILD, url + '.html'))) fail(`manifest shortcut ${url} is not a page`);
  if (!fs.existsSync(path.join(BUILD, 'service-worker.js'))) fail('service-worker.js is missing');

  if (fails) { console.log(`${fails} search check(s) failed`); process.exit(1); }
  console.log(`search: ${index.words.length} entries, ${index.topics.length} topics and ${index.pages.length} pages, all links good`);
})();
