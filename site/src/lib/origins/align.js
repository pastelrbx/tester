/* Lines a source word up with the Ringa word, letter by letter, so the Origins page can show
   what Ringa's sound rules did to it: nl "kasteel" -> kasuteru.

   This is worked out here from the two spellings; it is not in the dictionary data. It finds
   the cheapest way to turn one into the other, where swapping l for r or adding a filler vowel
   is cheap and swapping unrelated letters costs more than dropping one and adding the other. */

const RINGA = ['sh', 'ch', 'ts', 'dz', 'ny'];
const isV = (c) => 'aeiou'.includes(c);

/** Ringa word -> its sounds: 'shuranku' -> ['sh','u','r','a','n','k','u'] */
export function sounds(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, ''), out = [];
  for (let i = 0; i < w.length;) {
    const two = w.slice(i, i + 2), t = RINGA.includes(two) ? two : w[i];
    out.push(t); i += t.length;
  }
  return out;
}

/* letters that NFD does not take apart */
const PLAIN = { ß: 'ss', ø: 'ö', æ: 'ä', œ: 'ö', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i', ʼ: '', '’': '', "'": '' };
const bare = (s) => s.toLowerCase().replace(/[^\u0000-\u007f]/g, (c) => {
  if (c === 'å') return 'o';
  if ('äæ'.includes(c)) return 'E';           // E, O, U: umlauts, near e, ö, ü
  if ('öøœ'.includes(c)) return 'O';
  if (c === 'ü') return 'U';
  return (PLAIN[c] ?? c).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
});

/* spellings of one sound; each counts as the same sound (0) or a changed one (1) */
const SAME = {
  a: ['aa', 'ah'], e: ['E', 'ee', 'eh'], i: ['y', 'ii', 'ie', 'ij', 'ea', 'ee'], o: ['oo', 'oh'], u: ['uu', 'oo', 'ou'],
  k: ['c', 'q', 'ck', 'kk', 'cc', 'qu', 'ch', 'x'], sh: ['sch', 'sh', 'ch', 'sj', 'š', 'sc'], ch: ['ch', 'tsch', 'tch', 'cz', 'c'], ts: ['z', 'tz', 'zz', 'ts', 'c', 'cs'],
  f: ['ph', 'ff'], z: ['s'], y: ['j'], j: ['j', 'g', 'dzh', 'zh'], s: ['ss', 'c'], t: ['tt', 'th'], p: ['pp'], b: ['bb'], d: ['dd'], g: ['gg'],
  m: ['mm'], n: ['nn'], r: ['rr'], h: ['kh', 'ch'], v: ['vv'], w: ['ww'], ny: ['gn', 'nj', 'ny'],
};
const SHIFT = {
  r: ['l', 'll'], a: ['e', 'E', 'o', 'u', 'O'], e: ['a', 'i', 'O', 'o', 'y', 'ei', 'ai'], i: ['e', 'U', 'u', 'E'], o: ['a', 'u', 'O', 'au', 'ou'], u: ['o', 'U', 'O', 'y', 'w'],
  v: ['w', 'b', 'f'], b: ['v', 'p', 'f'], f: ['v', 'p', 'pf', 'h'], p: ['b', 'f'], d: ['t', 'th', 'dh'], t: ['d', 'th'], k: ['g', 'h'], g: ['k', 'h', 'gh', 'ch', 'j'],
  s: ['z', 'ts', 'sch', 'sh', 'x'], z: ['z', 'ts', 'c', 'zh'], ts: ['s', 't', 'ti', 'd'], sh: ['s', 'ti', 'sk', 'zh', 'ssi', 'ci', 'si', 'c', 'ss'], ch: ['t', 'k', 'sh', 'ti'], h: ['g', 'gh', 'x', 'j'], m: ['n'], n: ['m', 'ng'],
  y: ['i', 'g', 'h', 'll'], w: ['v', 'u', 'hw', 'wh', 'gu'], j: ['y', 'z', 'ch', 'sh'], ny: ['n'], dz: ['z', 'd'],
};

function swap(chunk, t) {
  if (chunk === t) return [0, 'same'];
  if (SAME[t]?.includes(chunk)) return [0.06, 'same'];
  if (SHIFT[t]?.includes(chunk)) return [isV(t) ? 0.35 : t === 'r' ? 0.12 : 0.3, 'changed'];
  return null;
}

/** letters of a source word, and what each is compared as */
const letters = (form) => [...form.normalize('NFC')].filter((c) => /\p{L}/u.test(c)).map((c) => ({ show: c.toLowerCase(), cmp: bare(c) }));

/** one source form against one Ringa word -> { form, cost, close (0..1), steps: [{ from, to, kind }] }
    kind: 'same' | 'changed' | 'added' (only in Ringa) | 'dropped' (only in the source) */
export function align(form, word) {
  const a = letters(form), b = sounds(word), n = a.length, m = b.length;
  const cost = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity));
  const back = Array.from({ length: n + 1 }, () => new Array(m + 1));
  cost[0][0] = 0;
  const put = (i, j, c, step) => { if (c < cost[i][j] - 1e-9) { cost[i][j] = c; back[i][j] = step; } };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const c = cost[i][j];
    if (c === Infinity) continue;
    if (i < n) {
      const l = a[i].cmp, twin = i && a[i - 1].cmp === l;
      put(i + 1, j, c + (twin ? 0.1 : isV(l.toLowerCase()) ? 0.45 : l === 'h' ? 0.35 : 0.75), [1, 0, 'dropped']);
    }
    if (j < m) {
      const filler = isV(b[j]) && (j === 0 || !isV(b[j - 1]));      // a vowel that splits a cluster or closes the word
      put(i, j + 1, c + (filler ? ('uo'.includes(b[j]) ? 0.18 : 0.24) : 0.85), [0, 1, 'added']);
      let chunk = '';
      for (let k = 1; k <= 4 && i + k <= n; k++) {
        chunk += a[i + k - 1].cmp;
        const s = swap(chunk, b[j]);
        if (s) put(i + k, j + 1, c + s[0], [k, 1, s[1]]);
      }
    }
  }
  const steps = [];
  for (let i = n, j = m; i || j;) {
    const [di, dj, kind] = back[i][j];
    steps.unshift({ from: a.slice(i - di, i).map((x) => x.show).join(''), to: dj ? b[j - 1] : '', kind });
    i -= di; j -= dj;
  }
  return { form, steps, cost: cost[n][m], close: Math.max(0, 1 - cost[n][m] / Math.max(n, m, 1)) };
}

/** the source words inside one etymology value: 'est\' "there is"' -> ["est'"], 'Henne/Huhn' -> ['Henne', 'Huhn'] */
export function forms(value) {
  return value.replace(/\([^)]*\)|"[^"]*"|“[^”]*”|\[[^\]]*\]/g, ' ').replace(/[*\\]/g, '')
    .split(/[/,;]/).map((s) => s.trim()).filter((s) => /\p{L}/u.test(s));
}

const memo = new Map();
/** the form in an etymology value that sits closest to the Ringa word, lined up */
export function closest(value, word) {
  const key = word + '|' + value;
  if (!memo.has(key)) {
    const all = forms(value).map((f) => align(f, word)).sort((x, y) => x.cost - y.cost);
    memo.set(key, all[0] || null);
  }
  return memo.get(key);
}
