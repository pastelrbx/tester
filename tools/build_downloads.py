#!/usr/bin/env python3
"""Build everything on the site's Downloads page from data/ and ringa/font/.

Usage: python3 tools/build_downloads.py
       (pip install jsonschema genanki reportlab fonttools; npm ci in site/ first, for the fonts)

"npm run build" in site/ runs this first, so the downloads are always as new as the site.
None of the output is kept in git:
  site/static/api/v1/dictionary.json         the dictionary, at an address that stays put
  site/static/api/v1/dictionary.schema.json  its JSON Schema (data/schema/api-dictionary.schema.json)
  site/static/api/v1/phrases.json            data/phrasebook.json with the Shibo spelling added
  site/static/files/ringa.apkg               Anki deck: words, sentences and Shibo signs
  site/static/files/ringa-dictionary.csv     the words as a table
  site/static/files/ringa-phrasebook*.pdf    see tools/build_phrasebook.py
  site/static/files/shibo-fonts.zip          the four fonts and how to install them
  site/static/files/Shibo*.ttf               the fonts one by one
  site/static/files/licences.txt             CC0 for Ringa, and the notices of the packages in the site
  site/src/lib/generated/downloads.json      sizes, numbers and samples for the page

The API is a promise to people we don't know: under /api/v1/ fields may be added, but never
renamed, removed or given another meaning. A change that breaks this belongs under /api/v2/, with
v1 still published. tools/test_downloads.py checks the file against its schema.

Anki matches notes by the ids made in guid(), so a newer deck updates a learner's cards and keeps
their progress. Never change guid(), the ids in ANKI or the order of the note fields.
"""
import csv, hashlib, io, json, os, re, shutil, sys, tempfile, zipfile

import build_phrasebook as pb
import ringa_data as rd
import shibo

SITE = 'https://pastelrbx.github.io/tester/'
REPO = 'https://github.com/pastelrbx/tester'
SHIBO_SANS_BY = 'banana00010'
STATIC = os.path.join(rd.ROOT, 'site', 'static')
API = os.path.join(STATIC, 'api', 'v1')
FILES = os.path.join(STATIC, 'files')
FONTS = os.path.join(rd.ROOT, 'ringa', 'font')
FONT_FILES = ['Shibo-Regular.ttf', 'Shibo-Sans.ttf', 'ShiboLatin-Regular.ttf', 'ShiboLatin-Sans.ttf']
# npm packages whose code or font files end up in the built site: their licences ask that the text goes along
PACKAGES = ['@fontsource/bagel-fat-one', '@fontsource/zen-maru-gothic', '@fontsource/m-plus-1-code',
            '@fontsource-variable/archivo',
            'svelte', '@sveltejs/kit', 'vite', 'esm-env', 'clsx', 'devalue']
SAMPLE_CARDS = ['kafe', 'hausu', 'gurashi', 'vagon', 'furen', 'gusuta', 'imogen', 'ribu']
SAMPLE_THEME = 'cafe'
ANKI = {'model': 1735000101, 'sign_model': 1735000102, 'deck': 1735000200}


# ------------------------------------------------------------------ the dictionary as data
def entry_id(e):
    """The word, with -2, -3 ... for its later homonyms, so a first homonym added later changes nothing."""
    n = e.get('homonym', 1)
    return e['word'] + (f'-{n}' if n > 1 else '')


