#!/usr/bin/env python3
"""Check the data and build every generated file, in the same order as CI.

Usage: python3 tools/build_all.py        (pip install jsonschema markdown genanki reportlab fonttools)

  1. tools/format_data.py --check   data/ is in house JSON style
  2. tools/validate_data.py         every data file matches its JSON Schema
  3. tools/check_ringa.py           phonology, etymology, gender and example checks
  4. tools/build_docs.py            the reference (site/static/ringa/*.md, site/src/lib/generated/reference.json)
  5. tools/build_site.py            site/src/lib/generated/lexicon.json, rules.json and the fonts
  6. tools/build_translator.py      site/src/lib/generated/translator.js and translator-lexicon.json
  6b. tools/build_course.py         checks data/course/ and writes site/src/lib/generated/course.json
  7. node tools/test_suggest.js     the Suggest page's checks agree with check_ringa.py
  8. node tools/test_translator.js  translator regression test
  9. node tools/test_counts.js      every page shows the same number of words
  9b. node tools/test_course.js     the Learn page accepts right answers and explains wrong ones
  10. npm run build (in site/)      the website, into site/build/ (runs npm ci first if needed)
  11. node tools/test_search.js     quick search on the built site: results, typos and links
Steps 7-11 are skipped without node. Stops at the first failure.
Then preview with: cd site && npm run preview   (or npm run dev while editing the pages)
"""
import os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = [['format_data.py', '--check'], ['validate_data.py'], ['check_ringa.py'], ['build_docs.py'],
         ['build_site.py'], ['build_translator.py'], ['build_course.py']]


def main():
    for step in STEPS:
        print(f'== {step[0]}', flush=True)
        if subprocess.call([sys.executable, os.path.join(HERE, step[0])] + step[1:], cwd=HERE):
            return 1
    if not shutil.which('node'):
        print('(node not found: JavaScript tests and the website build skipped)')
        return 0
    for test in ('test_suggest.js', 'test_translator.js', 'test_counts.js', 'test_course.js'):
        print(f'== {test}', flush=True)
        if subprocess.call(['node', os.path.join(HERE, test)]):
            return 1
    site = os.path.join(os.path.dirname(HERE), 'site')
    if not os.path.isdir(os.path.join(site, 'node_modules')):
        print('== npm ci (site/)', flush=True)
        if subprocess.call(['npm', 'ci'], cwd=site):
            return 1
    print('== npm run build (site/)', flush=True)
    if subprocess.call(['npm', 'run', 'build'], cwd=site):
        return 1
    print('== test_search.js', flush=True)
    return subprocess.call(['node', os.path.join(HERE, 'test_search.js')])


if __name__ == '__main__':
    sys.exit(main())
