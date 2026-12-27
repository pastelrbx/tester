#!/usr/bin/env python3
"""Check the reading texts in data/texts/ and build the data for the Texts pages.

Usage: python3 tools/build_texts.py           check, then write site/src/lib/generated/texts.json
       python3 tools/build_texts.py --gloss   also print every line with its gloss, for proofreading

Every word must be in the dictionary (after removing zo- zi- nyu- ju- in- and -ji -esu) or be
a name listed in the text's "names", so a text can't drift away from the dictionary. The gloss
under each word is made from the dictionary's first meaning; "gloss" in a text or a line
overrides it. Each clause is also checked against the rules of ringa/02-grammar.md that a
machine can check:
  * su, obu, tema, na, bi and de follow a noun phrase, never the start or another particle;
  * verb prefixes come in the order nyu- zo-/zi-, and only on verbs and descriptions;
  * numbers and amounts come before the noun, adjectives after it;
  * the verb ends its clause (casual or poetic lines included);
  * a question word needs kue.
"""
import json, os, re, sys

import check_ringa
import ringa_data as rd

TEXTS = os.path.join(rd.DATA, 'texts')
OUT = os.path.join(rd.ROOT, 'site', 'src', 'lib', 'generated', 'texts.json')

GRAMMAR = {'su': 'SUBJ', 'obu': 'OBJ', 'tema': 'TOPIC', 'de': 'OF', 'na': 'TO', 'bi': 'BY', 'kue': 'Q',
           'anka': 'also', 'po': 'PLEASE', 'dato': 'that', 'e': 'and'}
PREFIX = {'nyu': 'NOT', 'zo': 'PAST', 'zi': 'FUT', 'ju': 'PL'}
CASE = {'su', 'obu', 'tema', 'na', 'bi', 'de'}
NUMBER = {'1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight',
          '9': 'nine', '10': 'ten', '100': 'hundred', '1000': 'thousand'}
# grammar words that end a clause after the verb
TAIL = {'po', 'kue', 'ya', 'aga', 'wen', 'kauza', 'e', 'dato'}
QUESTION = {'wi', 'wara', 'wato', 'wa', 'hu'}
TOKEN = re.compile(r"([^A-Za-z]*)([A-Za-z]+(?:-[A-Za-z]+)*)([^A-Za-z\s“‘(]*)")


def lexicon():
    out = {}
    for e in rd.lexicon().entries:
        out.setdefault(e['word'], []).append(e)
    return out


def first_sense(meaning):
    """'mother, mom' -> 'mother'; 'person (the everyday word)' -> 'person'."""
    m = re.sub(r'\([^)]*\)', '', meaning.replace('*', ''))
    return re.split(r'[,;:]', m)[0].strip()


def analyse(word, lex, names):
    """-> dict(root, pre, suf, loc, entry, name) or None when the word is unknown."""
    if word in names:
        return dict(root=word, pre=[], suf='', loc=False, entry=None, name=True)
    w, loc = word, False
    if w.lower().startswith('in-'):
        w, loc = w[3:], True
        if w in names:
            return dict(root=w, pre=[], suf='', loc=True, entry=None, name=True)
    w = w.lower()

    def stem(s):
        if s in lex:
            return s, ''
        for suf in ('esu', 'ji'):
            if s.endswith(suf) and s[:-len(suf)] in lex:
                return s[:-len(suf)], suf
        return None
    for pattern in ('', 'ju', '(nyu)?(zo|zi)?(ju)?'):
        m = re.match(pattern, w)
        if m:
            hit = stem(w[m.end():])
            if hit:
                pre = [g for g in m.groups() if g] if m.groups() else ([pattern] if pattern else [])
                return dict(root=hit[0], pre=pre, suf=hit[1], loc=loc, entry=lex[hit[0]], name=False)
    return None


def gloss(word, a, over, first):
    """The gloss under a word; `first` says it opens its clause (ya "yes" or "right?")."""
    if word in over:
        return over[word]
    if word.lower() in over:
        return over[word.lower()]
    if a['name']:
        g = a['root']
    elif a['root'] in over:
        g = over[a['root']]
    else:
        g = GRAMMAR.get(a['root']) or first_sense(a['entry'][0]['meaning'])
        g = NUMBER.get(g, g)
        if a['root'] == 'ya':
            g = 'yes' if first else 'RIGHT?'
    if a['suf'] == 'ji':
        g += '-ADJ'
    if a['suf'] == 'esu':
        g += '-ORDINAL'
    for p in reversed(a['pre']):
        g = PREFIX[p] + '-' + g
    return ('in-' if a['loc'] else '') + g


def pos(a):
    return set() if a['name'] else {p for e in a['entry'] for p in rd.pos_list(e['pos'])}


