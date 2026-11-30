#!/usr/bin/env python3
"""Shibo v2: the Ringa script, its glyph geometry and its Unicode (Private Use Area) mapping.

This one module is the single source of truth. The font builder, the chart and the
text converter all import it, so the drawings, the code points and the spelling rules
can never drift apart.

Design (see ringa/06-script.md for the full description):
  * every syllable glyph has two tiers: a CONSONANT SIGN on top and a VOWEL MARK below
  * consonant signs are featural: one base shape per place of articulation,
    and one regular change per manner
        place   labial  arch      p      alveolar  tee   t      palatal  vee  (none)
                velar   chevron   k
        manner  stop        the plain base
                fricative   the base broken open by a gap (air leaks through)
                nasal       the base closed off with a bar (air goes out the nose)
                approximant the base ending in a soft curl
                affricate   the base cut by a short slash (stop + release)
                voiced      one dot at the top right
  * the null consonant (bare vowels) is a plain upright stem
  * a bare consonant mora is the consonant sign alone, small, on the baseline
  * final -n is a separate hook sign

Geometry lives in a 100 x 100 box, y pointing down, baseline at y = 90.
"""
import math

from shapely.geometry import LineString, MultiPoint, Point
from shapely.ops import unary_union

# ------------------------------------------------------------------ inventory
VOWELS = 'aeiou'
# Row order of the code chart (the null consonant first, then the doc's order)
CONSONANTS = ['', 'p', 'b', 't', 'd', 'k', 'g', 'f', 'v', 's', 'z', 'sh', 'j',
              'h', 'm', 'n', 'ny', 'w', 'r', 'y', 'ts', 'dz', 'ch']

# --------------------------------------------------------------- Unicode map
# U+EE00-U+EEFF lies in the BMP Private Use Area. The ConScript registries
# (CSUR and UCSUR) use E000-EDFF and F4C0-F4EF / F8A0-F8FF, so EE00 is free.
BLOCK_START = 0xEE00
BARE_COL = 5            # column of the bare consonant mora in each row
ROW_LEN = 8             # columns 6 and 7 of each row are reserved
SIGNS_ROW = 23          # row 23 holds the hook and the punctuation
SIGNS = {'n-hook': 0, '.': 1, ',': 2, '?': 3, '!': 4}
SIGN_NAMES = {'n-hook': 'final -n hook', '.': 'full stop', ',': 'comma',
              '?': 'question mark', '!': 'exclamation mark'}


def codepoint(cons, vowel):
    """Code point of a syllable (vowel in aeiou) or bare mora (vowel None)."""
    row = CONSONANTS.index(cons)
    if vowel is None:
        if not cons:
            raise ValueError('the null consonant has no bare form')
        return BLOCK_START + row * ROW_LEN + BARE_COL
    return BLOCK_START + row * ROW_LEN + VOWELS.index(vowel)


def sign_codepoint(name):
    return BLOCK_START + SIGNS_ROW * ROW_LEN + SIGNS[name]


def all_signs():
    """Every encoded sign as (codepoint, glyph_name, label, kind, cons, vowel)."""
    out = []
    for cons in CONSONANTS:
        for v in VOWELS:
            out.append((codepoint(cons, v), f'shibo_{cons or "q"}{v}', (cons + v), 'syllable', cons, v))
        if cons:
            out.append((codepoint(cons, None), f'shibo_{cons}_bare', cons, 'bare', cons, None))
    for name in SIGNS:
        gname = {'n-hook': 'shibo_nhook', '.': 'shibo_stop', ',': 'shibo_comma',
                 '?': 'shibo_question', '!': 'shibo_exclam'}[name]
        out.append((sign_codepoint(name), gname, name, 'sign', None, None))
    return sorted(out)


# ------------------------------------------------------------------ geometry
SW = 7.0          # stroke width
HALF = SW / 2
GAP = 11.0        # width of the fricative gap
BASE = 90.0       # baseline
VOICE_DOT = (79.0, 17.0, 5.0)


def arc(cx, cy, rx, ry, a0, a1, step=4.0):
    """Points along an ellipse arc; angles in degrees, y down (90 = bottom)."""
    n = max(2, int(abs(a1 - a0) / step) + 1)
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * k / (n - 1))),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * k / (n - 1)))) for k in range(n)]


# A sign is a list of primitives:
#   ('s', [(x,y),...])   a stroke (polyline, round caps and joins)
#   ('d', x, y, r)       a filled dot
#   ('o', x, y, r)       a ring (r is the centre-line radius)

