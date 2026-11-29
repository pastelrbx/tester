#!/usr/bin/env python3
"""Render any Ringa text in the Shibo script.

Usage: python3 tools/render_shibo_text.py "Pan obu nino su eda" out.png
Reads a romanized Ringa sentence, splits it into (consonant, vowel, coda-n)
syllables per the phonology rules, draws one Shibo glyph per syllable, and
appends the period square.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_shibo import draw_glyph
from PIL import Image, ImageDraw, ImageFont

CONS2 = ['ts', 'dz', 'ch', 'ny', 'sh']

def syllabify(word):
    word = ''.join(ch for ch in word.lower() if ch.isalnum())
    out, i = [], 0
    while i < len(word):
        c = ''
        if word[i:i+2] in CONS2:
            c = word[i:i+2]; i += 2
        elif word[i] not in 'aeiou':
            c = word[i]; i += 1
        if i < len(word) and word[i] in 'aeiou':
            v = word[i]; i += 1
        else:
            v = 'a'
        n = ''
        if i < len(word) and word[i] == 'n' and (i+1 == len(word) or word[i+1] not in 'aeiou'):
            n = 'n'; i += 1
        out.append((c, v, n))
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

if __name__ == '__main__':
    text = sys.argv[1] if len(sys.argv) > 1 else "Pan obu nino su eda"
    out = sys.argv[2] if len(sys.argv) > 2 else 'shibo-sample.png'
    render(text, out)
