#!/usr/bin/env python3
"""Build the data behind the word pages (/word/kato) and the word of the day.

Usage: python3 tools/build_words.py        (tools/build_site.py runs it too)

Writes, into site/src/lib/generated/ (none of it is kept in git):
  words/<letter>.json   one object per spelling, split by first letter so that a page only
                        loads a small file; prefixes and suffixes are in words/affix.json
  daily.json            the words that may be the word of the day

A page belongs to a spelling, not to an entry: homonyms (baru "bear" and baru "ball") are the
numbered senses of one page. The keys are short because the files go to the browser; they are
listed at pages() below.

Example sentences are never made up here. They are collected from
  data/texts/, data/course/ and data/phrasebook.json, when the repository has them,
  data/examples.json, sentences written for the words that the others leave out,
  the lines of the Texts page and ringa/04-lessons.md, when it does not, and
  the example sentences in ringa/*.md and in the dictionary itself.
A sentence counts for a word when the word is in it, with or without prefixes and suffixes.
"""
import collections, json, os, re, shutil

import ringa_data as rd
from check_ringa import neighbours

GEN = os.path.join(rd.ROOT, 'site', 'src', 'lib', 'generated')
OUT = os.path.join(GEN, 'words')
DOCS = os.path.join(rd.ROOT, 'ringa')
TEXTS_PAGE = os.path.join(rd.ROOT, 'site', 'src', 'routes', 'texts', '+page.svelte')

MAX_EXAMPLES = 6
PREFIXES = ('nyu', 'zo', 'zi', 'ju')
SUFFIXES = ('esu', 'ji')
SEX = 'Sex & intimacy'

# Not for the word of the day: whole sections, and any word with a sense like these.
# A word is also left out when such a section lists it as a cross-reference (kato).
OFF_SECTIONS = re.compile(r'gender|sex|grammar|sample', re.I)
OFF_MEANINGS = re.compile(
    r'\b(vulgar|casual|slang|swear|curse|sex|sexual|sexy|erotic|genitals?|anus|penis|vulva|vagina|testicles?|breasts?|'
    r'buttocks|butt|bottom|naked|nude|porn\w*|prostitut\w*|rape|rapist|suicide|murder\w*|kill\w*|tortur\w*|slur|nazi|'
    r'poop|shit|feces|faeces|excrement|urine|pee|piss|fart|vomit|corpse|terror\w*|die|death|dead|war|bomb|weapon|gun|shoot|drugs?|slave\w*)\b', re.I)


# ------------------------------------------------------------------ taking words apart
def tokens(text):
    return re.findall(r"[A-Za-z][A-Za-z'\-]*[A-Za-z']|[A-Za-z]", text)


def split_word(tok, words):
    """'nyuzoveda' -> ['nyu-', 'zo-', 'veda'], 'un-esu' -> ['un', '-esu'], 'du-deka' -> ['du', 'deka'];
    None when it is not made of dictionary words."""
    tok = tok.lower()
    if tok in words:
        return [tok]
    if tok.startswith('in-'):
        rest = split_word(tok[3:], words)
        return rest and ['in-'] + rest
    for p in PREFIXES:
        if tok.startswith(p):
            rest = split_word(tok[len(p):].lstrip('-'), words) if len(tok) > len(p) else None
            if rest:
                return [p + '-'] + rest
    for s in SUFFIXES:
        if tok.endswith(s) and len(tok) > len(s):
            rest = split_word(tok[:-len(s)].rstrip('-'), words)
            if rest:
                return rest + ['-' + s]
    if '-' in tok:
        parts = [split_word(t, words) for t in tok.split('-') if t]
        if parts and all(parts):
            return [x for p in parts for x in p]
    return None


# ------------------------------------------------------------------ collecting sentences
def pairs(obj, ri, en):
    """Every {ri: ..., en: ...} object anywhere inside a JSON file."""
    if isinstance(obj, dict):
        if isinstance(obj.get(ri), str) and isinstance(obj.get(en), str):
            yield obj[ri], obj[en]
        for v in obj.values():
            yield from pairs(v, ri, en)
    elif isinstance(obj, list):
        for v in obj:
            yield from pairs(v, ri, en)


def json_files(folder):
    d = os.path.join(rd.DATA, folder)
    for name in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if re.match(r'\d\d-.*\.json$', name):
            yield rd.load(f'{folder}/{name}')


