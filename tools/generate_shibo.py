#!/usr/bin/env python3
"""Generate the complete Shibo glyph chart (SVG + PNG) for Ringa.

Every glyph is constructed from the rules in ringa/06-script.md:
  consonant frame (per articulation class) + vowel mark (+ voicing dot).
Because the chart is parametric, it covers every legal Ringa syllable:
  23 rows (22 consonants + the bare-vowel cradle) x 5 vowels = 115 syllables,
  plus the 22 bare consonant morae, the -n coda hook and 4 punctuation marks.

The PNG and the SVG are drawn from the same list of shapes, so they always match.
Output: ringa/shibo-chart.png and ringa/shibo-chart.svg
"""
import math
import os

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'ringa')
BOX = 100          # glyph design space 100x100
W = 6              # stroke width
HALO = 3           # white gap drawn around vowel marks so they never merge into a frame

# ---------------------------------------------------------------- frames
# Ops: ('l', x1,y1,x2,y2) line | ('pl', [(x,y)...]) polyline |
#      ('a', x0,y0,x1,y1, start,end) arc in PIL convention (degrees, clockwise from 3 o'clock) |
#      ('dot',) voicing dot | ('fdot', x,y,r) filled dot | ('circ', x,y,r) ring

def frame_p():   return [('l', 30,20, 70,20), ('l', 30,20, 30,80), ('l', 70,20, 70,80)]
def frame_t():   return [('l', 28,80, 50,28), ('l', 50,28, 72,80)]
def frame_k():   return [('pl', [(66,18), (34,50), (66,82)])]
def frame_f():   return [('a', 28,25, 62,85, 90, 270)]
def frame_s():   return [('pl', [(64,24), (40,38), (64,52), (40,66)])]
def frame_sh():  return [('l', 58,22, 40,34), ('l', 58,44, 40,56), ('l', 58,66, 40,78)]
def frame_h():   return [('a', 30,40, 70,80, 180, 360)]
def frame_m():   return [('a', 28,42, 50,78, 180, 360), ('a', 50,42, 72,78, 180, 360)]
def frame_n():   return [('a', 32,42, 68,78, 180, 360)]
def frame_ny():  return frame_n() + [('a', 54,16, 78,38, 90, 270)]
def frame_w():   return [('a', 26,30, 62,50, 180, 360), ('a', 38,52, 74,72, 180, 360)]
def frame_r():   return [('a', 30,34, 66,60, 180, 360), ('l', 62,47, 62,82)]
def frame_y():   return [('l', 50,18, 50,58), ('l', 32,40, 50,58), ('l', 68,40, 50,58)]
def frame_ts():  return frame_t() + [('l', 74,58, 62,70)]
def frame_ch():  return frame_t() + [('a', 38,10, 62,30, 180, 360)]
def frame_cradle(): return [('a', 30,62, 70,88, 180, 360)]  # bare vowels

def voiced(fn):
    return lambda: fn() + [('dot',)]

FRAMES = [
    ('', frame_cradle), ('p', frame_p), ('b', voiced(frame_p)),
    ('t', frame_t), ('d', voiced(frame_t)), ('k', frame_k), ('g', voiced(frame_k)),
    ('f', frame_f), ('v', voiced(frame_f)), ('s', frame_s), ('z', voiced(frame_s)),
    ('sh', frame_sh), ('j', voiced(frame_sh)), ('h', frame_h), ('m', frame_m),
    ('n', frame_n), ('ny', frame_ny), ('w', frame_w), ('r', frame_r), ('y', frame_y),
    ('ts', frame_ts), ('dz', voiced(frame_ts)), ('ch', frame_ch),
]
FRAME = dict(FRAMES)
VOICING_DOT = (20, 88, 7)  # x, y, r


def vowel_ops(v):
    if v == 'a': return [('l', 40,55, 60,55)]
    if v == 'e': return [('fdot', 38,50, 5)]
    if v == 'i': return [('fdot', 62,50, 5)]
    if v == 'o': return [('circ', 50,62, 7)]
    if v == 'u': return [('l', 50,58, 50,74)]
    return []


def glyph_ops(cons, vow):
    """Frame ops, then vowel-mark ops each preceded by a white halo."""
    if cons not in FRAME:
        raise ValueError(f'{cons!r} is not a Ringa consonant')
    ops = [op + ('black',) if op[0] != 'dot' else op for op in FRAME[cons]()]
    for op in vowel_ops(vow) if vow else []:
        ops.append(op + ('halo',))
        ops.append(op + ('black',))
    return ops


