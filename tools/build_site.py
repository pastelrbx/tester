#!/usr/bin/env python3
"""Build the data files for the Ringa website (the SvelteKit app in site/).

Usage: python3 tools/build_site.py

Reads the dictionary from data/lexicon/ (via tools/ringa_data.py) and writes:
  site/src/lib/generated/lexicon.json   the dictionary, one object per entry
  site/src/lib/generated/rules.json     data/phonology.json, data/languages.json and the
                                        dictionary sections ({phonology, languages, sections}),
                                        for the Suggest page (site/src/lib/ringa-check.js and
                                        its category list)
and copies the Shibo fonts into site/src/lib/generated/fonts/. None of it is kept in git.
Run it after any edit in data/ (after tools/check_ringa.py passes).
At the end it runs tools/build_words.py, which makes the data of the word pages.

Each entry: word, pos, posName, meaning and etym (HTML, <i> for italics),
etymology (the source object from data/, language code -> word), section,
group (the sub-heading inside the section, if any), also (other sections that
list it as a cross-reference, e.g. kato under Sex & intimacy), related (the other words of
its gender set), and gender when it has one.
"""
import json, os, re, shutil

import ringa_data as rd

SITE = os.path.join(rd.ROOT, 'site')
GEN = os.path.join(SITE, 'src', 'lib', 'generated')
FONT_OUT = os.path.join(GEN, 'fonts')
FONTS = os.path.join(rd.ROOT, 'ringa', 'font')


def html(md):
    """Markdown fragment -> plain text with *italics* kept as <i>."""
    md = re.sub(r'\*\*([^*]+)\*\*', r'\1', md)
    md = re.sub(r'\*([^*]+)\*', r'<i>\1</i>', md)
    md = md.replace('`', '').replace('\\*', '*')
    return md.strip()


def entries():
    lex = rd.lexicon()
    sets = {}
    for e in lex.entries:
        if e.get('genderSet'):
            sets.setdefault(e['genderSet'], []).append(e['word'])
    also = {}                                 # word -> other sections that list it as a cross-reference
    for sec in lex.sections:
        for e in lex.section_entries(sec):
            if 'see' in e:
                k = (e['see'], e.get('homonym'))
                if sec['title'] not in also.setdefault(k, []):
                    also[k].append(sec['title'])
    out = []
    for sec in lex.sections:
        group = None
        for b in sec['blocks']:
            if 'heading' in b:
                group = b['heading']
            for e in b.get('entries', []):
                if 'see' in e:
                    continue          # listed once, in its home section
                pos = rd.pos_str(e['pos'])
                item = dict(word=e['word'], pos=pos,
                            posName='/'.join(rd.POS_NAMES.get(p, p) for p in rd.pos_list(e['pos'])),
                            meaning=html(e['meaning']), etym=html(rd.etym_md(e['etymology'])),
                            etymology=e['etymology'], section=sec['title'],
                            related=[w for w in sets.get(e.get('genderSet'), []) if w != e['word']])
                if group:
                    item['group'] = group
                more = [t for t in also.get((e['word'], e.get('homonym')), []) if t != sec['title']]
                if more:
                    item['also'] = more
                if e.get('gender'):
                    item['gender'] = e['gender']
                out.append(item)
    return out


def main():
    data = entries()
    os.makedirs(GEN, exist_ok=True)
    os.makedirs(FONT_OUT, exist_ok=True)
    with open(os.path.join(GEN, 'lexicon.json'), 'w', encoding='utf-8') as fh:
        fh.write(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    # the number of words every page shows: the rule of rd.lexicon().count() (site/src/lib/count.js is its JS copy)
    rules = {'words': rd.lexicon().count(), 'phonology': rd.phonology(), 'languages': rd.languages(),
             'sections': [{'number': s['number'], 'title': s['title'], 'part': s['part'],
                           'partTitle': rd.part_title(s['part']), 'label': label}
                          for label, s in rd.categories().items()]}
    with open(os.path.join(GEN, 'rules.json'), 'w', encoding='utf-8') as fh:
        fh.write(json.dumps(rules, ensure_ascii=False) + '\n')
    for font in ('Shibo-Regular.woff2', 'Shibo-Sans.woff2', 'ShiboLatin-Regular.woff2', 'ShiboLatin-Sans.woff2'):
        shutil.copy(os.path.join(FONTS, font), os.path.join(FONT_OUT, font))
    print(f'{len(data)} dictionary entries, {rules["words"]} words -> site/src/lib/generated/')
    import build_words                        # here, because it uses html() from this file
    build_words.main()


if __name__ == '__main__':
    main()