def js_strings(src):
    """The '...' and "..." strings of a line of JavaScript."""
    return [re.sub(r'\\(.)', r'\1', a or b) for a, b in re.findall(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"", src)]


def text_sentences():
    found = False
    for t in json_files('texts'):
        found = True
        for ri, en in pairs(t, 'ri', 'en'):
            yield ri, en, t['english'], f'/texts/{t["id"]}'
    if found:
        return
    here = None                               # the texts still live in the page itself
    for line in open(TEXTS_PAGE, encoding='utf-8'):
        head = re.match(r"\s*\{ id: '([^']+)', title: '([^']+)'", line)
        if head:
            here = head.groups()
        elif here and line.startswith('      ['):
            s = js_strings(line)
            if len(s) == 3:
                yield s[0], s[2], here[1], f'/texts#{here[0]}'


def clean_md(s):
    return re.sub(r'\s+', ' ', re.sub(r'[*`]', '', s)).strip()


def md_sentences(text, words):
    """'**Ringa.** — English' and table rows with a Ringa cell and an English last cell."""
    def ringa(s):
        t = tokens(clean_md(s))
        return len(t) > 1 and not re.search(r'[=+/|→—…()\[\]]|\.\.\.', s) and all(split_word(x, words) for x in t)

    def remark(en):                           # 'Good morning! (morning-good)' -> 'Good morning!'
        return re.sub(r'\s*\([^)]*\)$', '', en.strip())

    lines = text.split('\n')
    header = ''
    for i, line in enumerate(lines):
        if '{{' in line or line.startswith('#'):
            continue
        if line.startswith('|'):
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            if not lines[i - 1].startswith('|'):
                header = cells[-1]
            hits = [c for c in cells[:-1] if ringa(c)]
            if header in ('Meaning', 'English') and hits and not ringa(cells[-1]) and remark(clean_md(cells[-1])):
                yield clean_md(hits[0]), remark(clean_md(cells[-1]))
            continue
        for m in re.finditer(r'(\*\*|\*)([^*]+)\1:? — ([^*]+)', line):
            ri = m.group(2).strip().rstrip(':')
            # the translation ends at a separator dot, at the next sentence's Ringa or at a remark in brackets
            en = re.split(r'\s+·|\s+→|(?<=[.!?])\s+\(', m.group(3))[0].strip(' ;,')
            en = remark(re.sub(r'^"([^"]*)"\.?$', r'\1', en))
            whole = re.search(r'[.!?]$', ri)
            if whole:                         # as many sentences as the Ringa has; the rest is explanation
                n = len(re.findall(r'[.!?](?=\s|$)', ri))
                en = remark(' '.join(re.split(r'(?<=[.!?])\s+(?=[A-Z])|(?<=\))\.\s+', en)[:n]))
            else:
                en = remark(re.split(r'\.\s', en)[0].rstrip('.'))
            # brackets left open, or a pattern explained rather than a sentence translated
            if not en or en[0] == '"' or en.count('"') % 2 or en.count('(') != en.count(')') or (whole and en[0].islower()):
                continue
            if ringa(ri):
                yield clean_md(ri), en


def doc_sentences(words):
    names = {'01-phonology': 'Phonology', '02-grammar': 'Grammar', '05-reference': 'Quick reference',
             '06-script': 'Shibo script', '07-gender': 'Gender'}
    for name, label in names.items():
        path = os.path.join(DOCS, name + '.md')
        if os.path.exists(path):
            for ri, en in md_sentences(open(path, encoding='utf-8').read(), words):
                yield ri, en, label, f'/ringa/{name}'


def lesson_sentences(words):
    found = False
    for t in json_files('course'):
        found = True
        for ri, en in pairs(t, 'ri', 'en'):
            yield ri, en, f'Lesson {t["number"]}: {t["title"]}', f'/learn/{t["id"]}'
    if found:
        return
    text = open(os.path.join(DOCS, '04-lessons.md'), encoding='utf-8').read()
    for part in re.split(r'^## (?=Lesson)', text, flags=re.M)[1:]:
        n = re.match(r'Lesson (\d+)', part).group(1)
        for ri, en in md_sentences(part.split('\n## ')[0], words):
            yield ri, en, f'Lesson {n}', f'/learn#l{n}'


