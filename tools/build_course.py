#!/usr/bin/env python3
"""Check the Ringa course and build it for the website.

Usage: python3 tools/build_course.py [--check]

Reads data/course/ (index.json and one NN-name.json per lesson) and checks that:
  1. lessons are numbered in order, and every word a lesson lists is in the dictionary;
  2. every Ringa word in a lesson (bold text, examples, dialogues, exercises) was taught by
     that lesson or an earlier one, so a learner never meets a word they have not seen;
  3. every word a lesson lists is used in it at least once, and is taught only once;
  4. every multiple-choice answer exists.
Then writes site/src/lib/generated/course.json for the Learn pages (site/src/routes/learn/):
the lessons plus, for each sentence, a word-by-word gloss made from the word lists, the tiles
of the sentence-building exercises, and the pieces that may change places (Ringa word order is
free while the particles are there, 02-grammar §1.2; site/src/lib/practice.js uses them).
With --check it only checks.

tools/build_docs.py calls markdown() to fill {{table:course}} in ringa/04-lessons.md.

In lesson text **bold** always means Ringa and is checked; *italics* are for anything else.
Wrong options of a multiple-choice question are not checked.
"""
import json, os, re, sys

import ringa_data as rd
from build_site import html

COURSE = os.path.join(rd.DATA, 'course')
OUT = os.path.join(rd.ROOT, 'site', 'src', 'lib', 'generated', 'course.json')
PREFIXES = {'nyu': 'nyu-', 'zo': 'zo-', 'zi': 'zi-', 'ju': 'ju-'}
MARKERS = {'su', 'obu', 'tema', 'na', 'bi'}
CLAUSE_END = {'kauza', 'aga', 'wen'}
TOKEN = re.compile(r"-?[A-Za-z][A-Za-z\-]*")


def load():
    index = rd.load('course/index.json')
    files = sorted(f for f in os.listdir(COURSE) if re.match(r'\d+-.*\.json$', f))
    return index, [dict(rd.load('course/' + f), file=f) for f in files]