# --- base shapes and their manner variants -------------------------------
# Labial: an arch, the shape of closed lips.
ARCH_TOP, ARCH_FOOT = 16.0, 58.0
def _arch(l=30, r=70):
    cx, rx = (l + r) / 2, (r - l) / 2
    cy = ARCH_TOP + rx
    return [(l, ARCH_FOOT)] + arc(cx, cy, rx, rx, 180, 360) + [(r, ARCH_FOOT)]


def labial(manner):
    if manner == 'stop':
        return [('s', _arch())]
    if manner == 'fric':      # arch split at the crown
        cy = ARCH_TOP + 20
        half = math.degrees(math.asin((GAP / 2 + HALF) / 20))
        return [('s', [(30, ARCH_FOOT)] + arc(50, cy, 20, 20, 180, 270 - half)),
                ('s', arc(50, cy, 20, 20, 270 + half, 360) + [(70, ARCH_FOOT)])]
    if manner == 'nasal':     # arch closed at the feet: a dome
        return [('s', _arch() + [(30, ARCH_FOOT)])]
    if manner == 'approx':    # right foot curls outward
        pts = _arch()[:-1] + [(70, ARCH_FOOT - 7)] + arc(77, ARCH_FOOT - 7, 7, 7, 180, 90, step=10)
        return [('s', pts)]
    raise KeyError(manner)


# Alveolar: a tee, the tongue tip touching the ridge.
TEE_BAR, TEE_FOOT = 17.0, 58.0
def alveolar(manner):
    bar = ('s', [(29, TEE_BAR), (71, TEE_BAR)])
    if manner == 'stop':
        return [bar, ('s', [(50, TEE_BAR), (50, TEE_FOOT)])]
    if manner == 'fric':      # stem lifted off the bar
        return [bar, ('s', [(50, TEE_BAR + GAP + SW), (50, TEE_FOOT)])]
    if manner == 'nasal':     # stem closed with a foot bar
        return [bar, ('s', [(50, TEE_BAR), (50, TEE_FOOT)]), ('s', [(34, TEE_FOOT), (66, TEE_FOOT)])]
    if manner == 'approx':    # stem curls to the left at the foot
        return [bar, ('s', [(50, TEE_BAR), (50, TEE_FOOT - 9)] + arc(41, TEE_FOOT - 9, 9, 9, 0, 160, step=10))]
    if manner == 'affr':      # tee cut by a slash
        return [bar, ('s', [(50, TEE_BAR), (50, TEE_FOOT)]), ('s', [(42, 46), (58, 33)])]
    raise KeyError(manner)


# Palatal: a vee, the tongue body rising to the hard palate.
VEE_TOP, VEE_FOOT = 17.0, 58.0
def _vee_pts():
    return [(30, VEE_TOP), (50, VEE_FOOT), (70, VEE_TOP)]


def palatal(manner):
    if manner == 'fric':      # vee split at the point
        stop_y = VEE_FOOT - 11
        fx = 20 * (stop_y - VEE_TOP) / (VEE_FOOT - VEE_TOP)
        return [('s', [(30, VEE_TOP), (30 + fx, stop_y)]), ('s', [(70, VEE_TOP), (70 - fx, stop_y)])]
    if manner == 'nasal':     # vee closed at the top: a triangle
        return [('s', _vee_pts() + [(30, VEE_TOP)])]
    if manner == 'approx':    # right arm curls outward at the top
        return [('s', [(30, VEE_TOP), (50, VEE_FOOT), (66, VEE_TOP + 8)] + arc(73, VEE_TOP + 4, 8, 8, 150, 300, step=10))]
    if manner == 'affr':      # vee cut by a slash
        return [('s', _vee_pts()), ('s', [(32, 44), (48, 31)])]
    raise KeyError(manner)


# Velar: a chevron, the back of the tongue meeting the soft palate.
def velar(manner):
    if manner == 'stop':
        return [('s', [(68, 16), (32, 37), (68, 58)])]
    if manner == 'fric':      # chevron broken at the point
        return [('s', [(68, 16), (41, 32)]), ('s', [(41, 42), (68, 58)])]
    raise KeyError(manner)


def null_cons():
    # the empty consonant: a small open diamond, 'a mouth with nothing in it'
    return [('s', [(50, 24), (63, 39), (50, 54), (37, 39), (50, 24)])]


VOICED_OF = {'b': 'p', 'd': 't', 'g': 'k', 'v': 'f', 'z': 's', 'j': 'sh', 'dz': 'ts'}
BASE_SIGN = {
    'p': lambda: labial('stop'), 'f': lambda: labial('fric'),
    'm': lambda: labial('nasal'), 'w': lambda: labial('approx'),
    't': lambda: alveolar('stop'), 's': lambda: alveolar('fric'),
    'n': lambda: alveolar('nasal'), 'r': lambda: alveolar('approx'),
    'ts': lambda: alveolar('affr'),
    'sh': lambda: palatal('fric'), 'ny': lambda: palatal('nasal'),
    'y': lambda: palatal('approx'), 'ch': lambda: palatal('affr'),
    'k': lambda: velar('stop'), 'h': lambda: velar('fric'),
    '': null_cons,
}