def dictionary():
    lex = rd.lexicon()
    sets, also = {}, {}
    for e in lex.entries:
        if e.get('genderSet'):
            sets.setdefault(e['genderSet'], []).append(e['word'])
    for sec in lex.sections:
        for ref in lex.section_entries(sec):
            if 'see' in ref:
                titles = also.setdefault(entry_id(lex.resolve(ref)), [])
                if sec['title'] not in titles:
                    titles.append(sec['title'])
    out = []
    for e in lex.entries:
        sources = {k: pb.plain(v) for k, v in e['etymology'].items() if k != 'comment'}
        item = {'id': entry_id(e), 'word': e['word'], 'shibo': pb.to_shibo(e['word']), 'pos': rd.pos_list(e['pos']),
                'meaning': pb.plain(e['meaning']),
                'etymology': {'text': pb.plain(rd.etym_md(e['etymology'])), 'sources': sources}, 'topic': e['sectionTitle']}
        if 'comment' in e['etymology']:
            item['etymology']['comment'] = pb.plain(e['etymology']['comment'])
        if e.get('gloss'):
            item['gloss'] = pb.plain(e['gloss'])
        more = [t for t in also.get(item['id'], []) if t != e['sectionTitle']]
        if more:
            item['alsoIn'] = more
        if e.get('gender'):
            item['gender'] = e['gender']
        related = [w for w in sets.get(e.get('genderSet'), []) if w != e['word']]
        if related:
            item['related'] = related
        if e.get('example'):
            item['example'] = {k: pb.plain(v) for k, v in e['example'].items()}
        out.append(item)
    words = lex.count()
    return {'counts': {'words': words, 'affixes': len(lex.by_word) - words, 'entries': len(out)},
            'posNames': rd.POS_NAMES, 'languages': {k: v['name'] for k, v in rd.languages().items()},
            'topics': list(dict.fromkeys(e['topic'] for e in out)), 'entries': out}


def phrases(book):
    def phrase(p, swaps):
        slot = pb.SLOT.search(p['ringa'])
        item = {'id': p['id'], 'ringa': pb.plain(p['ringa']), 'shibo': pb.to_shibo(p['ringa']), 'english': pb.plain(p['english'])}
        if slot:
            item['slot'] = {'ringa': slot.group(1), 'english': pb.SLOT.search(p['english']).group(1), 'swap': swaps.get(p['id'], [])}
        return item
    return {'themes': [{'id': t['id'], 'title': t['title'], 'ringa': t['ringa'],
                        'phrases': [phrase(p, {s['for']: s['words'] for s in t.get('swap', [])}) for p in t['phrases']]}
                       for t in book['themes']]}