class Course:
    def __init__(self):
        self.index, self.lessons = load()
        self.names = {n.lower() for n in self.index['names']}
        self.errors = []
        self.lex = {}
        for e in rd.lexicon().entries:
            self.lex.setdefault(e['word'], []).append(e)
        self.taught = {}                     # word -> its entry in the lesson that teaches it
        self.used = set()

    def err(self, lesson, msg):
        self.errors.append(f'data/course/{lesson["file"]}: {msg}')

    # -------------------------------------------------------------- words
    def split(self, token):
        """'nyuzoeda' -> ['nyu-', 'zo-', 'eda'], 'famiyaji' -> ['famiya', '-ji'], or None if a part is not taught."""
        t = token.lower()
        if t in self.taught or t in self.names:
            return [t]
        if t.startswith('in-') and 'in-' in self.taught:
            rest = self.split(t[3:])
            return rest and ['in-'] + rest
        if '-' in t:                         # numbers: du-deka-un
            parts = t.split('-')
            return [t] if all('num' in self.pos(p) and p in self.taught for p in parts) else None
        if t.endswith('ji') and '-ji' in self.taught:
            rest = self.split(t[:-2])
            return rest and rest + ['-ji']
        for p, name in PREFIXES.items():
            if t.startswith(p) and name in self.taught:
                rest = self.split(t[len(p):])
                if rest:
                    return [name] + rest
        return None

    def pos(self, word):
        return {p for e in self.lex.get(word, []) for p in rd.pos_list(e['pos'])}

    def check_text(self, lesson, ringa, where):
        for tok in TOKEN.findall(ringa):
            parts = self.split(tok)
            if not parts:
                self.err(lesson, f'{where}: {tok!r} is not taught in this lesson or before it ({ringa!r})')
                continue
            for p in parts:
                self.used.update([p] + p.split('-') if p[0] != '-' and p[-1] != '-' else [p])
                if p.startswith('ju') and p in self.taught:
                    self.used.add('ju-')

    def check_md(self, lesson, text, where):
        for span in re.findall(r'\*\*([^*]+)\*\*', text):
            self.check_text(lesson, span, where)

    # -------------------------------------------------------------- glosses
    def gloss_part(self, part, over):
        if part in over:
            return over[part]
        if part in self.names:
            return part.capitalize()
        if part in self.taught:
            w = self.taught[part]
            return w.get('gloss') or w['en']
        return '-'.join(self.gloss_part(p, over) for p in part.split('-'))

    def gloss(self, ringa, over=None):
        """'Apo obu mi su zoeda.' -> 'Apo:apple|obu:OBJ|mi:I|su:SUBJ|zoeda:PAST-eat' (Gloss.svelte's format)."""
        out = []
        for word in ringa.split():
            m = TOKEN.search(word)
            if not m:
                continue
            parts = self.split(m.group(0)) or [m.group(0)]
            out.append(f'{word}:' + '-'.join(self.gloss_part(p, over or {}) for p in parts))
        return '|'.join(out)

    # -------------------------------------------------------------- word order
    def order(self, ringa, casual=False):
        """The clauses of a sentence as pieces that may change places:
        [{'move': [...], 'last': predicate, 'free': bool, 'end': closing word}]. 'last' stays last unless 'free'."""
        toks = [t.lower() for t in TOKEN.findall(ringa)]
        tail = []
        while toks and toks[-1] in ('kue', 'ya', 'po') and len(toks) > 1:
            tail.insert(0, toks.pop())
        clauses, cur = [], []
        for i, t in enumerate(toks):
            if t in CLAUSE_END and cur and i < len(toks) - 1:
                clauses.append((cur, t))
                cur = []
            else:
                cur.append(t)
        clauses.append((cur, ' '.join(tail)))
        return [dict(self.pieces(c, casual), end=end) for c, end in clauses]

    def pieces(self, toks, casual):
        rel = [i for i, t in enumerate(toks) if t == 'dato']
        fixed = casual or any(t in ('aba', 'dan', 'o') and k for k, t in enumerate(toks))
        move, cur, i = [], [], 0
        # a clause packed up with dato, and its tag, moves as one piece
        if rel and len(toks) > rel[-1] + 1 and rel[-1] > 1:
            stop = next((k for k in range(rel[-1] + 1, len(toks)) if toks[k] in MARKERS), None)
            if stop is None:
                fixed = True
            else:
                move.append(' '.join(toks[:stop + 1]))
                i = stop + 1
        while i < len(toks) and not fixed:
            t = toks[i]
            if not cur and (t.startswith('in-') or 'prep' in self.pos(t)):
                j = i + (1 if t.startswith('in-') else 2)
                if 'num' in self.pos(toks[j - 1]) and j < len(toks):
                    j += 1
                while j < len(toks) and self.pos(toks[j]) & {'adj', 'num'}:      # a big house; eight o'clock
                    j += 1
                while j + 1 < len(toks) and toks[j] == 'de':
                    j += 2
                if j < len(toks) and toks[j] == 'tema':
                    j += 1
                move.append(' '.join(toks[i:j]))
                i = j
                continue
            if not cur and 'adv' in self.pos(t) and self.is_time(t):
                move.append(t)
            else:
                cur.append(t)
                if t in MARKERS:
                    move.append(' '.join(cur))
                    cur = []
            i += 1
        if fixed or not move or not cur:
            return {'move': [], 'last': ' '.join(toks), 'free': False}
        roots = [(self.split(t) or [t])[-1] for t in cur]
        verb = any('v' in self.pos(r) for r in roots)
        return {'move': move, 'last': ' '.join(cur), 'free': verb}

    def is_time(self, word):
        return any(e['sectionTitle'].startswith('Time') for e in self.lex.get(word, []))

    # -------------------------------------------------------------- exercises
    def tiles(self, ringa):
        out = []
        for tok in TOKEN.findall(ringa):
            for p in self.split(tok) or [tok.lower()]:
                out.append(p.capitalize() if p in self.names else p)
        return out

    def decoys(self, lesson, tiles, seed):
        """One or two tiles that do not belong: the other time prefix, and words of the same lesson."""
        have = {t.lower() for t in tiles}
        out = []
        if ('zo-' in have) != ('zi-' in have) and {'zo-', 'zi-'} <= set(self.taught):
            out.append('zi-' if 'zo-' in have else 'zo-')
        pool = [w['word'] for w in lesson['words'] if not w.get('gloss', '').isupper() and w['word'] not in have
                and not self.pos(w['word']) & {'pron', 'interj', 'part', 'num', 'conj'}]
        for k in range(min(2 - len(out), len(pool))):
            out.append(pool[(seed * 3 + k) % len(pool)])
        return sorted(set(out))

    def sentence(self, s, lesson):
        over = s.get('gloss') or {}
        out = {'ri': s['ri'], 'en': s['en'], 'g': self.gloss(s['ri'], over)}
        if s.get('who'):
            out['who'] = s['who']
        return out

    # -------------------------------------------------------------- one lesson
    def lesson(self, L):
        for w in L['words']:
            if w['word'] not in self.lex:
                self.err(L, f'{w["word"]!r} is not in the dictionary')
            if w['word'] in self.taught:
                self.err(L, f'{w["word"]!r} was already taught')
            self.taught[w['word']] = w
        self.used = set()
        body, practice = [], []
        for b in L['body']:
            if 'p' in b:
                self.check_md(L, b['p'], 'text')
                body.append({'p': md(b['p'])})
            elif 'ri' in b:
                self.check_text(L, b['ri'], 'example')
                body.append(self.sentence(b, L))
            elif 'tip' in b:
                self.check_md(L, b['text'], 'tip')
                body.append({'tip': b['tip'], 'text': md(b['text'])})
            elif 'table' in b:
                for row in b['rows']:
                    for c in row:
                        self.check_md(L, c, 'table')
                body.append({'table': b['table'], 'rows': [[md(c) for c in r] for r in b['rows']]})
            elif 'talk' in b:
                for line in b['lines']:
                    self.check_text(L, line['ri'], 'dialogue')
                body.append({'talk': b['talk'], 'lines': [self.sentence(x, L) for x in b['lines']]})
            else:
                body.append(b)
        for k, x in enumerate(L['practice'], 1):
            where = f'exercise {k}'
            if x['do'] == 'pick':
                if x['answer'] >= len(x['options']):
                    self.err(L, f'{where}: no option {x["answer"]}')
                    continue
                for t in (x['q'], x['options'][x['answer']], x['why']):
                    self.check_md(L, t, where)
                practice.append({'do': 'pick', 'q': md(x['q']), 'options': [md(o) for o in x['options']],
                                 'answer': x['answer'], 'why': md(x['why'])})
                continue
            for r in [x['ri']] + x.get('alt', []):
                self.check_text(L, r, where)
            item = {'do': x['do'], **self.sentence(x, L), 'casual': bool(x.get('casual')),
                    'accept': [self.order(r, x.get('casual')) for r in [x['ri']] + x.get('alt', [])]}
            tiles = self.tiles(x['ri'])
            item['tiles'], item['decoys'] = tiles, self.decoys(L, tiles, k)
            if x.get('hint'):
                item['hint'] = x['hint']
            practice.append(item)
        for w in L['words']:
            if w['word'] not in self.used:
                self.err(L, f'{w["word"]!r} is listed but never used in the lesson')
        words = []
        for w in L['words']:
            e = (self.lex.get(w['word']) or [{'pos': '', 'etymology': {}}])[0]
            words.append({'word': w['word'], 'en': md(w['en']), 'from': html(rd.etym_md(e['etymology'])),
                          'card': not self.pos(w['word']) & {'part', 'pfx', 'suf'}})
        self.check_md(L, '**' + L['stamp'] + '**', 'stamp')
        return {k: L[k] for k in ('number', 'part', 'id', 'title', 'can', 'stamp')} | \
            {'words': words, 'body': body, 'practice': practice}

    def build(self):
        parts = {p['number'] for p in self.index['parts']}
        out = []
        for n, L in enumerate(self.lessons, 1):
            if L['number'] != n or not L['file'].startswith(f'{n:02d}-') or L['file'] != f'{n:02d}-{L["id"]}.json':
                self.err(L, f'should be lesson {n}, named {n:02d}-{L["id"]}.json')
            if L['part'] not in parts:
                self.err(L, f'part {L["part"]} is not in index.json')
            out.append(self.lesson(L))
        return {'parts': self.index['parts'], 'lessons': out}


