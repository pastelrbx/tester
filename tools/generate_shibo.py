#!/usr/bin/env python3
"""Draw the Shibo code chart: every sign, its romanization and its code point.

Usage: python3 tools/generate_shibo.py
Output: ringa/shibo-chart.svg and ringa/shibo-chart.png (the PNG needs Playwright;
        without it only the SVG is written).

The glyphs come from tools/shibo.py, the same geometry the font is built from.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shibo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'ringa')

PAPER, INK, MUTED, RULE = '#faf7f0', '#1f1b16', '#8a8173', '#e6dfd1'
PLACE = {  # colour per place of articulation
    'none':     ('#8a8173', 'no consonant'),
    'labial':   ('#c4553b', 'labial · bowl'),
    'alveolar': ('#23807a', 'alveolar · dash'),
    'palatal':  ('#5150a3', 'palatal · curl'),
    'velar':    ('#b7862a', 'velar · angle'),
}
PLACE_OF = {'': 'none', 'p': 'labial', 'b': 'labial', 'f': 'labial', 'v': 'labial', 'm': 'labial', 'w': 'labial',
            't': 'alveolar', 'd': 'alveolar', 's': 'alveolar', 'z': 'alveolar', 'n': 'alveolar', 'r': 'alveolar',
            'ts': 'alveolar', 'dz': 'alveolar', 'sh': 'palatal', 'j': 'palatal', 'ny': 'palatal', 'y': 'palatal',
            'ch': 'palatal', 'k': 'velar', 'g': 'velar', 'h': 'velar'}
MANNER = {'': 'bare vowel', 'p': 'stop', 'b': 'stop, voiced', 't': 'stop', 'd': 'stop, voiced', 'k': 'stop',
          'g': 'stop, voiced', 'f': 'fricative', 'v': 'fricative, voiced', 's': 'fricative',
          'z': 'fricative, voiced', 'sh': 'fricative', 'j': 'fricative, voiced', 'h': 'fricative',
          'm': 'nasal', 'n': 'nasal', 'ny': 'nasal', 'w': 'approximant', 'r': 'approximant',
          'y': 'approximant', 'ts': 'affricate', 'dz': 'affricate, voiced', 'ch': 'affricate'}

CELL_W, CELL_H, G = 92, 104, 0.62     # cell size and glyph scale (box units -> px)
LABEL_W, LEFT, TOP = 150, 40, 150


def glyph(kind, cons=None, vowel=None, name=None, x=0, y=0, scale=G, color=INK):
    shape, _ = shibo.sign_shape(kind, cons, vowel, name)
    return f'<path fill="{color}" fill-rule="evenodd" d="{shibo.shape_to_svg_path(shape, x, y, scale)}"/>'


def text(x, y, s, size=13, color=INK, anchor='start', weight=400, family='Inter, Helvetica, Arial, sans-serif', ls=0):
    s = s.replace('&', '&amp;').replace('<', '&lt;')
    return (f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" fill="{color}" '
            f'text-anchor="{anchor}" font-weight="{weight}" letter-spacing="{ls}">{s}</text>')


def chart():
    cols = list(shibo.VOWELS) + ['bare']
    width = LEFT * 2 + LABEL_W + CELL_W * len(cols)
    p = []
    p.append(text(LEFT, 62, 'Shibo', 40, INK, weight=700, family='Georgia, serif'))
    p.append(text(LEFT + 118, 62, 'the Ringa syllabary', 20, MUTED, family='Georgia, serif'))
    p.append(text(LEFT, 92, 'Unicode Private Use Area  U+EE00–U+EEBC  ·  code point = EE00 + 8 × row + column',
                  13, MUTED, ls=0.3))
    # column heads
    for ci, c in enumerate(cols):
        cx = LEFT + LABEL_W + ci * CELL_W + CELL_W / 2
        p.append(text(cx, TOP - 18, c if c != 'bare' else 'bare mora', 15 if c != 'bare' else 12,
                      INK if c != 'bare' else MUTED, 'middle', 600))
    y = TOP
    for ri, cons in enumerate(shibo.CONSONANTS):
        place = PLACE_OF[cons]
        color = PLACE[place][0]
        if ri % 2 == 0:
            p.append(f'<rect x="{LEFT - 10}" y="{y}" width="{width - 2 * LEFT + 20}" height="{CELL_H}" fill="#f3eee3" rx="8"/>')
        p.append(f'<rect x="{LEFT}" y="{y + 20}" width="5" height="{CELL_H - 40}" rx="2.5" fill="{color}"/>')
        p.append(text(LEFT + 18, y + CELL_H / 2 + 2, cons or 'Ø', 22, INK, weight=600, family='Georgia, serif'))
        p.append(text(LEFT + 18, y + CELL_H / 2 + 22, MANNER[cons], 11, MUTED))
        p.append(text(LEFT + 18, y + CELL_H / 2 - 22, f'row {ri}', 10, color, weight=600, ls=0.5))
        for ci, c in enumerate(cols):
            x0 = LEFT + LABEL_W + ci * CELL_W
            if c == 'bare':
                if not cons:
                    continue
                cp = shibo.codepoint(cons, None)
                p.append(glyph('bare', cons, None, x=x0 + (CELL_W - 100 * G) / 2 + 12, y=y + 2))
                label = cons
            else:
                cp = shibo.codepoint(cons, c)
                p.append(glyph('syllable', cons, c, x=x0 + (CELL_W - 100 * G) / 2 + 3, y=y + 2))
                label = cons + c
            p.append(text(x0 + CELL_W / 2, y + CELL_H - 18, label, 12, INK, 'middle', 600))
            p.append(text(x0 + CELL_W / 2, y + CELL_H - 5, f'{cp:04X}', 9, MUTED, 'middle',
                          family='ui-monospace, Menlo, monospace'))
        y += CELL_H

    # hook and punctuation
    y += 30
    p.append(text(LEFT, y, 'Signs', 18, INK, weight=700, family='Georgia, serif'))
    y += 16
    for k, name in enumerate(shibo.SIGNS):
        x0 = LEFT + k * 130
        cp = shibo.sign_codepoint(name)
        p.append(f'<rect x="{x0}" y="{y}" width="118" height="{CELL_H}" rx="8" fill="#f3eee3"/>')
        p.append(glyph('sign', name=name, x=x0 + 34, y=y + 2))
        p.append(text(x0 + 59, y + CELL_H - 18, shibo.SIGN_NAMES[name], 11, INK, 'middle', 600))
        p.append(text(x0 + 59, y + CELL_H - 5, f'{cp:04X}', 9, MUTED, 'middle', family='ui-monospace, Menlo, monospace'))
    y += CELL_H + 34

    # legend
    lx = LEFT
    for place in ['labial', 'alveolar', 'palatal', 'velar']:
        color, label = PLACE[place]
        p.append(f'<rect x="{lx}" y="{y - 10}" width="12" height="12" rx="3" fill="{color}"/>')
        p.append(text(lx + 18, y, label, 12, INK))
        lx += 150
    y += 24
    p.append(text(LEFT, y, 'fricative = tick beside the stem  ·  nasal = head closed into a loop  ·  approximant = wavy head', 12, MUTED))
    y += 20
    p.append(text(LEFT, y, 'affricate = tick across the head  ·  voiced = two marks at the top right  ·  ring = nothing there', 12, MUTED))
    height = y + 36
    body = '\n'.join(p)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
            f'viewBox="0 0 {width} {height}">\n<rect width="100%" height="100%" fill="{PAPER}"/>\n{body}\n</svg>\n'), width, height


def main():
    svg, w, h = chart()
    svgp = os.path.join(OUT, 'shibo-chart.svg')
    with open(svgp, 'w', encoding='utf-8') as fh:
        fh.write(svg)
    print('wrote', svgp)
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print('Playwright not installed: skipped the PNG')
        return
    pngp = os.path.join(OUT, 'shibo-chart.png')
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        page = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1.5)
        page.set_content(f'<html><body style="margin:0">{svg}</body></html>')
        page.screenshot(path=pngp, full_page=True)
        b.close()
    print('wrote', pngp)


if __name__ == '__main__':
    main()
