#!/usr/bin/env python3
"""Check the files made by tools/build_downloads.py. Runs before every site build.

Usage: python3 tools/build_downloads.py && python3 tools/test_downloads.py

  * the dictionary file matches its published schema, has every entry once, and its Shibo reads
    back as the word;
  * the Anki deck is a sound database: unique note ids, no empty cards, the Shibo font inside;
  * the table has one line per dictionary entry that is not a prefix or suffix;
  * the PDFs are complete files and the font pack holds the four fonts and the instructions.
"""
import csv, json, os, sqlite3, sys, tempfile, zipfile

from jsonschema import Draft202012Validator

import build_downloads as bd
import build_phrasebook as pb
import ringa_data as rd
import shibo

fails = []


def ok(cond, message):
    if not cond:
        fails.append(message)


def load(path):
    with open(path, encoding='utf-8') as fh:
        return json.load(fh)


def test_api():
    doc = load(os.path.join(bd.API, 'dictionary.json'))
    schema = load(os.path.join(bd.API, 'dictionary.schema.json'))
    for err in list(Draft202012Validator(schema).iter_errors(doc))[:10]:
        fails.append(f'dictionary.json: {"/".join(map(str, err.absolute_path))}: {err.message[:160]}')
    ids = [e['id'] for e in doc['entries']]
    ok(len(set(ids)) == len(ids), 'dictionary.json: an id is used twice')
    ok({e['word'] for e in doc['entries']} == set(rd.lexicon().words), 'dictionary.json: not the same words as data/lexicon/')
    ok(doc['counts']['words'] == rd.lexicon().count(), 'dictionary.json: wrong word count')
    for e in doc['entries']:
        ok(shibo.from_shibo(e['shibo']) == e['word'].strip('-'), f'dictionary.json: {e["id"]}: its Shibo reads {shibo.from_shibo(e["shibo"])!r}')
        ok(all(p in doc['posNames'] for p in e['pos']), f'dictionary.json: {e["id"]}: part of speech without a name')
        ok(all(c in doc['languages'] for c in e['etymology']['sources']), f'dictionary.json: {e["id"]}: language without a name')
        ok('*' not in e['meaning'], f'dictionary.json: {e["id"]}: Markdown left in the meaning')
    phrases = load(os.path.join(bd.API, 'phrases.json'))
    n = sum(len(t['phrases']) for t in phrases['themes'])
    ok(n == sum(len(t['phrases']) for t in rd.load('phrasebook.json')['themes']), 'phrases.json: phrases are missing')
    return doc, n


def test_deck(doc, phrases):
    with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(os.path.join(bd.FILES, 'ringa.apkg')) as z:
        ok(z.testzip() is None, 'ringa.apkg: damaged zip')
        media = json.loads(z.read('media'))
        ok(list(media.values()) == ['_Shibo-Regular.ttf'], f'ringa.apkg: media is {media}')
        db = sqlite3.connect(z.extract('collection.anki2', tmp))
        guids = [g for g, in db.execute('select guid from notes')]
        ok(len(set(guids)) == len(guids), 'ringa.apkg: a note id is used twice')
        want = len(doc['entries']) + phrases + len(shibo.all_signs())
        ok(len(guids) == want, f'ringa.apkg: {len(guids)} notes, expected {want}')
        for fields, in db.execute('select flds from notes'):
            ok(all(fields.split('\x1f')[:3]), f'ringa.apkg: empty field in {fields!r}')
        cards = db.execute('select count(*) from cards').fetchone()[0]
        ok(cards == 2 * (want - len(shibo.all_signs())) + len(shibo.all_signs()), f'ringa.apkg: {cards} cards')
        # the ids learners' progress hangs on; if this fails, put guid() back rather than change the test
        ok(bd.guid('word', 'hausu') in guids and bd.guid('word', 'hausu') == GUID_HAUSU, 'ringa.apkg: note ids have changed')
        db.close()


GUID_HAUSU = 'voFKPqT/KK'


def test_files(doc):
    with open(os.path.join(bd.FILES, 'ringa-dictionary.csv'), encoding='utf-8-sig', newline='') as fh:
        rows = list(csv.DictReader(fh))
    ok(len(rows) == sum('-' not in e['word'] for e in doc['entries']), f'ringa-dictionary.csv: {len(rows)} rows')
    ok(all(r['word'] and r['meaning'] and r['etymology'] for r in rows), 'ringa-dictionary.csv: empty cells')
    ok(not any(v[:1] in '=+-@' for r in rows for v in r.values()), 'ringa-dictionary.csv: a cell reads as a formula')
    for name in ('ringa-phrasebook.pdf', 'ringa-phrasebook-booklet.pdf'):
        with open(os.path.join(bd.FILES, name), 'rb') as fh:
            data = fh.read()
        ok(data.startswith(b'%PDF-') and data.rstrip().endswith(b'%%EOF'), f'{name}: not a complete PDF')
    with zipfile.ZipFile(os.path.join(bd.FILES, 'shibo-fonts.zip')) as z:
        ok(sorted(z.namelist()) == sorted('shibo-fonts/' + f for f in bd.FONT_FILES + ['READ ME.txt', 'LICENCE.txt']), 'shibo-fonts.zip: wrong files')
        ok(bd.SHIBO_SANS_BY.encode() in z.read('shibo-fonts/READ ME.txt'), 'shibo-fonts.zip: Shibo Sans is not credited')
    with open(os.path.join(bd.FILES, 'licences.txt'), encoding='utf-8') as fh:
        text = fh.read()
    ok('CC0 1.0 Universal' in text, 'licences.txt: the licence of Ringa itself is missing')
    ok(text.count('SIL OPEN FONT LICENSE') >= 3 and text.count('Permission is hereby granted, free of charge') >= 6,
       'licences.txt: a notice that a font or package needs is missing')


def test_shibo():
    ok(shibo.from_shibo(pb.to_shibo('In-ora oto.')) == "in'ora oto.", 'to_shibo: in-ora must keep its n')


def main():
    doc, phrases = test_api()
    test_deck(doc, phrases)
    test_files(doc)
    test_shibo()
    for f in fails[:40]:
        print('FAIL', f)
    print('downloads: ' + (f'{len(fails)} problem(s)' if fails else 'OK'))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