def check_clause(toks):
    """Yield problems in one clause: a list of (word, analysis)."""
    roots = [a['root'] for _, a in toks]
    words = ' '.join(w for w, _ in toks)
    for i, (w, a) in enumerate(toks):
        r, ps = a['root'], pos(a)
        prev = toks[i - 1][1] if i else None
        if r in CASE and not a['pre'] and prev is not None and prev['root'] in CASE | {'anka'}:
            yield f'{w!r} follows another particle in "{words}"'
        if {'zo', 'zi', 'nyu'} & set(a['pre']) and 'v' not in ps:
            if prev is None or prev['root'] != 'su':
                yield f'{w!r}: a verb prefix on a word that is neither a verb nor the start of a description in "{words}"'
        if prev is not None and not a['name'] and not a['loc'] and 'n' in ps and not a['pre'] \
                and 'adj' in pos(prev) and prev['root'] != 'hunga':
            yield f'adjective {prev["root"]!r} before the noun {w!r} in "{words}"'
        if i + 1 < len(toks) and ps & {'num', 'det'} and not a['suf'] and toks[i + 1][1]['root'] in {'obu', 'tema'} \
                and r != 'dato' and not (r == 'anda' and prev and prev['root'] == 'un') \
                and not ('num' in ps and prev and 'n' in pos(prev)):   # "that ...", "each other", "page ten"
            yield f'{w!r} has no noun after it in "{words}"'
    core = list(toks)
    while core and core[-1][1]['root'] in TAIL:
        core.pop()
    verbs = [i for i, (w, a) in enumerate(core) if 'v' in pos(a) and not a['loc']
             and not (i + 1 < len(core) and core[i + 1][1]['root'] in CASE | {'e', 'dato'})]
    # everything after a finite verb must be another verb (serial verbs)
    if verbs and any(i > verbs[0] and 'v' not in pos(core[i][1]) for i in range(verbs[0], len(core))):
        if core[verbs[0]][1]['pre'] and not {'dato', 'e', 'su'} & set(roots[verbs[0] + 1:]):
            yield f'the verb {core[verbs[0]][0]!r} does not end its clause in "{words}"'
    if 'obu' in roots and roots[-1] == 'obu':
        yield f'an object without a verb in "{words}"'


def build(path, lex, errors, show):
    d = rd.load(os.path.join('texts', path))
    names = d.get('names', {})
    known = {k for k in names if len(k) > 1} | {v for v in names.values() if v[:1].isupper()}
    over, used = d.get('gloss', {}), set()

    def line(text, extra=None):
        ov = {**over, **(extra or {})}
        toks, clause, end = [], [], 0
        def close():
            for p in check_clause(clause) if clause else ():
                errors.append(f'{path}: {p}')
            clause.clear()
        for m in TOKEN.finditer(text):
            if text[end:m.start()].strip():
                errors.append(f'{path}: can\'t read {text[end:m.start()]!r} in "{text}"')
            end = m.end()
            lead, w, tail = m.group(1).strip(), m.group(2), m.group(3)
            a = analyse(w, lex, known)
            if a is None:
                errors.append(f'{path}: {w!r} is not in the dictionary ("{text}")')
                continue
            used.update(k for k in ov if k in (w, w.lower(), a['root']))
            g = gloss(w, a, ov, not clause or bool(lead))
            t = dict(t=w, g=g, b=check_ringa.morae(w.lower().replace('-', '')))
            if lead:
                t['a'] = lead
            if tail:
                t['z'] = tail
            if a['name']:
                t['n'] = 1
            else:
                t['r'] = a['root']
                t['m'] = list(dict.fromkeys(e['meaning'].replace('*', '') for e in a['entry']))
                if a['pre']:
                    t['p'] = a['pre']
                if a['suf']:
                    t['s'] = a['suf']
                if a['loc']:
                    t['l'] = 1
            toks.append(t)
            if lead:
                close()
            clause.append((w, a))
            if tail:
                close()
        close()
        if text[end:].strip():
            errors.append(f'{path}: can\'t read the end of "{text}"')
        for sentence in re.findall(r'[^.!?]+[.!?]?', text):
            ws = set(re.findall(r'[a-z]+', sentence.lower()))
            if ws & QUESTION and 'kue' not in ws:
                errors.append(f'{path}: a question word without kue in "{sentence.strip()}"')
        if show:
            print('  ' + ' '.join(f'{t["t"]}:{t["g"]}' for t in toks))
        return toks

    if show:
        print(f'\n## {path}')
    d.pop('$schema', None)
    d['titleWords'] = line(d['title'])
    for b in d['blocks']:
        if 'heading' in b:
            b['heading']['words'] = line(b['heading']['ri'])
        for l in b['lines']:
            l['words'] = line(l['ri'], l.pop('gloss', None))
            if d['kind'] == 'dialogue' and l.get('who') not in names:
                errors.append(f'{path}: "{l["ri"]}" has no speaker')
            if show:
                print('      ' + l['en'])
    for k in set(over) - used:
        errors.append(f'{path}: the gloss for {k!r} is never used')
    d.pop('gloss', None)
    # beats (morae) set the reading time and the pace of "Read along"
    d['beats'] = sum(t['b'] for b in d['blocks'] for l in b['lines'] for t in l['words'])
    if not re.fullmatch(r'\d\d-' + re.escape(d['id']) + r'\.json', path):
        errors.append(f'{path}: the file name should end in {d["id"]}.json')
    return d


def main():
    lex, errors = lexicon(), []
    show = '--gloss' in sys.argv
    texts = [build(f, lex, errors, show) for f in sorted(os.listdir(TEXTS)) if f.endswith('.json')]
    ids = [t['id'] for t in texts]
    if len(set(ids)) != len(ids):
        errors.append('two texts share an id')
    if [t['level'] for t in texts] != sorted(t['level'] for t in texts):
        errors.append('the texts are not in order of level')
    for e in errors:
        print('FAIL', e)
    if errors:
        print(f'{len(errors)} problem(s)')
        return 1
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(json.dumps(texts, ensure_ascii=False) + '\n')
    print(f'{len(texts)} texts, every word in the dictionary -> site/src/lib/generated/texts.json')
    return 0


if __name__ == '__main__':
    sys.exit(main())