def phrase_sentences():
    if os.path.exists(os.path.join(rd.DATA, 'phrasebook.json')):
        for theme in rd.load('phrasebook.json')['themes']:
            for ri, en in pairs(theme, 'ringa', 'english'):
                yield re.sub(r'[\[\]]', '', ri), re.sub(r'[\[\]]', '', en), f'Phrasebook: {theme["title"]}', '/downloads'


def own_sentences():
    """The sentences written for one word each. tools/check_examples.py checks them."""
    for ex in rd.load('examples.json')['examples']:
        yield ex['ri'], ex['en'], 'Everyday sentence', None


def entry_sentences(lex):
    for e in lex.entries:
        if e.get('example') and '...' not in e['example']['ringa']:
            yield clean_md(e['example']['ringa']), clean_md(e['example']['english'].split(';')[0]), 'Dictionary', None


def sentences(lex, words):
    """All different sentences, best sources first: dicts r, e (English), src, href, parts ([token, split]), rank."""
    out, seen = [], set()
    sources = (text_sentences(), lesson_sentences(words), phrase_sentences(), own_sentences(), doc_sentences(words), entry_sentences(lex))
    for rank, source in enumerate(sources):
        for ri, en, src, href in source:
            ri, en = ri.strip(), clean_md(en)
            key = re.sub(r"[^a-z' ]", '', ri.lower())
            toks = tokens(ri)
            if key in seen or len(toks) < 2:
                continue
            seen.add(key)
            # a capitalised word that is not in the dictionary is a name
            parts = [(t, split_word(t, words)) for t in toks]
            if any(p is None and not t[0].isupper() for t, p in parts):
                continue
            out.append(dict(r=ri, e=en, src=src, href=href, parts=parts, rank=rank))
    return out


# ------------------------------------------------------------------ which homonym is it?
def sense_of(word, senses, s, lex):
    """The index of the sense a sentence uses, or None when a script cannot tell."""
    if word == 'ya':                          # "yes" opens a sentence, "right?" closes one
        closes = re.search(r'\bya\s*[?!.]?$', s['r'], re.I) and not re.match(r'ya\b', s['r'], re.I)
        pos = 'part' if closes else 'interj' if re.search(r'(^|[.!?]\s+)ya\b', s['r'], re.I) else None
        return next((i for i, e in enumerate(senses) if e['pos'] == pos), None)
    if word == 'dato':                        # after a verb or a description it closes a clause, else it points
        toks = [p for _, p in s['parts']]
        at = next(i for i, p in enumerate(toks) if p and word in p)
        before = toks[at - 1] if at else None
        kinds = {k for e in lex.by_word.get(before[-1], []) for k in rd.pos_list(e['pos'])} if before else set()
        pos = 'conj' if kinds & {'v', 'adj', 'int'} or before == ['kue'] else 'det'
        return next((i for i, e in enumerate(senses) if e['pos'] == pos), None)
    english = set(re.findall(r'[a-z]+', s['e'].lower()))
    english |= {w[:-1] for w in english if w.endswith('s')}
    hits = [i for i, e in enumerate(senses) if english & set(re.findall(r'[a-z]{3,}', re.sub(r'\(.*?\)', '', e['meaning'].lower())))]
    return hits[0] if len(hits) == 1 else None


def pick(cands):
    """The best few: readable length first, then as many different sources as possible."""
    def cost(s):
        n = len(s['parts'])
        return s['rank'] * 1.5 + abs(n - 5.5) * .6 + (4 if n < 3 else 0) + (0 if s['form'] is None else .3) + (2 if s['r'].count('“') != s['r'].count('”') else 0)
    left, out, used = list(cands), [], collections.Counter()
    while left and len(out) < MAX_EXAMPLES:
        best = min(left, key=lambda s: (cost(s) + 2.5 * used[s['src']], s['r']))
        left.remove(best)
        used[best['src']] += 1
        out.append(best)
    return out


# ------------------------------------------------------------------ related words
def short(meaning):
    """The first gloss of a meaning, for lists: 'cat; pussy (...)' -> 'cat'."""
    m = clean_md(re.sub(r'\s*\([^)]*\)', '', meaning))
    return re.split(r'[;,]', m)[0].strip() or clean_md(meaning)


