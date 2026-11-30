#!/usr/bin/env python3
"""Generate the complete Shibo glyph chart (SVG + PNG) for Ringa.

Every glyph is constructed from the rules in 06-script.md:
  consonant frame (per articulation class) + vowel mark (+ voicing dot).
Because the chart is parametric, it provably covers every legal Ringa syllable.
"""
import os

OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOX = 100          # glyph design space 100x100
W = 6              # stroke width

# ---------------------------------------------------------------- frames
# Each frame is a list of ops: ('l', x1,y1,x2,y2) line | ('a', x0,y0,x1,y1, s,e) arc
def F(x): return int(round(x))

def frame_p():   return [('l', 30,20, 70,20), ('l', 30,20, 30,80), ('l', 70,20, 70,80)]
def frame_b():   return frame_p() + [('dot',)]
def frame_t():   return [('l', 28,80, 50,28), ('l', 50,28, 72,80)]
def frame_d():   return frame_t() + [('dot',)]
def frame_k():   return [('pl', [(66,18), (34,50), (66,82)])]
def frame_g():   return frame_k() + [('dot',)]
def frame_f():   return [('a', 28,25, 62,85, 90, 270)]
def frame_v():   return frame_f() + [('dot',)]
def frame_s():   return [('pl', [(64,24), (40,38), (64,52), (40,66)])]
def frame_z():   return frame_s() + [('dot',)]
def frame_sh():  return [('l', 58,22, 40,34), ('l', 58,44, 40,56), ('l', 58,66, 40,78)]
def frame_j():   return frame_sh() + [('dot',)]
def frame_h():   return [('a', 30,40, 70,80, 180, 360)]
def frame_m():   return [('a', 28,42, 50,78, 180, 360), ('a', 50,42, 72,78, 180, 360)]
def frame_n():   return [('a', 32,42, 68,78, 180, 360)]
def frame_ny():  return frame_n() + [('a', 54,16, 78,38, 90, 270)]
def frame_w():   return [('a', 26,30, 62,50, 180, 360), ('a', 38,52, 74,72, 180, 360)]
def frame_r():   return [('a', 30,34, 66,60, 180, 360), ('l', 62,47, 62,82)]
def frame_y():   return [('l', 50,18, 50,58), ('l', 32,40, 50,58), ('l', 68,40, 50,58)]
def frame_ts():  return frame_t() + [('l', 74,58, 62,70)]
def frame_dz():  return frame_ts() + [('dot',)]
def frame_ch():  return frame_t() + [('a', 38,10, 62,30, 180, 360)]
def frame_cradle(): return [('a', 30,62, 70,88, 180, 360)]  # bare vowels

FRAMES = [
    ('',   frame_cradle, False), ('p', frame_p, False), ('b', frame_b, False),
    ('t', frame_t, False), ('d', frame_d, False), ('k', frame_k, False),
    ('g', frame_g, False), ('f', frame_f, False), ('v', frame_v, False),
    ('s', frame_s, False), ('z', frame_z, False), ('sh', frame_sh, False),
    ('j', frame_j, False), ('h', frame_h, False), ('m', frame_m, False),
    ('n', frame_n, False), ('ny', frame_ny, False), ('w', frame_w, False),
    ('r', frame_r, False), ('y', frame_y, False), ('ts', frame_ts, False),
    ('dz', frame_dz, False), ('ch', frame_ch, False),
]

VOWELS = {  # vowel marks inside the frame
    'a': ('a-mark',), 'e': ('e-mark',), 'i': ('i-mark',),
    'o': ('o-mark',), 'u': ('u-mark',),
}

VOICING_DOT = (20, 88, 7)  # x, y, r

# extra marks drawn after the frame
def vowel_ops(v):
    if v == 'a': return [('l', 40,55, 60,55)]
    if v == 'e': return [('fdot', 38,50, 5)]
    if v == 'i': return [('fdot', 62,50, 5)]
    if v == 'o': return [('circ', 50,62, 7)]
    if v == 'u': return [('l', 50,58, 50,74)]
    return []