def consonant_sign(cons):
    if cons in VOICED_OF:
        return BASE_SIGN[VOICED_OF[cons]]() + [('d', *VOICE_DOT)]
    return BASE_SIGN[cons]()


VY = 80.0   # vowel tier centre line
def vowel_mark(v):
    if v == 'a':
        return [('s', [(35, VY), (65, VY)])]
    if v == 'e':
        return [('s', [(37, VY + 6), (50, VY - 6), (63, VY + 6)])]
    if v == 'i':
        return [('d', 50, VY, 5.2)]
    if v == 'o':
        return [('o', 50, VY, 8.5)]
    if v == 'u':
        return [('s', arc(50, VY - 6, 12, 12, 0, 180, step=6))]
    raise KeyError(v)


def transform(prims, s, ox, oy, px=50.0, py=58.0):
    """Scale prims by s about (px, py), then move that point to (ox, oy)."""
    T = lambda x, y: (ox + (x - px) * s, oy + (y - py) * s)
    out = []
    for p in prims:
        if p[0] == 's':
            out.append(('s', [T(x, y) for x, y in p[1]], s))
        else:
            out.append((p[0], *T(p[1], p[2]), p[3] * s, s))
    return out


BARE_SCALE = 0.62

def sign_prims(kind, cons=None, vowel=None, name=None):
    """Primitives of one encoded sign, plus its advance width (box units)."""
    if kind == 'syllable':
        return consonant_sign(cons) + vowel_mark(vowel), 100.0
    if kind == 'bare':   # consonant sign alone, small, standing on the baseline
        return transform(consonant_sign(cons), BARE_SCALE, 34.0, BASE), 70.0 * BARE_SCALE + 10
    if name == 'n-hook':  # a short hanging stroke that turns right, under the line
        return [('s', [(22, 64), (22, 84)] + arc(31, 84, 9, 9, 180, 90, step=10) + [(40, 93)])], 46.0
    if name == '.':
        return [('o', 24, 83, 7.5)], 48.0
    if name == ',':
        return [('s', [(26, 78), (18, 94)])], 40.0
    if name == '?':   # the stop with a rising tail
        return [('o', 22, 83, 7.5), ('s', [(29, 78), (40, 58)])], 50.0
    if name == '!':   # a wedge standing on the line
        return [('s', [(24, 86), (24, 56)]), ('d', 24, 86, 4.5)], 40.0
    raise KeyError((kind, cons, vowel, name))


# The pen: an oval nib held at a fixed angle, like a broad brush-pen. Down strokes
# come out heavier than cross strokes, which gives Shibo its calm, written look.
NIB_LONG, NIB_SHORT, NIB_ANGLE = 5.0, 2.7, 28.0   # semi-axes and angle in degrees


def _nib(x, y, s=1.0):
    a = math.radians(-NIB_ANGLE)
    pts = []
    for k in range(24):
        t = 2 * math.pi * k / 24
        ex, ey = NIB_LONG * s * math.cos(t), NIB_SHORT * s * math.sin(t)
        pts.append((x + ex * math.cos(a) - ey * math.sin(a), y + ex * math.sin(a) + ey * math.cos(a)))
    return MultiPoint(pts)


def _pen_stroke(points, s=1.0):
    line = LineString(points)
    n = max(2, int(line.length / 1.2) + 1)
    dense = [line.interpolate(line.length * k / (n - 1)) for k in range(n)]
    hulls = [_nib(a.x, a.y, s).union(_nib(b.x, b.y, s)).convex_hull for a, b in zip(dense, dense[1:])]
    return unary_union(hulls)


def prims_to_shape(prims):
    parts = []
    for p in prims:
        if p[0] == 's':
            parts.append(_pen_stroke(p[1], p[2] if len(p) == 3 else 1.0))
        elif p[0] == 'd':
            parts.append(Point(p[1], p[2]).buffer(p[3], quad_segs=16))
        elif p[0] == 'o':
            s = p[4] if len(p) == 5 else 1.0
            parts.append(_pen_stroke(arc(p[1], p[2], p[3], p[3], 0, 360, step=6), s))
    return unary_union(parts).buffer(0)


def sign_shape(kind, cons=None, vowel=None, name=None):
    prims, adv = sign_prims(kind, cons, vowel, name)
    return prims_to_shape(prims), adv