def write_api(name, title, body):
    """Write one API file, with a revision that changes only when the contents do."""
    revision = hashlib.sha256(json.dumps(body, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]
    doc = {'name': title, 'version': 1, 'revision': revision, 'site': SITE, 'source': REPO, 'license': 'CC0-1.0', **body}
    with open(os.path.join(API, name), 'w', encoding='utf-8') as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    return doc


# ------------------------------------------------------------------ Anki
CSS = """
@font-face { font-family: "Shibo"; src: url("_Shibo-Regular.ttf"); }
.card { font-family: "Zen Maru Gothic", "Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", system-ui, sans-serif;
  font-size: 20px; line-height: 1.45; text-align: center; color: #1d1a3a; background: #ecede7; padding: 28px 16px; }
.ringa { font-size: 40px; font-weight: 700; line-height: 1.2; }
.sentence .ringa { font-size: 28px; }
.shibo { font-family: "Shibo"; font-size: 46px; line-height: 1.35; color: #2a55c0; }
.sentence .shibo { font-size: 32px; }
.sign { font-size: 130px; }
.meaning { font-size: 26px; font-weight: 700; }
.small { font-size: 15px; color: #585670; }
.example { margin: 18px auto 0; padding: 10px 16px; max-width: 26em; background: #f8f8f3; border-radius: 14px 5px 14px 5px; }
hr { border: 0; border-top: 3px dashed #ff5aac; margin: 22px auto; max-width: 14em; }
.nightMode.card { color: #efedf7; background: #15152a; }
.nightMode .shibo { color: #8eaaff; }
.nightMode .small { color: #aeacc4; }
.nightMode .example { background: #1d1d37; }
"""
BACK = """<div class="shibo">{{Shibo}}</div>
{{#Example}}<div class="example">{{Example}}</div>{{/Example}}
<p class="small">{{Kind}}{{#From}}<br>{{From}}{{/From}}</p>"""


def guid(kind, ident):
    import genanki
    return genanki.guid_for('ringa', kind, ident)


def anki(entries, book, path):
    """The deck: the phrasebook's words first, then its sentences, then the rest by subject, then the signs."""
    import genanki
    from html import escape
    fields = [{'name': n} for n in ('Ringa', 'Shibo', 'English', 'Kind', 'Example', 'From', 'Id')]
    model = genanki.Model(ANKI['model'], 'Ringa', fields=fields, css=CSS, sort_field_index=0, templates=[
        {'name': 'Ringa to English', 'qfmt': '<div class="{{Tags}}"><div class="ringa">{{Ringa}}</div></div>',
         'afmt': '<div class="{{Tags}}"><div class="ringa">{{Ringa}}</div><hr id="answer"><div class="meaning">{{English}}</div>' + BACK + '</div>'},
        {'name': 'English to Ringa', 'qfmt': '<div class="{{Tags}}"><div class="meaning">{{English}}</div><p class="small">{{Kind}}</p></div>',
         'afmt': '<div class="{{Tags}}"><div class="meaning">{{English}}</div><hr id="answer"><div class="ringa">{{Ringa}}</div>' + BACK + '</div>'}])
    signs = genanki.Model(ANKI['sign_model'], 'Shibo sign', css=CSS, fields=[{'name': 'Sign'}, {'name': 'Sound'}, {'name': 'Note'}], templates=[
        {'name': 'Read the sign', 'qfmt': '<div class="shibo sign">{{Sign}}</div>',
         'afmt': '{{FrontSide}}<hr id="answer"><div class="ringa">{{Sound}}</div><p class="small">{{Note}}</p>'}])

    decks = []

    def deck(offset, name):
        d = genanki.Deck(ANKI['deck'] + offset, 'Ringa::' + name)
        decks.append(d)
        return d
    top = genanki.Deck(ANKI['deck'], 'Ringa', f'Words, sentences and signs of the Ringa language, from <a href="{SITE}">{SITE}</a>. '
                       'Import a newer copy at any time: your progress is kept. Free to use and share (CC0), no credit needed.')
    decks.append(top)
    first, talk = deck(1, '1 First words'), deck(2, '2 Sentences')

    def note(m, values, ident, tags):
        return genanki.Note(model=m, fields=values, guid=ident, tags=tags)

    def word_note(e):
        ex = e.get('example')
        return note(model, [escape(e['word']), e['shibo'], escape(e['meaning']),
                            escape('/'.join(rd.POS_NAMES[p] for p in e['pos']) + ' · ' + e['topic']),
                            f'<b>{escape(ex["ringa"])}</b><br>{escape(ex["english"])}' if ex else '',
                            escape(e['etymology']['text']), e['id']], guid('word', e['id']),
                    ['word', re.sub(r'[^a-z]+', '-', e['topic'].lower())])

    by_id = {e['id']: e for e in entries}
    early = [w for w in pb.used_words(book) if w in by_id]
    for w in early:
        first.add_note(word_note(by_id[w]))
    for t in book['themes']:
        for p in t['phrases']:
            talk.add_note(note(model, [escape(pb.plain(p['ringa'])), pb.to_shibo(p['ringa']), escape(pb.plain(p['english'])),
                                       escape(t['title']), '', '', p['id']], guid('phrase', p['id']), ['sentence', t['id']]))
    part_of = {s['title']: s['part'] for s in rd.lexicon().sections}
    parts = {p['number']: p['title'] for p in rd.lexicon().index['parts']}
    rest = {n: deck(10 + n, f'{n + 2} {title}') for n, title in parts.items()}
    for e in entries:
        if e['id'] not in early:
            rest[part_of[e['topic']]].add_note(word_note(e))
    chart = deck(3, f'{len(parts) + 3} Shibo signs')
    for cp, _, label, kind, cons, vowel in shibo.all_signs():
        about = {'syllable': 'a syllable', 'bare': 'the consonant alone'}.get(kind) or shibo.SIGN_NAMES[label]
        sound = '-n' if label == 'n-hook' else label
        chart.add_note(note(signs, [chr(cp), escape(sound), escape(about)], guid('sign', f'{cp:04X}'), ['sign', kind]))
    decks = [d for d in decks if d.notes or d is top]
    with tempfile.TemporaryDirectory() as tmp:
        # a name with "_" in front, so that Anki's "Check media" does not call the font unused
        font = shutil.copy(os.path.join(FONTS, 'Shibo-Regular.ttf'), os.path.join(tmp, '_Shibo-Regular.ttf'))
        genanki.Package(decks, media_files=[font]).write_to_file(path)
    notes = [n for d in decks for n in d.notes]
    return {'notes': len(notes), 'cards': sum(len(n.cards) for n in notes), 'words': len(entries),
            'signs': len(chart.notes)}


# ------------------------------------------------------------------ the table and the fonts
def write_csv(entries, path):
    """Words only. Suffixes start with a hyphen, which spreadsheets take for a formula."""
    buf = io.StringIO()
    out = csv.writer(buf, lineterminator='\r\n')
    out.writerow(['word', 'part of speech', 'meaning', 'topic', 'etymology', 'shibo'])
    for e in entries:
        if '-' not in e['word']:
            out.writerow([e['word'], '/'.join(rd.POS_NAMES[p] for p in e['pos']), e['meaning'], e['topic'], e['etymology']['text'], e['shibo']])
    with open(path, 'w', encoding='utf-8-sig', newline='') as fh:      # the BOM tells Excel it is UTF-8
        fh.write(buf.getvalue())


FONT_README = f"""SHIBO FONTS
The script of the Ringa language. {SITE}script

Which font?
  Shibo Latin        Type ordinary letters and they turn into Shibo: k a t o becomes ka to.
  Shibo Latin Sans   The same with plain, even lines.
  Shibo              For text copied as Shibo from the website.
  Shibo Sans         The same with plain, even lines.

Install
  Windows   Select the .ttf files, right-click, Install.
  Mac       Double-click each .ttf file, then Install.
  Linux     Copy the .ttf files to ~/.local/share/fonts and run fc-cache.
  iPhone, iPad and Android need a font app from the app store.

Then pick "Shibo Latin" in your writing program and type: Hayo! Kato su eda.
If you see ordinary letters, turn on standard ligatures. In Word: Font > Advanced >
Ligatures > Standard Only.

May I use them?
  Yes, all four, for anything, with no credit needed. They are dedicated to the public domain
  (CC0 1.0, see LICENCE.txt).

Shibo and Shibo Latin are drawn by the tools in {REPO}.
Shibo Sans was made by {SHIBO_SANS_BY} (https://github.com/{SHIBO_SANS_BY}). Shibo Latin Sans is
Shibo Sans with the typing rules of Shibo Latin added.
"""

def own_licence():
    with open(os.path.join(rd.ROOT, 'LICENSE'), encoding='utf-8') as fh:
        return fh.read()


def package_licence(name):
    """The licence text an installed npm package carries."""
    folder = os.path.join(rd.ROOT, 'site', 'node_modules', *name.split('/'))
    found = [f for f in sorted(os.listdir(folder)) if re.fullmatch(r'licen[cs]e(\.md|\.txt)?', f, re.I)]
    if not found:
        sys.exit(f'build_downloads.py: no licence file in {folder}')
    with open(os.path.join(folder, found[0]), encoding='utf-8') as fh:
        text = fh.read()
    # Vite goes on to list what its own build tool bundles, none of which reaches the site
    return text.split('# Licenses of bundled dependencies')[0].strip()


def licences(path):
    """Ringa's own licence, then the notices that the fonts and code of others need."""
    line = '=' * 78
    parts = [f"""Ringa's words, texts, code, voice recordings and the Shibo fonts are free
for anyone to use, for anything, with no credit needed (CC0 1.0, in full at the end).

This does not cover what other people made. What that is: {REPO}/blob/main/THIRD-PARTY.md
The website also contains the packages below, each under its own licence."""]
    parts += [f'{line}\n{name}\n{line}\n\n{package_licence(name)}' for name in PACKAGES]
    parts.append(f'{line}\nRinga\n{line}\n\n{own_licence().strip()}')
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write('\n\n\n'.join(parts) + '\n')


def fonts_zip(path):
    """The same bytes every time, so an unchanged font pack is an unchanged file."""
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        def add(name, data):
            info = zipfile.ZipInfo('shibo-fonts/' + name, (2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, data)
        add('READ ME.txt', FONT_README.replace('\n', '\r\n').encode('utf-8'))
        add('LICENCE.txt', own_licence().replace('\n', '\r\n').encode('utf-8'))
        for f in FONT_FILES:
            add(f, open(os.path.join(FONTS, f), 'rb').read())


def main():
    try:
        import genanki, reportlab, fontTools    # noqa: F401
    except ImportError as e:
        sys.exit(f'build_downloads.py needs {e.name}: pip install jsonschema genanki reportlab fonttools')
    book = pb.load()
    for d in (API, FILES):
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)
    dic = write_api('dictionary.json', 'Ringa dictionary', dictionary())
    phr = write_api('phrases.json', 'Ringa phrases', phrases(book))
    shutil.copy(os.path.join(rd.DATA, 'schema', 'api-dictionary.schema.json'), os.path.join(API, 'dictionary.schema.json'))

    write_csv(dic['entries'], os.path.join(FILES, 'ringa-dictionary.csv'))
    deck = anki(dic['entries'], book, os.path.join(FILES, 'ringa.apkg'))
    pdf = pb.build(book, SITE, FILES)
    fonts_zip(os.path.join(FILES, 'shibo-fonts.zip'))
    licences(os.path.join(FILES, 'licences.txt'))
    for f in FONT_FILES:
        shutil.copy(os.path.join(FONTS, f), FILES)

    sizes = {}
    for folder in (API, FILES):
        for f in sorted(os.listdir(folder)):
            path = os.path.join(folder, f)
            sizes['/' + os.path.relpath(path, STATIC).replace(os.sep, '/')] = os.path.getsize(path)
    # what the page shows of each file: a few cards, one page of the phrasebook
    by_id = {e['id']: e for e in dic['entries']}
    cards = [{k: by_id[w][k] for k in ('word', 'shibo', 'meaning', 'topic')} for w in SAMPLE_CARDS]
    theme = next(t for t in phr['themes'] if t['id'] == SAMPLE_THEME)
    taste = {'title': theme['title'], 'ringa': theme['ringa'], 'phrases': theme['phrases'][:5]}
    info = {'site': SITE, 'shiboSansBy': SHIBO_SANS_BY, 'sizes': sizes, 'deck': deck, 'phrasebook': pdf,
            'phrases': sum(len(t['phrases']) for t in phr['themes']), 'themes': [t['title'] for t in phr['themes']],
            'cards': cards, 'page': taste}
    with open(os.path.join(rd.ROOT, 'site', 'src', 'lib', 'generated', 'downloads.json'), 'w', encoding='utf-8') as fh:
        json.dump(info, fh, ensure_ascii=False, indent=1)
    print(f'downloads: {dic["counts"]["entries"]} entries, {info["phrases"]} phrases, {deck["cards"]} Anki cards, '
          f'{pdf["pages"]}-page phrasebook -> site/static/api/, site/static/files/')


if __name__ == '__main__':
    main()
