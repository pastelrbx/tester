#!/usr/bin/env python3
"""Check data/phrasebook.json and draw the printable phrasebook from it.

Usage: python3 tools/build_phrasebook.py [--check]      (pip install reportlab fonttools)

Checks that every Ringa word in the phrasebook is in the dictionary, that ids are unique, and
that every [slot] has words to put in it. Then draws two PDFs into site/static/files/:
  ringa-phrasebook.pdf           A5 pages in reading order, for a phone or a screen
  ringa-phrasebook-booklet.pdf   the same pages two to an A4 sheet in folding order: print on
                                 both sides (flip on the short edge), fold, staple
With --check it only checks. tools/build_downloads.py runs this as part of the site build.

The text fonts are the site's own (site/node_modules/@fontsource, so run npm ci in site/ first)
and the Shibo font is ringa/font/Shibo-Regular.ttf. Each theme is one page; the build fails if a
theme has more text than fits, or uses a character its font does not have.
"""
import io, os, re, sys

import check_ringa
import ringa_data as rd
import shibo

OUT = os.path.join(rd.ROOT, 'site', 'static', 'files')
FONTSOURCE = os.path.join(rd.ROOT, 'site', 'node_modules', '@fontsource')
TOKEN = re.compile(r"[A-Za-z][A-Za-z'\-]*")
SLOT = re.compile(r'\[([^\]]+)\]')


# ------------------------------------------------------------------ the data
def to_shibo(text):
    """Ringa text in Shibo signs. A hyphen joins two parts and is not drawn: in-ora is i-n-o-ra."""
    return ''.join(shibo.to_shibo(part) for part in text.replace('[', '').replace(']', '').split('-'))


def plain(text):
    """A phrase without its [slot] brackets, or Markdown without its asterisks."""
    return re.sub(r'[\[\]*`]', '', text.replace('\\*', ''))


def first_sense(meaning):
    """The first sense of a dictionary meaning: 'pharmacy; drugstore (shop)' -> 'pharmacy'."""
    return re.split(r'[,;(]', plain(meaning))[0].strip()


def parts(token):
    """The dictionary words inside a token: 'nyuzoeda' -> ['nyu-', 'zo-', 'eda'], 'du-deka' -> ['du', 'deka'],
    or None when a piece of it is not in the dictionary."""
    lex = rd.lexicon().by_word
    t = token.lower()
    if t in lex:
        return [t]
    if t.startswith('in-'):
        rest = parts(t[3:])
        return rest and ['in-'] + rest
    if '-' in t:                             # built numbers
        ps = t.split('-')
        return ps if set(ps) <= numerals() else None
    for prefix in check_ringa.PREFIXES:
        rest = t.startswith(prefix) and parts(t[len(prefix):])
        if rest:
            return [prefix + '-'] + rest
    for suffix in ('ji', 'esu'):
        if t.endswith(suffix) and t[:-len(suffix)] in lex:
            return [t[:-len(suffix)], '-' + suffix]
    return None


def numerals():
    return {e['word'] for e in rd.lexicon().entries if e['pos'] == 'num'}


def load():
    """The phrasebook, checked, with the English of every swap word filled in."""
    book = rd.load('phrasebook.json')
    names = {n.lower() for n in book['names']}
    lex, errors, seen = rd.lexicon().by_word, [], set()

    def check(text, where):
        for tok in TOKEN.findall(text):
            if tok.lower() not in names and not parts(tok):
                errors.append(f'{where}: {tok!r} is not in the dictionary ({text!r})')

    for theme in book['themes']:
        check(theme['ringa'], theme['id'])
        for span in re.findall(r'\*([^*]+)\*', theme.get('tip', '')):
            check(span.replace('...', ' '), f'{theme["id"]}: tip')
        phrases = {p['id']: p for p in theme['phrases']}
        swaps = {s['for']: s for s in theme.get('swap', [])}
        for p in theme['phrases']:
            if p['id'] in seen:
                errors.append(f'{p["id"]}: the id is used twice')
            seen.add(p['id'])
            check(p['ringa'], p['id'])
            slots = SLOT.findall(p['ringa'])
            if len(slots) > 1 or len(slots) != len(SLOT.findall(p['english'])):
                errors.append(f'{p["id"]}: needs one [slot] in both languages, or none')
            elif slots and p['id'] not in swaps:
                # a number or a name needs no word list: the numbers have their own page
                if slots[0].lower() not in names and not set(slots[0].lower().split('-')) <= numerals():
                    errors.append(f'{p["id"]}: [{slots[0]}] has no words to swap in')
            elif p['id'] in swaps and not slots:
                errors.append(f'{p["id"]}: has swap words but no [slot]')
        for s in swaps.values():
            if s['for'] not in phrases:
                errors.append(f'{theme["id"]}: swap words for {s["for"]!r}, which is not in this theme')
            for i, w in enumerate(s['words']):
                if isinstance(w, str):
                    w = {'word': w}
                    if w['word'] in lex:
                        w['english'] = first_sense(lex[w['word']][0]['meaning'])
                check(w['word'], s['for'])
                s['words'][i] = w
    if errors:
        sys.exit('data/phrasebook.json:\n  ' + '\n  '.join(errors))
    return book