# ------------------------------------------------------------- rendering
def draw_glyph(d, ox, oy, cons, vow, scale=1.0):
    """PIL draw callback version. d must expose line/arc/ellipse.
    vow=None draws the bare consonant mora (frame alone)."""
    base = next(f for c, f, _ in FRAMES if c == cons)
    ops = base() + (vowel_ops(vow) if vow else [])
    for op in ops:
        if op[0] == 'dot':
            x, y, r = VOICING_DOT
            d.ellipse([ox+F((x-r)*scale), oy+F((y-r)*scale),
                       ox+F((x+r)*scale), oy+F((y+r)*scale)], fill=0)
        elif op[0] == 'l':
            d.line([ox+F(op[1]*scale), oy+F(op[2]*scale),
                    ox+F(op[3]*scale), oy+F(op[4]*scale)], fill=0, width=W)
        elif op[0] == 'pl':
            pts = [(ox+F(px*scale), oy+F(py*scale)) for px, py in op[1]]
            d.line(pts, fill=0, width=W)
        elif op[0] == 'a':
            x0, y0, x1, y1, s, e = op[1:]
            d.arc([ox+F(x0*scale), oy+F(y0*scale), ox+F(x1*scale), oy+F(y1*scale)],
                  s, e, fill=0, width=W)
        elif op[0] == 'fdot':
            x, y, r = op[1:]
            d.ellipse([ox+F((x-r)*scale), oy+F((y-r)*scale),
                       ox+F((x+r)*scale), oy+F((y+r)*scale)], fill=0)
        elif op[0] == 'circ':
            x, y, r = op[1:]
            d.ellipse([ox+F((x-r)*scale), oy+F((y-r)*scale),
                       ox+F((x+r)*scale), oy+F((y+r)*scale)], outline=0, width=W)

def svg_glyph(cons, vow):
    parts = []
    base = next(f for c, f, _ in FRAMES if c == cons)
    ops = base() + vowel_ops(vow)
    for op in ops:
        if op[0] == 'dot':
            x, y, r = VOICING_DOT
            parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="black"/>')
        elif op[0] == 'l':
            parts.append(f'<line x1="{op[1]}" y1="{op[2]}" x2="{op[3]}" y2="{op[4]}" stroke="black" stroke-width="{W}"/>')
        elif op[0] == 'pl':
            pts = ' '.join(f'{px},{py}' for px, py in op[1])
            parts.append(f'<polyline points="{pts}" fill="none" stroke="black" stroke-width="{W}" stroke-linejoin="round"/>')
        elif op[0] == 'a':
            x0, y0, x1, y1, s, e = op[1:]
            cx, cy = (x0+x1)/2, (y0+y1)/2
            rx, ry = (x1-x0)/2, (y1-y0)/2
            parts.append(f'<path d="M {cx+rx*1.0:.1f} {cy:.1f} A {rx:.1f} {ry:.1f} 0 0 1 {cx:.1f} {cy-ry:.1f} A {rx:.1f} {ry:.1f} 0 0 1 {cx-rx:.1f} {cy:.1f}" fill="none" stroke="black" stroke-width="{W}"/>')
        elif op[0] == 'fdot':
            x, y, r = op[1:]
            parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="black"/>')
        elif op[0] == 'circ':
            x, y, r = op[1:]
            parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="black" stroke-width="{W}"/>')
    return parts