def polite(meaning):
    """A meaning without its slang senses, for the picture and title a shared link shows: 'cat; pussy (vulva;
    casual, vulgar)' -> 'cat'. A word that has only slang senses keeps them."""
    parts = re.split(r';\s*(?![^(]*\))', meaning)
    keep = [p for p in parts if not re.search(r'\b(vulgar|casual|slang)\b', p)]
    return '; '.join(keep or parts)


def source_forms(e):
    """{(language, word)} an entry cites, without glosses."""
    out = set()
    for code, val in e['etymology'].items():
        if code != 'comment':
            for form in re.split(r',\s+', re.sub(r'\([^)]*\)|"[^"]*"', '', val)):
                if len(form.strip(' *')) > 2:
                    out.add((code, form.strip(' *').lower()))
    return out


def root_links(lex):
    """word -> words built from it or from the same root. Two entries count as one root when an
    etymology says so, or when they cite the same word in two or more languages (one could be chance:
    English "lie" is under both rugen and rige)."""
    links = collections.defaultdict(list)

    def add(a, b):
        if a != b:
            for x, y in ((a, b), (b, a)):
                if y not in links[x]:
                    links[x].append(y)
    for e in lex.entries:
        for part in re.split(r'[.;]', e['etymology'].get('comment', '')):
            if re.search(r'unrelated|neighbour|never|one letter|vowel', part, re.I):
                continue
            for w in re.findall(r'\*([^*]+)\*', part):
                if len(w) > 2 and w in lex.by_word:
                    add(e['word'], w)
    by_form = collections.defaultdict(list)
    for i, e in enumerate(lex.entries):
        for f in source_forms(e):
            by_form[f].append(i)
    shared = collections.Counter()
    for ids in by_form.values():
        for a in range(len(ids)):
            for b in range(a + 1, len(ids)):
                shared[ids[a], ids[b]] += 1
    for (a, b), n in sorted(shared.items()):
        if n > 1:
            add(lex.entries[a]['word'], lex.entries[b]['word'])
    return links


# ------------------------------------------------------------------ putting it together
def etymology(e):
    """[[languages, forms as HTML], ...]: languages that cite the same form share a row."""
    rows = {}
    for code, val in e['etymology'].items():
        if code != 'comment':
            rows.setdefault(val, []).append(rd.languages()[code]['name'])
    from build_site import html
    return [[langs, html(rd._italic_value(val))] for val, langs in rows.items()]