def used_words(book):
    """Every dictionary word the phrasebook uses, in the order a reader meets them."""
    names = {n.lower() for n in book['names']}
    out = {}
    for theme in book['themes']:
        for p in theme['phrases']:
            for tok in TOKEN.findall(p['ringa'].replace('[', '').replace(']', '')):
                if tok.lower() not in names:
                    out.update(dict.fromkeys(parts(tok)))
        for s in theme.get('swap', []):
            for w in s['words']:
                for tok in TOKEN.findall(w['word']):
                    out.update(dict.fromkeys(parts(tok)))
    return list(out)


# ------------------------------------------------------------------ drawing
W, H = 419.53, 595.28          # A5 in points
M = 36                         # margin
INK, MUTED, LINE = '#1d1a3a', '#585670', '#c9cac0'
BLUE, PINK, YELLOW, GREEN = '#2a55c0', '#ff5aac', '#ffd23f', '#3fc27f'
PINK_TEXT, YELLOW_TINT, SHEET = '#c8237a', '#fbf0c4', '#f3f3ec'


class Pen:
    """A reportlab canvas with y counted from the top, the book's fonts and wrapping."""
    fonts = {}

    def __init__(self, c, dx=0):
        self.c, self.dx = c, dx

    @classmethod
    def load_fonts(cls):
        from fontTools.ttLib import TTFont as Font
        from reportlab.pdfbase import pdfmetrics
        from reportlab.pdfbase.ttfonts import TTFont
        files = {'display': f'{FONTSOURCE}/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff',
                 'text': f'{FONTSOURCE}/zen-maru-gothic/files/zen-maru-gothic-latin-500-normal.woff',
                 'bold': f'{FONTSOURCE}/zen-maru-gothic/files/zen-maru-gothic-latin-700-normal.woff',
                 'shibo': os.path.join(rd.ROOT, 'ringa', 'font', 'Shibo-Regular.ttf')}
        for name, path in files.items():
            if not os.path.exists(path):
                sys.exit(f'{path} is missing: run npm ci in site/ first')
            font, buf = Font(path), io.BytesIO()
            font.flavor = None               # unpack the web font: reportlab reads plain TrueType
            font.save(buf)
            buf.seek(0)
            pdfmetrics.registerFont(TTFont(name, buf))
            cls.fonts[name] = set(font.getBestCmap()) | {32}

    def width(self, text, font, size):
        text = text.replace("'", '’')
        missing = {ch for ch in text if ord(ch) not in self.fonts[font]}
        if missing:
            sys.exit(f'phrasebook: the {font} font has no {sorted(missing)} ({text!r})')
        return self.c.stringWidth(text, font, size)

    def text(self, x, y, text, font='text', size=9.5, color=INK, align='left'):
        w = self.width(text, font, size)
        text = text.replace("'", '’')
        x -= {'left': 0, 'right': w, 'center': w / 2}[align]
        self.c.setFillColor(color)
        self.c.setFont(font, size)
        self.c.drawString(self.dx + x, H - y, text)
        return x + w

    def rect(self, x, y, w, h, color, r=0):
        self.c.setFillColor(color)
        self.c.roundRect(self.dx + x, H - y - h, w, h, r, stroke=0, fill=1)

    def circle(self, x, y, r, color, over=True):
        """A flat disc; with over it overprints what is under it, like a second riso ink."""
        self.c.saveState()
        if over:
            self.c.setBlendMode('Multiply')
        self.c.setFillColor(color)
        self.c.circle(self.dx + x, H - y, r, stroke=0, fill=1)
        self.c.restoreState()

    def rule(self, y, x0=M, x1=W - M, dash=True, color=LINE, width=.8):
        self.c.saveState()
        self.c.setStrokeColor(color)
        self.c.setLineWidth(width)
        if dash:
            self.c.setDash(2.4, 2.4)
        self.c.line(self.dx + x0, H - y, self.dx + x1, H - y)
        self.c.restoreState()

    def clip(self):
        """Keep everything drawn next inside this page (a disc may hang over the fold otherwise)."""
        p = self.c.beginPath()
        p.rect(self.dx, 0, W, H)
        self.c.clipPath(p, stroke=0, fill=0)

    def wrap(self, runs, width):
        """[(text, font, size, colour)] -> lines of the same, broken at spaces."""
        lines, line, x = [], [], 0
        for text, font, size, color in runs:
            for word in re.findall(r'\S+\s*|\s+', text):
                w = self.width(word.rstrip(), font, size)
                if line and x + w > width and word.strip():
                    lines.append(line)
                    line, x = [], 0
                line.append((word, font, size, color))
                x += self.width(word, font, size)
        return lines + ([line] if line else [])

    def lines(self, x, y, lines, lead):
        for line in lines:
            cx = x
            for text, font, size, color in line:
                cx = self.text(cx, y, text, font, size, color)
            y += lead
        return y


