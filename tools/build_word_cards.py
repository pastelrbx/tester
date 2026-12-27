#!/usr/bin/env python3
"""Draw the preview picture of every word page: site/build/word-cards/<word>.png, 1200 x 630.

Usage: python3 tools/build_word_cards.py [WORD ...]        (pip install pillow fonttools brotli)

Chat apps show this picture when somebody shares the link of a word. `npm run build` runs this
after the site is built. The pictures go straight into site/build/ and not into site/static/,
so that they are not part of the app: a visitor's device never downloads them for offline use.
Needs tools/build_words.py to have run, and the site's packages (npm ci) for the fonts.
"""
import functools, glob, html, io, json, multiprocessing, os, re, sys, time

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

from ringa_data import ROOT
from shibo import to_shibo

SITE = os.path.join(ROOT, 'site')
OUT = os.path.join(SITE, 'build', 'word-cards')
W, H = 1200, 630
PAPER, SHEET, INK, MUTED = '#ecede7', '#f8f8f3', '#1d1a3a', '#585670'
PINK = '#ff5aac'
# the plate colour of each part of the dictionary, as on the word pages (routes/word/[word]/+page.svelte)
PLATE = {1: '#ff5aac', 2: '#35c98a', 3: '#ffd23f', 4: '#6f95ff', 5: '#ff5aac', 6: '#c9cac0'}
FONTSOURCE = os.path.join(SITE, 'node_modules', '@fontsource')
FONTS = {
    'display': os.path.join(FONTSOURCE, 'bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2'),
    'text': os.path.join(FONTSOURCE, 'zen-maru-gothic/files/zen-maru-gothic-latin-700-normal.woff2'),
    'shibo': os.path.join(ROOT, 'ringa', 'font', 'Shibo-Regular.ttf'),
}


@functools.lru_cache(None)
def font_file(name):
    """The font as TrueType bytes: Pillow does not read .woff2."""
    f = TTFont(FONTS[name])
    f.flavor = None
    buf = io.BytesIO()
    f.save(buf)
    return buf.getvalue()


@functools.lru_cache(None)
def font(name, size):
    return ImageFont.truetype(io.BytesIO(font_file(name)), size)


@functools.lru_cache(None)
def background(part):
    """Everything but the word itself, drawn once per colour at double size for smooth edges."""
    im = Image.new('RGB', (W * 2, H * 2), PAPER)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((80, 80, 1080, H * 2 - 80), 60, SHEET)
    d.ellipse((160, 210, 1000, 1050), PLATE[part])
    # the site's stamp: two discs a little out of register
    d.ellipse((1180, 1064, 1264, 1148), PINK)
    d.ellipse((1196, 1052, 1280, 1136), '#ffd23f')
    im = im.resize((W, H), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    d.text((619, 547), to_shibo('ri'), font=font('shibo', 34), fill=INK, anchor='mm')
    d.text((656, 549), 'Ringa', font=font('display', 34), fill=INK, anchor='lm')
    return im


def fit(name, text, width, biggest, smallest):
    size = biggest
    while size > smallest and font(name, size).getlength(text) > width:
        size -= 2
    return font(name, size)


def wrap(text, f, width):
    lines = ['']
    for w in text.split():
        trial = (lines[-1] + ' ' + w).strip()
        if lines[-1] and f.getlength(trial) > width:
            lines.append(w)
        else:
            lines[-1] = trial
    return lines


def paragraph(meanings, width, height):
    """The meanings in the largest size that fits, cut with an ellipsis if even the smallest does not."""
    for size in (68, 60, 52, 46, 42, 38, 34, 31, 28):
        f = font('text', size)
        step = round(size * 1.3)
        lines = [l for m in meanings for l in wrap(m, f, width)]
        # the big sizes are for short meanings only: two lines at most
        if (size < 50 or len(lines) <= 2) and len(lines) * step <= height and all(f.getlength(l) <= width for l in lines):
            return f, step, lines
    keep = height // step
    if len(lines) > keep:
        lines = lines[:keep]
        lines[-1] = lines[-1].rstrip(' ,;(') + ' …'
    return f, step, lines


def card(page):
    im = background(page['s'][0]['part']).copy()
    d = ImageDraw.Draw(im)
    word = page['w']
    signs = to_shibo(word.strip('-'))
    f = fit('shibo', signs, 408, 300, 40)
    left, top, right, bottom = d.textbbox((0, 0), signs, font=f)
    d.text((290 - (left + right) / 2, 315 - (top + bottom) / 2), signs, font=f, fill=INK)

    f = fit('display', word, 545, 124, 40)
    d.text((599, 159), word, font=f, fill=PINK, anchor='ls')
    d.text((594, 154), word, font=f, fill=INK, anchor='ls')
    senses = [html.unescape(re.sub(r'<[^>]+>', '', s.get('c', s['m']))) for s in page['s']]
    d.text((596, 196), ' / '.join(dict.fromkeys(s['pos'] for s in page['s'])), font=font('text', 26), fill=MUTED, anchor='lm')
    if len(senses) > 1:
        senses = [f'{i}. {m}' for i, m in enumerate(senses, 1)]
    f, step, lines = paragraph(senses, 545, 270)
    for i, line in enumerate(lines):
        d.text((596, 232 + i * step), line, font=f, fill=INK)
    # few flat inks: a small palette is enough, and it makes the file a third of the size
    im.quantize(48, dither=Image.Dither.NONE).save(os.path.join(OUT, word + '.png'), compress_level=9)


def main(only):
    start = time.time()
    pages = {}
    for path in glob.glob(os.path.join(SITE, 'src', 'lib', 'generated', 'words', '*.json')):
        with open(path, encoding='utf-8') as fh:
            pages.update(json.load(fh))
    if not pages:
        sys.exit('no words: run tools/build_site.py first')
    todo = [pages[w] for w in only] if only else list(pages.values())
    os.makedirs(OUT, exist_ok=True)
    with multiprocessing.Pool() as pool:
        for _ in pool.imap_unordered(card, todo, chunksize=16):
            pass
    size = sum(os.path.getsize(os.path.join(OUT, p['w'] + '.png')) for p in todo)
    print(f'{len(todo)} preview pictures, {size / 1e6:.1f} MB, {time.time() - start:.0f} s -> site/build/word-cards/')


if __name__ == '__main__':
    main(sys.argv[1:])
