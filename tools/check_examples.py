#!/usr/bin/env python3
"""Check the example sentences in data/examples.json, which tools/build_words.py shows on the word pages.

Usage: python3 tools/check_examples.py            check every sentence
       python3 tools/check_examples.py --gloss    also print each with its gloss, for proofreading
       python3 tools/check_examples.py --missing  list the words whose page has no example sentence yet

Each sentence is written for one dictionary word ("word") and must use it. All its words must be in
the dictionary, and each clause is held to the same grammar rules as the reading texts (see
tools/build_texts.py). Besides that:
  * su, obu and kue are where the sentence needs them: at most one su and one obu to a verb,
    no question word or question mark without kue, no kue without a question mark or dato;
  * no sentence is there twice, and no word has the same English twice.
"""
import collections, re, sys

import build_texts as bt
import ringa_data as rd


def analyse(word, lex, names):
    """bt.analyse(), and compound numbers: du-deka "twenty" counts as its last part."""
    a, parts = bt.analyse(word, lex, names), word.lower().split('-')
    if a is None and all('num' in rd.pos_list(e['pos']) for p in parts for e in lex.get(p, [{'pos': ''}])):
        a = bt.analyse(parts[-1], lex, names)
    return a


def clauses(text, lex, names, problem):
    """The clauses of a sentence as lists of (word, analysis), split at punctuation."""
    out, clause, end = [], [], 0
    for m in bt.TOKEN.finditer(text):
        if text[end:m.start()].strip():
            problem(f'can\'t read {text[end:m.start()]!r}')
        end = m.end()
        a = analyse(m.group(2), lex, names)
        if a is None:
            problem(f'{m.group(2)!r} is not in the dictionary')
            continue
        if m.group(1).strip() and clause:
            out.append(clause)
            clause = []
        clause.append((m.group(2), a))
        if m.group(3).strip():
            out.append(clause)
            clause = []
    if text[end:].strip():
        problem(f'can\'t read {text[end:]!r}')
    return out + [clause] if clause else out


def check(ex, lex, names, problem):
    parts = clauses(ex['ri'], lex, names, problem)
    if ex['word'] not in lex:
        problem(f'{ex["word"]!r} is not in the dictionary')
    elif not any(a['root'] == ex['word'] for c in parts for _, a in c):
        problem(f'does not use {ex["word"]!r}')
    for c in parts:
        for p in bt.check_clause(c):
            problem(p)
        roots = [a['root'] for _, a in c]
        # a clause inside another one (dato, aga, wen, kauza) or joined to it (e) has its own su and obu
        if not {'dato', 'aga', 'wen', 'kauza', 'e'} & set(roots):
            for particle in ('su', 'obu'):
                if roots.count(particle) > 1:
                    problem(f'{particle!r} twice in one clause')
    for s in re.findall(r'[^.!?]+[.!?]?', ex['ri']):
        words = set(re.findall(r'[a-z]+', s.lower()))
        if (words & bt.QUESTION or s.endswith('?')) and 'kue' not in words:
            problem('a question without kue')
        if 'kue' in words and 'dato' not in words and not s.endswith('?'):   # "I don't know where ..." ends in dato
            problem('kue without a question mark')
    if ex['ri'].count('?') != ex['en'].count('?'):
        problem(f'only one of the two languages asks a question ("{ex["en"]}")')
    if not ex['ri'].lstrip('“')[0].isupper():
        problem('does not start with a capital letter')
    return parts


def main():
    data, lex, errors = rd.load('examples.json'), bt.lexicon(), []
    names = set(data['names'])
    for ex in data['examples']:
        parts = check(ex, lex, names, lambda p: errors.append(f'{ex["word"]}: {p} in "{ex["ri"]}"'))
        if '--gloss' in sys.argv:
            print(f'{ex["ri"]}\n  ' + ' | '.join(
                ' '.join(bt.gloss(w, a, {w: w} if a['root'] != w.lower() and '-' in w and not a['loc'] else {}, i == 0) for i, (w, a) in enumerate(c)) for c in parts) + f'\n  {ex["en"]}')
    for text, n in collections.Counter(ex['ri'].lower() for ex in data['examples']).items():
        if n > 1:
            errors.append(f'"{text}" is there {n} times')
    for (word, en), n in collections.Counter((ex['word'], ex['en']) for ex in data['examples']).items():
        if n > 1:
            errors.append(f'{word}: "{en}" is there {n} times')
    for name in names:
        if not any(re.search(rf'\b{name}\b', ex['ri']) for ex in data['examples']):
            errors.append(f'the name {name} is never used')
    for e in errors:
        print('FAIL', e)
    if errors:
        print(f'{len(errors)} problem(s)')
        return 1
    if '--missing' in sys.argv:
        import build_words
        pages = build_words.pages(rd.lexicon())
        print('No example sentence yet:', ', '.join(w for w, p in pages.items() if not p['ex']))
    print(f'{len(data["examples"])} example sentences for {len({ex["word"] for ex in data["examples"]})} words, '
          'every word in the dictionary')
    return 0


if __name__ == '__main__':
    sys.exit(main())