def runs(md, size=9.5, color=INK, strong=BLUE):
    """'Say *po*' -> runs, with the Ringa between asterisks in bold."""
    return [(t, 'bold' if i % 2 else 'text', size, strong if i % 2 else color)
            for i, t in enumerate(md.split('*')) if t]


INKS = [(BLUE, '#ffffff', PINK), (PINK, INK, YELLOW), (YELLOW, INK, PINK), (GREEN, INK, YELLOW)]


def page_head(p, title, ringa, k):
    band, ink, disc = INKS[k % len(INKS)]
    p.rect(0, 0, W, 78, band)
    p.circle(W - 40, 16, 46, disc)
    p.circle(W - 86, 66, 13, disc)
    p.text(M, 40, title, 'display', 23 if len(title) < 24 else 19, ink)
    p.text(M, 63, to_shibo(ringa), 'shibo', 15, ink)
    p.text(M + p.width(to_shibo(ringa), 'shibo', 15) + 10, 62, ringa, 'bold', 9.5, ink)


def page_foot(p, n):
    p.text(W / 2, H - 20, str(n), 'bold', 9, MUTED, 'center')


def cover(p, book):
    p.rect(0, 0, W, H, BLUE)
    p.circle(W - 60, 130, 190, PINK, over=False)
    p.circle(60, H + 5, 170, YELLOW, over=False)
    p.circle(W - 150, 318, 92, PINK)
    p.text(M + 4, 112, to_shibo('Hayo!'), 'shibo', 92, '#ffffff')
    p.text(M + 2.5, 347.5, 'Ringa', 'display', 86, PINK)
    p.text(M, 345, 'Ringa', 'display', 86, '#ffffff')
    p.text(M + 2, 408, 'phrasebook', 'display', 34, '#ffffff')
    n = sum(len(t['phrases']) for t in book['themes'])
    p.text(M + 2, H - 62, f'{n} sentences for hello, coffee,', 'bold', 11.5, INK)
    p.text(M + 2, H - 47, 'trains, trouble and love', 'bold', 11.5, INK)


