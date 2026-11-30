#!/usr/bin/env python3
"""Render Ringa text in the Shibo script.

Usage: python3 tools/render_shibo_text.py "Pan obu nino su eda!" out.png

Handles the full phonology (ringa/01-phonology.md):
  - (C)V(n) syllables -> full glyph + optional -n hook
  - bare consonant morae (sec 4a): final codas (tak -> ta + small k)
    and geminates (takki -> ta + small k + ki; Hepburn spellings
    kk gg ss zz tt dd pp bb mm ff vv hh ww rr yy tts ddz ssh tch nny)
  - the n spelling rule (sec 9): between vowels n/ny start the next syllable
    (manya = ma-nya); write n' for a syllable-final n before a vowel or y
  - punctuation . ? ! , drawn as Shibo marks
Anything else (a letter outside the alphabet, a consonant cluster) is an error:
the word is reported instead of being guessed at.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_shibo import draw_glyph, draw_hook, draw_punct, FRAME

CONS = sorted((c for c in FRAME if c), key=len, reverse=True)
VOWELS = 'aeiou'

# Hepburn-style geminate spellings -> the bare consonant they contain
GEMI = {'kk': 'k', 'gg': 'g', 'ss': 's', 'zz': 'z', 'tt': 't', 'dd': 'd', 'pp': 'p', 'bb': 'b',
        'mm': 'm', 'ff': 'f', 'vv': 'v', 'hh': 'h', 'ww': 'w', 'rr': 'r', 'yy': 'y',
        'tts': 'ts', 'ddz': 'dz', 'ssh': 'sh', 'tch': 'ch', 'nny': 'ny'}


class RingaSpellingError(ValueError):
    pass


def syllabify(word):
    """Return a list of units for one word:
       (cons, vowel, coda)   a syllable, coda '' or 'n'
       (cons, None, '')      a bare consonant mora (final coda or held geminate)
    Raises RingaSpellingError on anything the phonology does not allow."""
    w = word.lower()
    if not re.fullmatch(r"[a-z']+", w):
        raise RingaSpellingError(f'{word!r}: only the letters of the Ringa alphabet are allowed')
    out, i = [], 0
    while i < len(w):
        # 1. geminate: bare mora + a syllable starting with the same consonant
        hit = next((g for g in sorted(GEMI, key=len, reverse=True)
                    if w.startswith(g, i) and i + len(g) < len(w) and w[i + len(g)] in VOWELS), None)
        if hit:
            bare = GEMI[hit]
            out.append((bare, None, ''))
            i += len(hit) - len(bare)   # the full consonant is read by the next syllable
            continue
        # 2. onset consonant (or none)
        c = next((c for c in CONS if w.startswith(c, i)), '')
        if not c and w[i] not in VOWELS:
            raise RingaSpellingError(f'{word!r}: {w[i]!r} is not a Ringa letter')
        j = i + len(c)
        if j == len(w) and c:
            out.append((c, None, ''))   # word-final bare consonant
            break
        if j >= len(w) or w[j] not in VOWELS:
            raise RingaSpellingError(f'{word!r}: consonant {c!r} must be followed by a vowel '
                                     f'(clusters are not allowed) at "{w[i:]}"')
        v = w[j]
        i = j + 1
        # 3. syllable-final n: at word end, before a consonant other than y,
        #    or written n' before a vowel or y
        n = ''
        if i < len(w) and w[i] == 'n':
            nxt = w[i + 1] if i + 1 < len(w) else ''
            if nxt == "'":
                n, i = 'n', i + 2
            elif nxt == '' or (nxt not in VOWELS and nxt != 'y' and nxt != 'n'):
                n, i = 'n', i + 1
            elif nxt == 'n' and not (i + 2 < len(w) and w[i + 2] in VOWELS + 'y'):
                raise RingaSpellingError(f'{word!r}: "nn" must be followed by a vowel')
            elif nxt == 'n':
                n, i = 'n', i + 1          # kon-ni: final n, then the n- syllable
        out.append((c, v, n))
    return out


def tokens(text):
    """Split into words and punctuation marks."""
    return re.findall(r"[A-Za-z']+|[.?!,]", text)


def render(text, out):
    from PIL import Image, ImageDraw
    toks = tokens(text)
    units = []
    for t in toks:
        units.append(('punct', t) if t in '.?!,' else ('word', syllabify(t)))
    width = 40 + sum(30 if k == 'punct' else 25 + sum(60 if v is None else 80 for _, v, _ in u)
                     for k, u in units)
    img = Image.new('L', (max(400, width), 240), 255)
    d = ImageDraw.Draw(img)
    from generate_shibo import _font
    d.text((20, 15), f'Shibo:  {text}', fill=0, font=_font(16))
    x = 20
    for kind, u in units:
        if kind == 'punct':
            draw_punct(d, u, x, 122)
            x += 30
            continue
        for c, v, n in u:
            if v is None:                       # bare consonant mora: small frame
                draw_glyph(d, x + 10, 95, c, None, scale=0.55)
                d.text((x + 15, 165), c, fill=0, font=_font(14))
                x += 60
                continue
            draw_glyph(d, x, 50, c, v)
            if n:
                draw_hook(d, x + 15, 148)
            d.text((x + 25, 170), c + v + n, fill=0, font=_font(14))
            x += 80
        x += 25
    img.save(out)
    print('wrote', out)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--self-test':
        for t in ['pan', 'tak', 'takki', 'issha', 'bassa', 'gurashi', 'nino', 'kutta', 'manya', "kan'ya", 'rinpa']:
            print(t, '->', syllabify(t))
        for bad in ['tri', 'pala', 'dixa']:
            try:
                syllabify(bad)
                print('NOT REJECTED', bad)
            except RingaSpellingError as e:
                print('rejected:', e)
        sys.exit(0)
    text = sys.argv[1] if len(sys.argv) > 1 else 'Pan obu nino su eda.'
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'ringa', 'shibo-sample.png')
    try:
        render(text, out)
    except RingaSpellingError as e:
        sys.exit(f'error: {e}')