def pages(lex):
    """word -> its page:
      w word, prev and next (alphabetical neighbours)
      s senses: pos, m meaning (HTML), c the meaning without slang if it has any, sec section, part of the dictionary, sub heading, ety rows, note (HTML), n usage note (HTML)
      ex examples: r Ringa, e English, t the word as it stands there, f its parts if it has any,
         src and href where it is from, l the words behind its other built forms (0 = a name), s index of the sense when there is more than one
      set the other words of its gender set, root words from the same root, near words listed next to
         it, mix words one letter away; each a list of [word, short meaning]"""
    from build_site import html
    words = set(lex.by_word)
    order = sorted(words, key=lambda w: (w.strip('-'), w))
    links = root_links(lex)
    part_of = {sec['number']: sec['part'] for sec in lex.sections}
    sets, block_of, sub_of = collections.defaultdict(list), {}, {}
    for e in lex.entries:
        if e.get('genderSet'):
            sets[e['genderSet']].append(e['word'])
    for sec in lex.sections:
        heading = None
        for b in sec['blocks']:
            heading = b.get('heading', heading)
            own = [e['word'] for e in b.get('entries', []) if 'see' not in e]
            for e in b.get('entries', []):
                if 'see' not in e:
                    block_of[e['word'], e.get('homonym')] = own
                    sub_of[e['word'], e.get('homonym')] = heading

    explicit = {e['word'] for e in lex.entries if e['sectionTitle'] == SEX or re.search(r'\banus|\bsex', short(e['meaning']))}
    uses = collections.defaultdict(list)
    for s in sentences(lex, words):
        inside = {p for _, parts in s['parts'] for p in parts or []}
        for t, parts in s['parts']:
            for p in dict.fromkeys(parts or []):
                # a sentence about sex is shown for the words about sex, not for its everyday words
                if (inside & explicit and p not in explicit) or any(u['r'] == s['r'] for u in uses[p]):
                    continue
                uses[p].append(dict(s, tok=t, form=parts if len(parts) > 1 else None))

    out = {}
    for i, w in enumerate(order):
        senses = sorted(lex.by_word[w], key=lambda e: e.get('homonym', 0))
        page = dict(w=w, prev=order[i - 1], next=order[(i + 1) % len(order)], s=[], ex=[])
        for e in senses:
            key = (w, e.get('homonym'))
            sense = dict(pos='/'.join(rd.POS_NAMES.get(p, p) for p in rd.pos_list(e['pos'])), m=html(e['meaning']),
                         sec=e['sectionTitle'], part=part_of[e['section']], ety=etymology(e))
            if polite(e['meaning']) != e['meaning']:
                sense['c'] = html(polite(e['meaning']))
            if sub_of[key]:
                sense['sub'] = sub_of[key]
            if 'comment' in e['etymology']:
                sense['note'] = html(e['etymology']['comment'])
            if e.get('note'):
                sense['n'] = html(e['note'])
            page['s'].append(sense)
        if len(senses) > 1:
            by_sense = collections.defaultdict(list)
            for s in uses[w]:
                by_sense[sense_of(w, senses, s, lex)].append(s)
            chosen = [(k, s) for k in sorted(by_sense, key=lambda k: 9 if k is None else k)
                      for s in pick(by_sense[k])[:4 if k is not None else 2]]
        else:
            chosen = [(None, s) for s in pick(uses[w])]
        for k, s in chosen:
            ex = dict(r=s['r'], e=s['e'], t=s['tok'], src=s['src'])
            if s['href']:
                ex['href'] = s['href']
            if s['form']:
                ex['f'] = s['form']
            built = {t.lower(): p and next((x for x in p if '-' not in x), p[0]) for t, p in s['parts']}
            built = {t: root or 0 for t, root in built.items() if t != root}
            if built:
                ex['l'] = built
            if k is not None:
                ex['s'] = k
            page['ex'].append(ex)

        def listed(ws):
            return [[x, '; '.join(dict.fromkeys(short(e['meaning']) for e in lex.by_word[x]))] for x in ws]
        gender = [x for e in senses for x in sets.get(e.get('genderSet'), []) if x != w]
        roots = [x for x in links.get(w, []) if x not in gender]
        near = []
        for e in senses:
            block = block_of[w, e.get('homonym')]
            at = block.index(w)
            start = max(0, min(at - 4, len(block) - 9))
            near += [x for x in block[start:start + 9] if x != w and x not in gender + roots + near]
        near = near[:8]
        mix = [] if '-' in w else sorted(
            (x for x in words if '-' not in x and x not in gender + roots and len(w) > 2 and len(x) > 2 and neighbours(w, x)),
            key=lambda x: (len(x) != len(w), x[0] != w[0], x))[:6]
        for k, ws in (('set', gender), ('root', roots), ('near', near), ('mix', mix)):
            if ws:
                page[k] = listed(ws)
        out[w] = page
    return out


def daily_words(lex):
    """Words fit for the word of the day on the home page."""
    off = set()
    for sec in lex.sections:
        if OFF_SECTIONS.search(sec['title']):
            off |= {e.get('word') or e['see'] for e in lex.section_entries(sec)}
    off |= {e['word'] for e in lex.entries if OFF_MEANINGS.search(e['meaning'])}
    return [w for w in lex.words if '-' not in w and w not in off]


def bucket(word):
    """The file a word is in; site/src/lib/words.js has the same rule."""
    return 'affix' if '-' in word else word[0]


def main():
    lex = rd.lexicon()
    data = pages(lex)
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    files = collections.defaultdict(dict)
    for w, p in data.items():
        files[bucket(w)][w] = p
    for name, part in files.items():
        with open(os.path.join(OUT, name + '.json'), 'w', encoding='utf-8') as fh:
            fh.write(json.dumps(part, ensure_ascii=False, separators=(',', ':')) + '\n')
    daily = daily_words(lex)
    with open(os.path.join(GEN, 'daily.json'), 'w', encoding='utf-8') as fh:
        fh.write(json.dumps(daily, ensure_ascii=False, separators=(',', ':')) + '\n')
    shown = sum(1 for p in data.values() if p['ex'])
    print(f'{len(data)} word pages, {shown} with example sentences; {len(daily)} words of the day')


if __name__ == '__main__':
    main()
