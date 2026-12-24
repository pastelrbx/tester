import { json } from '@sveltejs/kit';
import LEX from '#lib/generated/lexicon.json';
import REFERENCE from '#lib/generated/reference.json';
import COURSE from '#lib/generated/course.json';
import { PAGES, strip } from '#lib/site.js';

/* The quick search index, made once at build time. The topics are read from the finished
   pages themselves (their h2 and h3 headings), so a new lesson, text or grammar section
   shows up in search without anything to keep in step here. */
export const prerender = true;

// the reading texts, when each has a page of its own (tools/build_texts.py)
const TEXTS = Object.values(import.meta.glob('/src/lib/generated/texts.json', { eager: true, import: 'default' })).flat();

// pages whose headings are not topics
const NO_TOPICS = ['/', '/dictionary', '/translator', '/suggest', '/write', '/name', '/learn'];

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
const text = (html) => strip(html).replace(/&(\w+|#39);/g, (m, n) => ENTITIES[n] ?? m).replace(/\s+/g, ' ').trim();
const idOf = (attrs) => attrs.match(/\sid="([^"]+)"/)?.[1];
const bodyWords = (html) => [...new Set(text(html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/></g, '> <'))
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z']{3,}/g) || [])].join(' ');

/** the headings of a page -> [{ t: title, h: link, p: page name, b: the words under it }] */
function topics(html, route, label) {
  const out = [];
  let anchor = '';
  const marks = [...html.matchAll(/<(article|section)\b([^>]*)>|<h([23])\b([^>]*)>([\s\S]*?)<\/h\3>/g)];
  marks.forEach((m, i) => {
    if (m[1]) { anchor = idOf(m[2]) || ''; return; }
    const id = idOf(m[4]) || anchor;
    anchor = '';
    if (m[3] === '3' && !id) return;                           // "Check yourself" and other small parts
    const t = text(m[5]).replace(/^\d+[a-z]?(\.\d+)*\.?\s+/, '');    // "6.2 Suffixes" -> "Suffixes"
    if (!t) return;
    const next = marks.slice(i + 1).find((n) => n[3]);
    out.push({ t, h: route + (id ? '#' + id : ''), p: label, b: bodyWords(html.slice(m.index + m[0].length, next?.index)) });
  });
  return out;
}

export async function GET({ fetch, url }) {
  const base = url.pathname.replace(/\/search\.json$/, '');     // '' or '/tester'
  const found = [];
  for (const [route, label] of PAGES) {
    if (NO_TOPICS.includes(route) || route === '/ringa/' || (route === '/texts' && TEXTS.length)) continue;
    const res = await fetch(base + route);
    if (!res.ok) throw new Error(`search index: ${route} answered ${res.status}`);
    const main = (await res.text()).match(/<main\b[\s\S]*<\/main>/)?.[0] ?? '';
    found.push(...topics(main, route, label));
  }
  // a lesson is found by its title, by what it teaches and by its new words
  for (const { id, number, title, can, words } of COURSE.lessons) {
    found.push({ t: title, h: `/learn/${id}`, p: `Lesson ${number}`, b: bodyWords(`lesson ${can} ${words.map((w) => w.word + ' ' + w.en).join(' ')}`) });
  }
  for (const { id, title, english, kind, intro } of TEXTS) {
    found.push({ t: `${title} · ${english}`, h: `/texts/${id}`, p: 'Texts', b: bodyWords(`text ${kind ?? ''} ${intro ?? ''}`) });
  }
  for (const p of REFERENCE) {
    if (p.slug === 'PLAN') continue;                           // the design history, not the language
    if (p.slug === '04-lessons') continue;                     // the same lessons as the course, listed above
    const route = p.slug ? `/ringa/${p.slug}` : '/ringa/';
    const list = topics(p.html, route, p.slug ? p.label : 'Reference');
    // the dictionary as a reference page: its section titles only, the words are in the index already
    found.push(...(p.slug === '03-lexicon' ? list.map(({ b, ...t }) => t) : list));
  }
  return json({
    words: LEX.map((e) => [e.word, text(e.meaning), e.posName]),
    pages: [
      ...PAGES.map(([h, t]) => ({ t, h })),
      { t: 'Review pile', h: '/learn/practice', p: 'Learn' },
      ...REFERENCE.filter((p) => p.slug).map((p) => ({ t: p.label, h: `/ringa/${p.slug}`, p: 'Reference' })),
    ],
    topics: found,
  });
}