def sounds_page(p, _):
    page_head(p, 'Say it out loud', 'Tara', 0)
    y = p.lines(M, 108, p.wrap(runs('Every letter is always said, and always the same way. Give each syllable one '
                                    'even beat, like a slow clap: *ta-ku-si*, *ho-te-re*.', 10.5), W - 2 * M), 15) + 14
    p.text(M, y, 'Vowels', 'display', 14)
    y += 10
    sample = {'a': ('father', 'kato'), 'e': ('bed', 'eda'), 'i': ('machine', 'mi'), 'o': ('note', 'obu'), 'u': ('boot', 'su')}
    step = (W - 2 * M + 8) / 5
    for i, v in enumerate(rd.vowels()):
        x = M + i * step
        p.rect(x, y, step - 8, 74, SHEET, 7)
        p.text(x + (step - 8) / 2, y + 29, to_shibo(v), 'shibo', 23, BLUE, 'center')
        p.text(x + (step - 8) / 2, y + 48, v, 'display', 15, INK, 'center')
        p.text(x + (step - 8) / 2, y + 64, sample[v][0], 'text', 8.5, MUTED, 'center')
    y += 100
    p.text(M, y, 'Letters to watch', 'display', 14)
    y += 8
    for ringa, how, word in [
            ('r', 'one quick tap, as in Spanish pero', 'roto'), ('j', 'the middle of vision, never of jam', 'jukato'),
            ('g', 'always hard, as in go', 'gudo'), ('ch', 'as in cheese', 'chao'),
            ('ts', 'as in cats, also at the start of a word', 'tsaun'), ('ny', 'as in canyon', 'nyuveda'),
            ('v', 'as in very, not like w', 'vata'), ('n', 'at the end of a syllable it gets its own beat', 'pan')]:
        y += 20
        p.text(M, y, ringa, 'bold', 11.5, PINK_TEXT)
        p.text(M + 30, y, how, 'text', 10)
        end = p.text(W - M, y, to_shibo(word), 'shibo', 14, BLUE, 'right')
        p.text(end - p.width(to_shibo(word), 'shibo', 14) - 8, y, word, 'bold', 10, INK, 'right')
        p.rule(y + 6)
    y += 30
    lines = p.wrap(runs('The other consonants sound as they do in English. There is no l, and no stress to '
                        'learn: wherever you put it, you will be understood.', 9.5, MUTED), W - 2 * M)
    p.lines(M, y, lines, 13.5)


def grammar_page(p, _):
    page_head(p, 'How a sentence works', 'Hu maka?', 1)
    y = p.lines(M, 108, p.wrap(runs('Start with the thing, then the person, then the action. A small word after '
                                    'each noun says which is which.', 10.5), W - 2 * M), 15) + 6
    blocks = [('Kafe', 'coffee', SHEET), ('obu', 'object', '#fbd9e9'), ('mi', 'I', SHEET), ('su', 'subject', '#fbd9e9'),
              ('dirinka', 'drink', '#d3f0e0')]
    gap = 5
    need = [max(p.width(r, 'display', 16), p.width(e, 'text', 8.5)) + 18 for r, e, _ in blocks]
    extra = (W - 2 * M - gap * 4 - sum(need)) / 5
    x = M
    for (r, e, color), w in zip(blocks, need):
        w += extra
        p.rect(x, y, w, 48, color, 7)
        p.text(x + w / 2, y + 23, r, 'display', 16, INK, 'center')
        p.text(x + w / 2, y + 38, e, 'text', 8.5, MUTED, 'center')
        x += w + gap
    y += 64
    p.text(M, y, '“I drink coffee.”', 'bold', 10.5)
    y += 28

    def table(title, rows, y):
        p.text(M, y, title, 'display', 14)
        y += 4
        for word, english, ex, ex_en in rows:
            y += 16.5
            p.text(M, y, word, 'bold', 10.5, PINK_TEXT)
            p.text(M + 42, y, english, 'text', 9.5)
            p.text(M + 160, y, ex, 'bold', 9.5)
            p.text(W - M, y, ex_en, 'text', 9, MUTED, 'right')
            p.rule(y + 5)
        return y + 27
    y = table('Small words after a noun', [
        ('su', 'who does it', 'Kato su doma.', 'The cat sleeps.'), ('obu', 'what it is done to', 'Apo obu eda!', 'Eat the apple!'),
        ('de', 'of', 'noma de tu', 'your name'), ('na', 'to a place or person', 'hotere na', 'to the hotel'),
        ('bi', 'with, by', 'vagon bi', 'by train'), ('anka', 'too', 'mi anka', 'me too')], y)
    y = table('Bits on the front of a word', [
        ('zo-', 'past', 'Mi su zoeda.', 'I ate.'), ('zi-', 'future', 'Mi su zieda.', 'I will eat.'),
        ('nyu-', 'not', 'Mi su nyueda.', "I don't eat."), ('ju-', 'more than one', 'jukato', 'cats'),
        ('in-', 'in, at', 'in-hausu', 'in the house')], y)
    y = table('Last in the sentence', [
        ('kue', 'makes a question', 'Tu su komen kue?', 'Are you coming?'), ('po', 'please', 'Venta po!', 'Please wait!')], y)
    p.lines(M, y - 6, p.wrap(runs('There is no word for “is”: *kato su piti*, the cat is small.', 9.5), W - 2 * M), 13.5)


