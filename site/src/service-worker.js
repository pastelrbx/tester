/* Offline use. After the first visit the whole site is kept on the device, one cache per deploy.

   - Pages and their data: the network first, always revalidated, so a visitor who is online gets
     the newest deploy. The saved copy is used offline, or when the network is very slow.
   - Built files under _app/immutable/: the saved copy first. Their names change with their contents.
   - version.json is never touched: the open page asks it whether there is a newer deploy
     (see lib/components/Notices.svelte).

   A new worker takes over at once. The cache of the deploy before it stays until the next one, so
   a tab that is still open on the old version can go on loading its own files. */
import { version } from '$app/env';
import { immutable, assets, prerendered } from '$app/manifest';

const sw = globalThis.self;
const SCOPE = new URL(sw.registration.scope).pathname;       // '/' or '/tester/'
const PREFIX = `ringa ${SCOPE} `;                            // other sites on the same github.io address have caches too
const CACHE = PREFIX + version;
const SLOW = 4000;                                           // ms to wait for the network when there is a saved copy

const clean = (list) => list.map(({ path }) => path.replace(/^\//, ''));
const BUILT = clean(immutable).filter((p) => !/\.(woff|mp3)$/.test(p));               // every browser with service workers reads .woff2; the voice is saved when first used
const PAGES = clean(prerendered).filter((p) => !p.startsWith('word/'));             // over a thousand pages: their data is in BUILT, see networkFirst
const STATIC = clean(assets).filter((p) => /\.(png|ico|webmanifest)$|^[^/]+\.svg$/.test(p));   // other files are saved when first used
const SAVED = new Set([...BUILT, ...PAGES, ...STATIC]);
const ENTRY = BUILT.filter((p) => /\/entry\/start\./.test(p));

/* ---------- saving ---------- */

const ours = async () => (await caches.keys()).filter((k) => k.startsWith(PREFIX))
  .sort((a, b) => Number(b.slice(PREFIX.length)) - Number(a.slice(PREFIX.length)));

async function fromAny(url) {
  for (const key of await ours()) {
    const hit = await (await caches.open(key)).match(url);
    if (hit) return hit;
  }
}

async function save(cache, path) {
  const url = SCOPE + path;
  const built = path.startsWith('_app/immutable/');
  let res = built && await fromAny(url);                     // unchanged since the last deploy: no download
  if (!res) res = await fetch(url, { cache: built ? 'default' : 'no-cache' });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  // in the middle of a deploy the server can still send a page of the old version: save none of it, try again later
  if (ENTRY.length && res.headers.get('content-type')?.includes('text/html')) {
    const html = await res.clone().text();
    if (!ENTRY.some((p) => html.includes(p))) throw new Error(`${url} is from another version`);
  }
  await cache.put(url, res);
}

async function install() {
  const cache = await caches.open(CACHE);
  const todo = [...BUILT, ...PAGES, ...STATIC];
  const worker = async () => { while (todo.length) await save(cache, todo.shift()); };
  try {
    await Promise.all(Array.from({ length: 6 }, worker));
  } catch (e) {
    todo.length = 0;
    await caches.delete(CACHE);
    throw e;
  }
  await sw.skipWaiting();
}

async function activate() {
  for (const old of (await ours()).filter((k) => k !== CACHE).slice(1)) await caches.delete(old);
  await sw.clients.claim();
}

/* ---------- answering ---------- */

/** the saved copy of an address, whichever way it is written: dictionary, dictionary.html, ringa/, ringa/index.html */
async function saved(path) {
  const cache = await caches.open(CACHE);
  const name = path.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
  for (const p of new Set([path, name, name.replace(/\/$/, ''), name + '/'])) {
    const hit = await cache.match(SCOPE + p);
    if (hit) return hit;
  }
}

async function keep(url, res) {
  if (res.status === 200 && res.type === 'basic') await (await caches.open(CACHE)).put(url, res);
}

async function builtFile(event, url) {
  const hit = await fromAny(url.pathname);
  if (hit) return hit;
  const res = await fetch(event.request);
  event.waitUntil(keep(url.pathname, res.clone()));
  return res;
}

async function networkFirst(event, path) {
  const copy = saved(path);
  const network = fetch(event.request, { cache: 'no-cache' });
  const slow = new Promise((done) => setTimeout(done, SLOW)).then(() => copy);
  try {
    const res = await Promise.race([network, slow.then((c) => c || network)]);
    if (res.status >= 500) return (await copy) || res;
    // the saved pages belong to one deploy and are replaced together, so only files outside that set are added here
    if (!SAVED.has(path) && event.request.mode !== 'navigate' && !path.endsWith('__data.json')) event.waitUntil(keep(SCOPE + path, res.clone()));
    return res;
  } catch (e) {
    const hit = await copy;
    if (hit) return hit;
    // a word's page opened directly: the dictionary has the word too
    if (event.request.mode === 'navigate' && path.startsWith('word/')) return Response.redirect(`${SCOPE}dictionary#${path.slice(5).replace(/\.html$/, '')}`);
    if (event.request.mode === 'navigate') return offlinePage();
    throw e;
  } finally {
    network.catch(() => {});
  }
}

const offlinePage = () => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Offline · Ringa</title><style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;font:500 18px/1.6 system-ui;background:light-dark(#ecede7,#15152a);color:light-dark(#1d1a3a,#efedf7)}a{color:light-dark(#2a55c0,#8eaaff);font-weight:700}</style>
<h1>You are offline</h1><p>This page is not saved on your device. <a href="${SCOPE}">Go to the Ringa home page</a>, which is.</p></html>`,
{ status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });

sw.addEventListener('install', (event) => event.waitUntil(install()));
sw.addEventListener('activate', (event) => event.waitUntil(activate()));
sw.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(SCOPE) || request.headers.has('range')) return;
  const path = url.pathname.slice(SCOPE.length);
  if (path === '_app/version.json' || path === 'service-worker.js') return;
  event.respondWith(path.startsWith('_app/immutable/') ? builtFile(event, url) : networkFirst(event, path));
});