HOOK = [('l', 0,0, 0,14, 'black'), ('l', 0,14, 12,14, 'black'), ('l', 12,14, 12,4, 'black')]
PUNCT = {  # drawn in a 20x40 box, baseline at y=30
    '.': [('rect', 5,20, 15,30)],
    '?': [('rect', 2,20, 12,30), ('l', 12,30, 12,38, 'black'), ('l', 12,38, 20,38, 'black')],
    '!': [('l', 10,0, 10,16, 'black'), ('rect', 6,20, 14,28)],
    ',': [('a', 2,18, 20,36, 200, 20, 'black')],
}

# ------------------------------------------------------------- backends
def _arc_points(x0, y0, x1, y1, s, e):
    cx, cy, rx, ry = (x0+x1)/2, (y0+y1)/2, (x1-x0)/2, (y1-y0)/2
    if e < s:
        e += 360
    n = max(2, int((e - s) / 6) + 1)
    return [(cx + rx*math.cos(math.radians(s + (e-s)*k/(n-1))),
             cy + ry*math.sin(math.radians(s + (e-s)*k/(n-1)))) for k in range(n)]


class PILCanvas:
    def __init__(self, draw):
        self.d = draw

    def ops(self, ops, ox, oy, scale=1.0):
        P = lambda x, y: (ox + x*scale, oy + y*scale)
        w = max(2, round(W*scale))
        hw = w + 2*max(1, round(HALO*scale))
        for op in ops:
            kind, color = op[0], (op[-1] if isinstance(op[-1], str) else 'black')
            fill = 255 if color == 'halo' else 0
            if kind == 'dot':
                x, y, r = VOICING_DOT
                self.d.ellipse([*P(x-r, y-r), *P(x+r, y+r)], fill=0)
            elif kind == 'rect':
                self.d.rectangle([*P(op[1], op[2]), *P(op[3], op[4])], fill=0)
            elif kind == 'l':
                self.d.line([*P(op[1], op[2]), *P(op[3], op[4])], fill=fill, width=hw if fill else w)
            elif kind == 'pl':
                self.d.line([P(x, y) for x, y in op[1]], fill=fill, width=hw if fill else w, joint='curve')
            elif kind == 'a':
                pts = [P(x, y) for x, y in _arc_points(*op[1:7])]
                self.d.line(pts, fill=fill, width=hw if fill else w, joint='curve')
            elif kind == 'fdot':
                x, y, r = op[1:4]
                r2 = r + (HALO if fill else 0)
                self.d.ellipse([*P(x-r2, y-r2), *P(x+r2, y+r2)], fill=fill)
            elif kind == 'circ':
                x, y, r = op[1:4]
                if fill:
                    r2 = r + W/2 + HALO
                    self.d.ellipse([*P(x-r2, y-r2), *P(x+r2, y+r2)], fill=255)
                else:
                    self.d.ellipse([*P(x-r, y-r), *P(x+r, y+r)], outline=0, width=w)

    def text(self, x, y, s, size=16):
        self.d.text((x, y), s, fill=0, font=_font(size))


class SVGCanvas:
    def __init__(self):
        self.parts = []

    def ops(self, ops, ox, oy, scale=1.0):
        P = lambda x, y: f'{ox + x*scale:.1f},{oy + y*scale:.1f}'
        w = W*scale
        for op in ops:
            kind, color = op[0], (op[-1] if isinstance(op[-1], str) else 'black')
            col = 'white' if color == 'halo' else 'black'
            sw = w + 2*HALO*scale if color == 'halo' else w
            stroke = f'fill="none" stroke="{col}" stroke-width="{sw:.1f}" stroke-linecap="round" stroke-linejoin="round"'
            if kind == 'dot':
                x, y, r = VOICING_DOT
                self.parts.append(f'<circle cx="{ox+x*scale:.1f}" cy="{oy+y*scale:.1f}" r="{r*scale:.1f}"/>')
            elif kind == 'rect':
                x0, y0, x1, y1 = op[1:5]
                self.parts.append(f'<rect x="{ox+x0*scale:.1f}" y="{oy+y0*scale:.1f}" width="{(x1-x0)*scale:.1f}" height="{(y1-y0)*scale:.1f}"/>')
            elif kind == 'l':
                self.parts.append(f'<polyline points="{P(op[1], op[2])} {P(op[3], op[4])}" {stroke}/>')
            elif kind == 'pl':
                self.parts.append(f'<polyline points="{" ".join(P(x, y) for x, y in op[1])}" {stroke}/>')
            elif kind == 'a':
                pts = ' '.join(P(x, y) for x, y in _arc_points(*op[1:7]))
                self.parts.append(f'<polyline points="{pts}" {stroke}/>')
            elif kind == 'fdot':
                x, y, r = op[1:4]
                r2 = r + (HALO if color == 'halo' else 0)
                self.parts.append(f'<circle cx="{ox+x*scale:.1f}" cy="{oy+y*scale:.1f}" r="{r2*scale:.1f}" fill="{col}"/>')
            elif kind == 'circ':
                x, y, r = op[1:4]
                if color == 'halo':
                    self.parts.append(f'<circle cx="{ox+x*scale:.1f}" cy="{oy+y*scale:.1f}" r="{(r+W/2+HALO)*scale:.1f}" fill="white"/>')
                else:
                    self.parts.append(f'<circle cx="{ox+x*scale:.1f}" cy="{oy+y*scale:.1f}" r="{r*scale:.1f}" {stroke}/>')

    def text(self, x, y, s, size=16):
        s = s.replace('&', '&amp;').replace('<', '&lt;')
        self.parts.append(f'<text x="{x}" y="{y + size}" font-family="DejaVu Sans, sans-serif" font-size="{size}">{s}</text>')


