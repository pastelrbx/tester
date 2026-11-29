#!/usr/bin/env python3
"""Render any Ringa text in the Shibo script.

Usage: python3 tools/render_shibo_text.py "Pan obu nino su eda" out.png

Handles the full phonology (01-phonology.md):
  - (C)V(n) syllables -> full glyph + optional -n hook
  - bare consonant morae (sec 4a): final codas (tak -> ta + small k)
    and geminates (takki -> ta + small k + ki; Hepburn spellings
    kk gg ss zz tt dd pp bb mm nn ff vv hh ww rr yy tts ddz ssh tch nny)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_shibo import draw_glyph
from PIL import Image, ImageDraw, ImageFont

CONS2 = ['ts', 'dz', 'ch', 'ny', 'sh']
VOWELS = 'aeiou'

# Hepburn-style geminate spellings -> the bare consonant they contain
GEMI = {'kk':'k','gg':'g','ss':'s','zz':'z','tt':'t','dd':'d','pp':'p','bb':'b',
        'mm':'m','ff':'f','vv':'v','hh':'h','ww':'w','rr':'r','yy':'y',
        'tts':'ts','ddz':'dz','ssh':'sh','tch':'ch','nny':'ny'}

def syllabify(word):
    """Return a list of units. Each unit is:
       (cons, vowel, coda)      -- a normal syllable, coda '' or 'n'
       (cons, None, '')         -- a bare consonant mora (final coda or
                                   the held half of a geminate)
    """
    word = ''.join(ch for ch in word.lower() if ch.isalnum())
    out, i = [], 0
    while i < len(word):
        # 1. geminate?  bare mora + a syllable starting with the same consonant
        hit = None
        for g in sorted(GEMI, key=len, reverse=True):
            if word.startswith(g, i):
                after = i + len(g)
                if after < len(word) and word[after] in VOWELS:
                    hit = g
                    break
        if hit:
            bare = GEMI[hit]
            out.append((bare, None, ''))
            # consume only the first half of the doubled spelling; the second
            # (full digraph, e.g. sha after ssh) is parsed by the main loop
            i += len(hit) - len(bare)
            continue
        # 2. final bare consonant?  (only if it ends the word)
        if word[i] not in VOWELS:
            c = ''
            if word[i:i+2] in CONS2 and i + 2 == len(word):
                c = word[i:i+2]
            elif i + 1 == len(word):
                c = word[i]
            if c:
                out.append((c, None, ''))
                i += len(c)
                continue
        # 3. normal (C)V(n) syllable
        c = ''
        if word[i:i+2] in CONS2:
            c = word[i:i+2]; i += 2
        elif word[i] not in VOWELS:
            c = word[i]; i += 1
        v = ''
        if i < len(word) and word[i] in VOWELS:
            v = word[i]; i += 1
        n = ''
        if i < len(word) and word[i] == 'n' and (i+1 == len(word) or word[i+1] not in VOWELS):
            n = 'n'; i += 1
        out.append((c, v or 'a', n))
    return out

def render(text, out):
    img = Image.new('L', (max(950, 90*len(text)+60), 240), 255)
    d = ImageDraw.Draw(img)
    try:
        small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 16)
    except Exception:
        small = ImageFont.load_default()
    d.text((20, 15), f"Shibo:  {text}", fill=0, font=small)
    x = 20
    for word in text.split():
        for c, v, n in syllabify(word):
            if v is None:
                # bare consonant mora: small frame, no vowel mark
                draw_glyph(d, x + 20, y_bare(), c, None, scale=0.6)
                d.text((x + 25, 165), c + '(bare)', fill=0, font=small)
                x += 60
                continue
            draw_glyph(d, x, 50, c, v)
            if n:  # coda -n hook
                hx = x + 15
                d.line([hx, 148, hx, 162], fill=0, width=6)
                d.line([hx, 162, hx+12, 162], fill=0, width=6)
                d.line([hx+12, 162, hx+12, 152], fill=0, width=6)
            d.text((x+25, 160), (c or '')+v+(n or ''), fill=0, font=small)
            x += 80
        x += 25
    d.rectangle([x, 140, x+10, 150], fill=0)  # period
    img.save(out)
    print('wrote', out)

def y_bare():
    return 90

if __name__ == '__main__':
    # self-test
    for t in ['pan', 'tak', 'takki', 'issha', 'bassa', 'gurashi', 'nino', 'kutta']:
        print(t, '->', syllabify(t))
    text = sys.argv[1] if len(sys.argv) > 1 else "Pan obu nino su eda"
    out = sys.argv[2] if len(sys.argv) > 2 else 'shibo-sample.png'
    render(text, out)
