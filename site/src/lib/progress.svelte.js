/* What a learner has done, kept in this browser only (localStorage 'ringa-course'):
     done   { lessonId: when it was first finished (ms) }
     cards  { word: { b: box 0-5, due: ms } }      only words that were reviewed at least once
     missed { sentence: times missed }             the mixed practice asks these first
   Call load() in onMount: the pages are prerendered, so the server never knows any of it. */
import { grade } from './practice.js';

const KEY = 'ringa-course';
export const progress = $state({ ready: false, done: {}, cards: {}, missed: {} });

// the old ten lessons ('ringa-done': ["l1", ...]) -> the new lesson ids
const OLD = { l1: ['sounds'], l2: ['word-order'], l3: ['topic'], l4: ['tense'], l5: ['not'], l6: ['describing'], l7: ['people'], l8: ['where'], l9: ['questions'], l10: ['comparing', 'the-one-that'] };

export function load() {
  if (progress.ready) return;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      progress.done = saved.done || {};
      progress.cards = saved.cards || {};
      progress.missed = saved.missed || {};
    } else {
      for (const l of JSON.parse(localStorage.getItem('ringa-done') || '[]')) for (const id of OLD[l] || []) progress.done[id] = Date.now();
    }
  } catch {}
  progress.ready = true;
}

function save() {
  const { done, cards, missed } = progress;
  try { localStorage.setItem(KEY, JSON.stringify({ done, cards, missed })); } catch {}
}

export function finishLesson(id) { if (!progress.done[id]) { progress.done[id] = Date.now(); save(); } }
export function gradeCard(word, right) { progress.cards[word] = grade(progress.cards[word], right); save(); }
export function noteSentence(ri, right) {
  const n = progress.missed[ri] || 0;
  if (right && n) { if (n > 1) progress.missed[ri] = n - 1; else delete progress.missed[ri]; } else if (!right) progress.missed[ri] = n + 1;
  save();
}
export function reset() {
  progress.done = {}; progress.cards = {}; progress.missed = {};
  save();
}