def theme_page(theme, k):
    def slot_runs(text, font, size, color):
        """The pieces of a phrase, the [slot] marked."""
        return [(t, font, size, color, i % 2) for i, t in enumerate(re.split(r'[\[\]]', text)) if t]

    def draw_phrase(p, x, y, pieces):
        for text, font, size, color, slot in pieces:
            w = p.width(text, font, size)
            if slot:
                p.rect(x - 1, y - size * .82, w + 1.6, size * 1.12, YELLOW, 2.5)
            p.text(x, y, text, font, size, color)
            x += w

    def draw(p, _):
        page_head(p, theme['title'], theme['ringa'], k)
        swaps = {s['for']: s['words'] for s in theme.get('swap', [])}
        inner = W - 2 * M
        rows = []
        for ph in theme['phrases']:
            sub = []
            for w in swaps.get(ph['id'], []):
                sub += [(w['word'], 'bold', 8.8, INK), (' ' + w['english'].replace(' ', '\u00a0') + '   ', 'text', 8.8, MUTED)]
            # a word and its English stay on one line
            glued = [(a[0] + '\u00a0', *a[1:]) if i % 2 == 0 else (a[0].lstrip(), *a[1:]) for i, a in enumerate(sub)]
            pairs, lines, line, x = list(zip(glued[::2], glued[1::2])), [], [], 0
            for a, b in pairs:
                w = p.width(a[0], *a[1:3]) + p.width(b[0].rstrip(' '), *b[1:3])
                if line and x + w > inner - 14:
                    lines.append(line)
                    line, x = [], 0
                line += [a, b]
                x += p.width(a[0], *a[1:3]) + p.width(b[0], *b[1:3])
            rows.append((ph, lines + ([line] if line else [])))
        tip = p.wrap(runs(theme['tip'], 9.2), inner - 24) if theme.get('tip') else []
        tip_h = len(tip) * 13 + 17 if tip else 0
        need = sum(28 + 12.5 * len(ls) + (3 if ls else 0) for _, ls in rows)
        room = H - 36 - (tip_h + 8 if tip else 0) - 92
        if need > room:
            sys.exit(f'phrasebook: {theme["id"]!r} is {need - room:.0f} points too long for one page')
        gap = min(12, (room - need) / len(rows))
        y = 92
        for i, (ph, lines) in enumerate(rows):
            y += gap / 2 + 12
            draw_phrase(p, M, y, slot_runs(ph['ringa'], 'bold', 11.5, INK))
            y += 12.5
            english = slot_runs(ph['english'], 'text', 9.5, MUTED)
            draw_phrase(p, M, y, english)
            sh = to_shibo(ph['ringa'])
            left = sum(p.width(t[0], t[1], t[2]) for t in english) + 16
            top = p.width(plain(ph['ringa']), 'bold', 11.5) + 16
            size = 13.5
            if p.width(sh, 'shibo', size) <= inner - max(left, top):
                p.text(W - M, y - 5, sh, 'shibo', size, BLUE, 'right')
            else:
                size = min(size, size * (inner - left) / p.width(sh, 'shibo', size))
                p.text(W - M, y + 1, sh, 'shibo', size, BLUE, 'right')
            for line in lines:
                y += 12.5
                p.lines(M + 12, y, [line], 0)
            y += 3.5 + (3 if lines else 0) + gap / 2
            if i < len(rows) - 1:
                p.rule(y)
        if tip:
            top = H - 36 - tip_h
            p.rect(M, top, inner, tip_h, YELLOW_TINT, 7)
            p.lines(M + 12, top + 17, tip, 13)
    return draw


