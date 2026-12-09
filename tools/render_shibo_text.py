#!/usr/bin/env python3
"""Convert romanized Ringa to Shibo: as Unicode (Private Use Area) text, or as a picture.

Usage:
  python3 tools/render_shibo_text.py "Pan obu kindu su eda!"            print Shibo PUA text
  python3 tools/render_shibo_text.py --codes "Pan obu kindu su eda!"    print the code points
  python3 tools/render_shibo_text.py --back "<Shibo text>"             Shibo text -> romanization
  python3 tools/render_shibo_text.py "Pan obu kindu su eda!" out.png    draw it with the Shibo font
  python3 tools/render_shibo_text.py --self-test

The printed text only looks like Shibo where the Shibo font (ringa/font/) is installed.
Spelling rules (ringa/01-phonology.md) are enforced by tools/shibo.py: a word that breaks
the phonology (an l, a consonant cluster) is reported instead of being guessed at.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shibo import RingaSpellingError, from_shibo, syllabify, to_shibo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, 'ringa', 'font', 'Shibo-Regular.ttf')


def render(text, out, size=96):
    from PIL import Image, ImageDraw, ImageFont
    shibo_text = to_shibo(text)
    font = ImageFont.truetype(FONT, size)
    label = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22) \
        if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default()
    probe = ImageDraw.Draw(Image.new('L', (1, 1)))
    w = int(probe.textlength(shibo_text, font=font)) + 2 * 48
    img = Image.new('RGB', (max(w, 480), size * 2 + 40), (250, 247, 240))
    d = ImageDraw.Draw(img)
    d.text((48, 24), shibo_text, font=font, fill=(31, 27, 22))
    d.text((50, size + 60), text, font=label, fill=(138, 129, 115))
    img.save(out)
    print('wrote', out)


def main(argv):
    if argv and argv[0] == '--self-test':
        for t in ['pan', 'tak', 'takki', 'issha', 'bassa', 'kutta', 'manya', "kan'ya", 'rinpa', 'konni', 'mats']:
            back = from_shibo(to_shibo(t))
            print(f'{t:8} -> {syllabify(t)}  round trip: {back}{"" if back == t else "  MISMATCH"}')
        for bad in ['tri', 'pala', 'dixa']:
            try:
                syllabify(bad)
                print('NOT REJECTED', bad)
            except RingaSpellingError as e:
                print('rejected:', e)
        return
    if not argv:
        sys.exit(__doc__)
    try:
        if argv[0] == '--back':
            print(from_shibo(argv[1]))
        elif argv[0] == '--codes':
            print(' '.join(f'U+{ord(c):04X}' for c in to_shibo(argv[1])))
        elif len(argv) > 1:
            render(argv[0], argv[1])
        else:
            print(to_shibo(argv[0]))
    except RingaSpellingError as e:
        sys.exit(f'error: {e}')


if __name__ == '__main__':
    main(sys.argv[1:])