def md(text):
    """Lesson Markdown -> HTML: **Ringa** becomes <b>, with particles and prefixes in their ink; *x* becomes <i>."""
    t = text.replace('&', '&amp;').replace('<', '&lt;')

    def bold(m):
        w = m.group(1)
        kind = ('r' if w.lower() in particles() else 'x' if re.fullmatch(r'-?[a-z]+-|-[a-z]+', w) else '')
        return f'<b class="{kind}" lang="art">{w}</b>' if kind else f'<b lang="art">{w}</b>'
    t = re.sub(r'\*\*([^*]+)\*\*', bold, t)
    return re.sub(r'\*([^*]+)\*', r'<i>\1</i>', t)


_PARTICLES = None


def particles():
    global _PARTICLES
    if _PARTICLES is None:
        _PARTICLES = {e['word'] for e in rd.lexicon().entries if 'part' in rd.pos_list(e['pos'])}
    return _PARTICLES


# ------------------------------------------------------------------ the lessons as Markdown
def markdown():
    index, lessons = load()
    out, key = [], []
    for L in lessons:
        part = next(p for p in index['parts'] if p['number'] == L['part'])
        if L is lessons[0] or lessons[lessons.index(L) - 1]['part'] != L['part']:
            out += [f'## Part {part["number"]}: {part["title"]}', '', part['about'], '']
        out += [f'### Lesson {L["number"]}. {L["title"]}', '', f'You will be able to {L["can"]}.', '',
                '**New words:** ' + ' · '.join(f'*{w["word"]}* {w["en"].replace("*", "")}' for w in L['words']), '']
        for b in L['body']:
            if 'p' in b:
                out += [b['p'], '']
            elif 'say' in b:
                out += ['Say aloud: ' + ' · '.join(b['say']), '']
            elif 'ri' in b:
                out += [f'- **{b["ri"]}** — {b["en"]}', '']
            elif 'tip' in b:
                out += [f'> *{b["tip"]}* — {b["text"]}', '']
            elif 'table' in b:
                out += ['| ' + ' | '.join(b['table']) + ' |', '|' + '---|' * len(b['table'])]
                out += ['| ' + ' | '.join(r) + ' |' for r in b['rows']] + ['']
            elif 'talk' in b:
                out += [f'*{b["talk"]}*', '']
                out += [f'- {x["who"] + ": " if x.get("who") else ""}**{x["ri"]}** — {x["en"]}' for x in b['lines']] + ['']
        out += ['**Practice**', '']
        answers = []
        for k, x in enumerate(L['practice'], 1):
            if x['do'] == 'pick':
                opts = sorted(x['options'], key=lambda o: o.replace('*', '').lower())
                out.append(f'{k}. {x["q"]} ({" / ".join(opts)})')
                answers.append(f'{k}. {x["options"][x["answer"]]}. {x["why"]}'.replace('..', '.').replace('?.', '?').replace('!.', '!').replace('.**.', '.**').replace('!**.', '!**').replace('?**.', '?**'))
            else:
                out.append(f'{k}. Say it in Ringa: {x["en"]}')
                answers.append(f'{k}. **{x["ri"]}**')
        out.append('')
        key += [f'### Answers to lesson {L["number"]}', ''] + answers + ['']
    return '\n'.join(out + ['## Answer key', ''] + key).rstrip()


def main():
    c = Course()
    data = c.build()
    for e in c.errors:
        print('FAIL', e)
    if c.errors:
        print(f'course: {len(c.errors)} problem(s)')
        return 1
    n = sum(len(L['practice']) for L in data['lessons'])
    print(f'course: {len(data["lessons"])} lessons, {len(c.taught)} words taught, {n} exercises: OK')
    if '--check' not in sys.argv:
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        with open(OUT, 'w', encoding='utf-8') as fh:
            json.dump(data, fh, ensure_ascii=False)
    return 0


if __name__ == '__main__':
    sys.exit(main())