_FONTS = {}
def _font(size):
    from PIL import ImageFont
    if size not in _FONTS:
        try:
            _FONTS[size] = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', size)
        except Exception:
            _FONTS[size] = ImageFont.load_default()
    return _FONTS[size]


def draw_glyph(d, ox, oy, cons, vow, scale=1.0):
    """Draw one glyph on a PIL ImageDraw. vow=None draws the bare consonant mora."""
    PILCanvas(d).ops(glyph_ops(cons, vow), ox, oy, scale)


def draw_hook(d, ox, oy):
    PILCanvas(d).ops(HOOK, ox, oy)


def draw_punct(d, ch, ox, oy):
    PILCanvas(d).ops(PUNCT[ch], ox, oy)

# ---------------------------------------------------------------- chart
CELL, PAD, ROW = 110, 30, 130
BARE_STEP, BARE_SCALE, BARE_PER_ROW = 50, 0.45, 11


def layout(c):
    """Draw the whole chart on canvas c; return (width, height)."""
    gw = PAD*2 + 5*CELL
    c.text(PAD, 20, 'SHIBO - the Ringa syllabary: 115 syllables + 22 bare morae', 20)
    y = 70
    for cons, _ in FRAMES:
        for ci, v in enumerate('aeiou'):
            ox = PAD + ci*CELL + 5
            c.ops(glyph_ops(cons, v), ox, y)
            c.text(ox + 30, y + BOX + 6, (cons or 'Ø') + v)
        y += ROW

    c.text(PAD, y, 'bare consonant morae (codas and geminates):')
    y += 30
    for k, (cons, _) in enumerate(FRAMES[1:]):
        row, col = divmod(k, BARE_PER_ROW)
        bx, by = PAD + col*BARE_STEP, y + row*80
        c.ops(glyph_ops(cons, None), bx, by, BARE_SCALE)
        c.text(bx + 12, by + 50, cons)
    y += 2*80 + 10

    c.text(PAD, y, '-n coda hook:')
    c.ops(HOOK, PAD + 140, y + 4)
    c.text(PAD + 220, y, 'punctuation:')
    for k, (ch, name) in enumerate([('.', 'stop'), ('?', 'question'), ('!', 'exclaim'), (',', 'comma')]):
        px = PAD + 330 + k*60
        c.ops(PUNCT[ch], px, y - 6)
        c.text(px - 8, y + 40, name, 12)
    return gw, y + 70


def main():
    from PIL import Image, ImageDraw
    svg = SVGCanvas()
    gw, gh = layout(svg)
    img = Image.new('L', (gw, gh), 255)
    layout(PILCanvas(ImageDraw.Draw(img)))
    png = os.path.join(OUT, 'shibo-chart.png')
    img.save(png)
    print('wrote', png)
    svgp = os.path.join(OUT, 'shibo-chart.svg')
    with open(svgp, 'w', encoding='utf-8') as fh:
        fh.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{gw}" height="{gh}" viewBox="0 0 {gw} {gh}">\n'
                 f'<rect width="100%" height="100%" fill="white"/>\n' + '\n'.join(svg.parts) + '\n</svg>\n')
    print('wrote', svgp)


if __name__ == '__main__':
    main()