# ---------------------------------------------------------------- chart
def main():
    from PIL import Image, ImageDraw, ImageFont
    rows = FRAMES
    cell, pad, lab = 110, 30, 26
    gw = pad*2 + 5*cell
    gh = 90 + (len(rows)+2)*130
    img = Image.new('L', (gw, gh), 255)
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 20)
        small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 16)
    except Exception:
        font = small = ImageFont.load_default()
    d.text((pad, 20), "SHIBO - the Ringa syllabary (complete chart: 115 syllables + 22 bare morae)", fill=0, font=font)

    y = 70
    for cons, fn, _ in rows:
        for ci, v in enumerate('aeiou'):
            ox = pad + ci*cell + 5
            draw_glyph(d, ox, y, cons, v, scale=1.0)
            d.text((ox+30, y+BOX+8), (cons or 'Ø')+v, fill=0, font=small)
        y += 130

    # bare consonant morae row (small frames, no vowel marks)
    d.text((pad, y), "bare consonant morae (codas and geminates):", fill=0, font=small)
    for ci, (cons, fn, _) in enumerate(FRAMES[1:]):
        bx = pad + 5 + ci * (cell - 20)
        draw_glyph(d, bx, y + 30, cons, None, scale=0.6)
        d.text((bx + 20, y + 100), cons, fill=0, font=small)

    # coda -n hook + punctuation row
    y += 130
    d.text((pad, y), "-n coda hook:", fill=0, font=small)
    d.line([pad+150, y+70, pad+150, y+90], fill=0, width=W)
    d.line([pad+150, y+90, pad+162, y+90], fill=0, width=W)
    d.line([pad+162, y+90, pad+162, y+78], fill=0, width=W)
    d.text((pad+150, y+100), "-n", fill=0, font=small)
    d.text((pad+240, y), "punctuation: stop, question, exclaim, comma:", fill=0, font=small)
    px = pad+500
    d.rectangle([px, y+60, px+10, y+70], fill=0)
    d.rectangle([px+40, y+60, px+50, y+70], fill=0)
    d.line([px+50, y+70, px+50, y+80], fill=0, width=W)
    d.line([px+50, y+80, px+62, y+80], fill=0, width=W)
    d.line([px+100, y+45, px+100, y+62], fill=0, width=W)
    d.rectangle([px+96, y+66, px+104, y+74], fill=0)
    d.arc([px+140, y+58, px+158, y+76], 200, 20, fill=0, width=W)

    png = os.path.join(OUT, 'shibo-chart.png')
    img.save(png)
    print('wrote', png)

    # ---- SVG mirror
    rows_svg = []
    for ri, (cons, fn, _) in enumerate(rows):
        cells = []
        for ci, v in enumerate('aeiou'):
            g = svg_glyph(cons, v)
            cells.append(f'<g transform="translate({pad + ci*cell}, {70 + ri*130})">\n' +
                         '\n'.join(g) +
                         f'\n<text x="30" y="118" font-size="14" text-anchor="middle" fill="#666">{(cons or "Ø")+v}</text></g>')
        rows_svg.append('\n'.join(cells))
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{gw}" height="{gh}">
<rect width="100%" height="100%" fill="white"/>
<text x="{pad}" y="40" font-size="20">SHIBO — the Ringa syllabary (complete chart: 115 syllables + 22 bare morae)</text>
{chr(10).join(rows_svg)}
<text x="{pad}" y="{70+len(rows)*130+6}" font-size="16">-n coda hook:</text>
<line x1="{pad+150}" y1="{70+len(rows)*130+70}" x2="{pad+150}" y2="{70+len(rows)*130+90}" stroke="black" stroke-width="{W}"/>
<line x1="{pad+150}" y1="{70+len(rows)*130+90}" x2="{pad+162}" y2="{70+len(rows)*130+90}" stroke="black" stroke-width="{W}"/>
<line x1="{pad+162}" y1="{70+len(rows)*130+90}" x2="{pad+162}" y2="{70+len(rows)*130+78}" stroke="black" stroke-width="{W}"/>
<text x="{pad+240}" y="{70+len(rows)*130+6}" font-size="16">punctuation: stop, question, exclaim, comma:</text>
</svg>'''
    svgp = os.path.join(OUT, 'shibo-chart.svg')
    open(svgp, 'w').write(svg)
    print('wrote', svgp)

if __name__ == '__main__':
    main()