def shape_to_svg_path(shape, ox=0.0, oy=0.0, scale=1.0):
    """SVG path data (fill-rule evenodd) for a shapely (Multi)Polygon."""
    polys = getattr(shape, 'geoms', [shape])
    d = []
    for poly in polys:
        for ring in [poly.exterior, *poly.interiors]:
            pts = list(ring.coords)[:-1]
            d.append('M' + ' L'.join(f'{ox + x*scale:.1f},{oy + y*scale:.1f}' for x, y in pts) + 'Z')
    return ''.join(d)


# ------------------------------------------------------------ spelling rules
import re

GEMI = {'kk': 'k', 'gg': 'g', 'ss': 's', 'zz': 'z', 'tt': 't', 'dd': 'd', 'pp': 'p', 'bb': 'b',
        'mm': 'm', 'ff': 'f', 'vv': 'v', 'hh': 'h', 'ww': 'w', 'rr': 'r', 'yy': 'y',
        'tts': 'ts', 'ddz': 'dz', 'ssh': 'sh', 'tch': 'ch', 'nny': 'ny'}
_CONS_LONGEST = sorted((c for c in CONSONANTS if c), key=len, reverse=True)


class RingaSpellingError(ValueError):
    pass


def syllabify(word):
    """Split one romanized word into units:
         (cons, vowel, coda)  a syllable; coda is '' or 'n'
         (cons, None, '')     a bare consonant mora (final coda or held geminate)
    Raises RingaSpellingError on anything Ringa's phonology does not allow."""
    w = word.lower()
    if not re.fullmatch(r"[a-z']+", w):
        raise RingaSpellingError(f'{word!r}: only the letters of the Ringa alphabet are allowed')
    out, i = [], 0
    while i < len(w):
        hit = next((g for g in sorted(GEMI, key=len, reverse=True)
                    if w.startswith(g, i) and i + len(g) < len(w) and w[i + len(g)] in VOWELS), None)
        if hit:
            bare = GEMI[hit]
            out.append((bare, None, ''))
            i += len(hit) - len(bare)
            continue
        c = next((c for c in _CONS_LONGEST if w.startswith(c, i)), '')
        if not c and w[i] not in VOWELS:
            raise RingaSpellingError(f'{word!r}: {w[i]!r} is not a Ringa letter')
        j = i + len(c)
        if j == len(w) and c:
            out.append((c, None, ''))
            break
        if j >= len(w) or w[j] not in VOWELS:
            raise RingaSpellingError(f'{word!r}: consonant {c!r} must be followed by a vowel '
                                     f'(clusters are not allowed) at "{w[i:]}"')
        v = w[j]
        i = j + 1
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
                n, i = 'n', i + 1
        out.append((c, v, n))
    return out


def to_shibo(text, spaces=True):
    """Convert romanized Ringa to Shibo Private Use Area text.
    Letters become syllable signs, . , ? ! become Shibo punctuation, and spaces are
    kept (Shibo needs no word spaces; pass spaces=False to drop them)."""
    out = []
    for tok in re.findall(r"[A-Za-z']+|[.,?!]|\s+|.", text):
        if tok[0].isalpha() or tok[0] == "'":
            for c, v, n in syllabify(tok):
                out.append(chr(codepoint(c, v)))
                if n:
                    out.append(chr(sign_codepoint('n-hook')))
        elif tok in SIGNS:
            out.append(chr(sign_codepoint(tok)))
        elif tok.isspace():
            if spaces:
                out.append(' ' if '\n' not in tok else '\n')
        else:
            raise RingaSpellingError(f'{tok!r} is not part of Ringa writing')
    return ''.join(out)


def from_shibo(text):
    """Convert Shibo Private Use Area text back to romanized Ringa."""
    table = {}
    for cp, _, label, kind, cons, v in all_signs():
        table[cp] = (kind, cons, v, label)
    out = []
    chars = list(text)
    for k, ch in enumerate(chars):
        info = table.get(ord(ch))
        if info is None:
            out.append(ch)
            continue
        kind, cons, v, label = info
        nxt = table.get(ord(chars[k + 1])) if k + 1 < len(chars) else None
        if kind == 'syllable':
            out.append(cons + v)
        elif kind == 'bare':
            # a geminate doubles only the first letter of a digraph (tts, ssh, tch, nny, ddz)
            same = nxt and nxt[0] == 'syllable' and nxt[1] == cons
            out.append(cons[0] if same else cons)
        elif label == 'n-hook':
            # write n' when the next syllable starts with a vowel or y, or n-n would misread
            starts = nxt[1] if nxt and nxt[0] == 'syllable' else None
            out.append("n'" if starts in ('', 'y', 'ny') else 'n')
        else:
            out.append(label)
    return ''.join(out)