def numbers_page(p, _):
    page_head(p, 'Numbers and days', 'Numeru e dagu', 0)
    lex = rd.lexicon()
    nums = [e for e in lex.entries if e['pos'] == 'num']
    small = [e for e in nums if e['meaning'].isdigit() and 0 < int(e['meaning']) <= 10]
    y, step = 94, (W - 2 * M + 6) / 5
    for i, e in enumerate(small):
        x, yy = M + (i % 5) * step, y + (i // 5) * 66
        p.rect(x, yy, step - 6, 60, SHEET, 7)
        p.text(x + 8, yy + 24, e['meaning'], 'display', 17, PINK_TEXT)
        p.text(x + step - 13, yy + 24, to_shibo(e['word']), 'shibo', 14, BLUE, 'right')
        p.text(x + 8, yy + 47, e['word'], 'bold', 12)
    y += 156
    p.text(M, y, 'Bigger numbers', 'display', 14)
    y += 4
    bigger = [('deka-un', '11'), ('du-deka', '20'), ('du-deka-un', '21'), ('sento', '100'), ('tiri sento', '300'), ('kiro', '1000')]
    for i, (word, value) in enumerate(bigger):
        x, yy = M + (i % 2) * ((W - 2 * M) / 2 + 8), y + 17 * (i // 2 + 1)
        p.text(x, yy, value, 'bold', 10.5, PINK_TEXT)
        p.text(x + 34, yy, word, 'bold', 10.5)
        p.text(x + (W - 2 * M) / 2 - 8, yy, to_shibo(word), 'shibo', 12, BLUE, 'right')
        p.rule(yy + 5, x, x + (W - 2 * M) / 2 - 8)
    y += 17 * 3 + 30
    p.text(M, y, 'When', 'display', 14)
    y += 4
    when = ['hoite', 'gesuta', 'imogen', 'nun', 'barudu', 'mogen', 'midagu', 'aben', 'nota', 'minuta', 'ora', 'dagu', 'wiku', 'anyo']
    for i, word in enumerate(when):
        x, yy = M + (i // 7) * ((W - 2 * M) / 2 + 8), y + 17 * (i % 7 + 1)
        p.text(x, yy, word, 'bold', 10.5)
        p.text(x + 56, yy, first_sense(lex.by_word[word][0]['meaning']), 'text', 9.5, MUTED)
        p.text(x + (W - 2 * M) / 2 - 8, yy, to_shibo(word), 'shibo', 12, BLUE, 'right')
        p.rule(yy + 5, x, x + (W - 2 * M) / 2 - 8)


def shibo_page(p, _):
    page_head(p, 'Read the signs', 'Shibo', 2)
    y = p.lines(M, 100, p.wrap(runs('Shibo writes one sign for one syllable. The top of a sign is its consonant and the '
                                    'tail is its vowel. Two small marks turn *ta* into *da*. The last column is the '
                                    'consonant alone.', 9.5), W - 2 * M), 13) + 6
    col, row = (W - 2 * M - 26) / 6, (H - 74 - y) / len(shibo.CONSONANTS)
    for j, v in enumerate([*shibo.VOWELS, 'alone']):
        p.text(M + 26 + col * (j + .5), y, v, 'bold', 9, PINK_TEXT, 'center')
    y += 2
    for i, c in enumerate(shibo.CONSONANTS):
        yy = y + row * (i + 1)
        if i % 2 == 0:
            p.rect(M - 6, yy - row + 3, W - 2 * M + 12, row, SHEET, 3)
        p.text(M, yy - 3, c, 'bold', 9, PINK_TEXT)
        for j, v in enumerate([*shibo.VOWELS, None]):
            if v is None and not c:
                continue
            cx = M + 26 + col * (j + .5)
            p.text(cx - 1, yy - 2.5, chr(shibo.codepoint(c, v)), 'shibo', 14.5, BLUE, 'right')
            p.text(cx + 4, yy - 3.5, c + (v or ''), 'text', 7.5, MUTED)
    x = M
    for sign, label in [('n-hook', 'n after a vowel'), ('.', 'full stop'), (',', 'comma'), ('?', 'question'), ('!', 'exclamation')]:
        x = p.text(x, H - 38, chr(shibo.sign_codepoint(sign)), 'shibo', 14, BLUE)
        x = p.text(x + 3, H - 39, label, 'text', 8, MUTED) + 11


def index_pages(book):
    """The words of the book, English first, in as many pages as they need."""
    lex, rows = rd.lexicon().by_word, []
    for w in used_words(book):
        e = lex[w][0]
        if {'part', 'num'} & set(rd.pos_list(e['pos'])) or '-' in w:
            continue                        # they have pages of their own
        rows.append((first_sense(e['meaning']), w))
    rows = sorted(set(rows), key=lambda r: (r[0].lower(), r[1]))
    per_col, cols = 42, 3
    chunks = [rows[i:i + per_col * cols] for i in range(0, len(rows), per_col * cols)]

    def page(chunk, k):
        def draw(p, _):
            page_head(p, 'Words in this book', 'Juvoruto', 3)
            cw = (W - 2 * M - 14 * (cols - 1)) / cols
            for i, (en, w) in enumerate(chunk):
                x, y = M + (i // per_col) * (cw + 14), 99 + (i % per_col) * 11
                p.text(x + cw, y, w, 'bold', 8, INK, 'right')
                start, end = p.text(x, y, en, 'text', 8, MUTED) + 3, x + cw - p.width(w, 'bold', 8) - 3
                if end > start:
                    p.rule(y, start, end, width=.6)
        return draw
    return [page(c, k) for k, c in enumerate(chunks)]


def notes_page(p, _):
    page_head(p, 'Your own words', 'Voruto de tu', 1)
    for i in range(19):
        p.rule(118 + i * 23)


def back_cover(site):
    def draw(p, _):
        p.rect(0, 0, W, H, YELLOW)
        p.circle(W + 20, H - 20, 180, PINK)
        p.circle(60, 90, 120, PINK)
        p.text(M, 270, to_shibo('Gurashi, chao!'), 'shibo', 36, BLUE)
        p.text(M, 306, 'Gurashi, chao!', 'display', 28, INK)
        p.text(M, 328, 'Thanks, bye!', 'bold', 12, INK)
        y = p.lines(M, 372, p.wrap(runs('The whole dictionary, the lessons, a translator and the latest '
                                        'print of this book are at', 11, INK), W - 2 * M - 70), 16)
        p.text(M, y + 2, site.split('//')[1].rstrip('/'), 'bold', 13, INK)
        p.c.linkURL(site, (p.dx + M, H - y - 6, p.dx + M + 220, H - y + 12))
    return draw


def build(book, site, out=OUT):
    """Draw both PDFs. Returns {'pages', 'sheets'}."""
    from reportlab.pdfgen.canvas import Canvas
    Pen.load_fonts()
    pages = [('Cover', cover), ('Say it out loud', sounds_page), ('How a sentence works', grammar_page)]
    pages += [(t['title'], theme_page(t, k + 2)) for k, t in enumerate(book['themes'])]
    pages += [('Numbers and days', numbers_page), ('Read the signs', shibo_page)]
    pages += [('Words in this book' if k == 0 else None, f) for k, f in enumerate(index_pages(book))]
    while (len(pages) + 1) % 4:
        pages.append(('Your own words' if pages[-1][1] is not notes_page else None, notes_page))
    pages.append(('Back cover', back_cover(site)))
    n = len(pages)

    def one(c, i, dx=0):
        c.saveState()
        p = Pen(c, dx)
        p.clip()
        pages[i][1](p, book)
        if 0 < i < n - 1:
            page_foot(p, i + 1)
        c.restoreState()

    def canvas(name, size, title):
        c = Canvas(os.path.join(out, name), pagesize=size, invariant=1, lang='en')
        c.setTitle(title)
        c.setSubject('Everyday sentences in Ringa, with English and the Shibo script')
        c.setCreator(site)
        return c

    os.makedirs(out, exist_ok=True)
    c = canvas('ringa-phrasebook.pdf', (W, H), book['title'])
    for i in range(n):
        if pages[i][0]:
            c.bookmarkPage(f'p{i}')
            c.addOutlineEntry(pages[i][0], f'p{i}')
        one(c, i)
        c.showPage()
    c.save()

    c = canvas('ringa-phrasebook-booklet.pdf', (2 * W, H), book['title'] + ' (booklet to print and fold)')
    for s in range(n // 4):
        for left, right in ((n - 1 - 2 * s, 2 * s), (2 * s + 1, n - 2 - 2 * s)):
            one(c, left)
            one(c, right, W)
            c.showPage()
    c.save()
    return {'pages': n, 'sheets': n // 4}


def main():
    book = load()
    count = sum(len(t['phrases']) for t in book['themes'])
    print(f'phrasebook: {count} phrases in {len(book["themes"])} themes, {len(used_words(book))} words: OK')
    if '--check' not in sys.argv:
        import build_downloads
        print(build(book, build_downloads.SITE))


if __name__ == '__main__':
    main()
