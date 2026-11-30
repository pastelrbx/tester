# 06 — Shibo: the Ringa Script

> **Shibo** (from *skribo* → **shibo**, Ringa's own word for "write") is Ringa's native writing system: a **featural syllabary** with its own block of Unicode code points and its own font. Learn **4 base shapes, 4 ways to change them, 1 voicing dot and 5 vowel marks**, and you can read and write all 115 syllables and all 22 bare consonants.

![The Shibo code chart](shibo-chart.png)

*Version 2 (2026-11-30). This replaces the first Shibo design, which was redrawn from scratch.*

---

## 1. Design principles

1. **One sign = one mora.** A syllable is one sign, a bare consonant is one (small) sign, final *-n* is one hook sign. Nothing fuses, nothing changes shape in context.
2. **Two tiers.** Every syllable sign has the **consonant on top** and the **vowel below**, always in the same places, like the two halves of a kana-sized square.
3. **The shape is the sound.** The consonant sign is built from where the sound is made (its *base shape*) and how it is made (one regular *change*). Sounds that are related look related.
4. **Written with a pen.** All signs are drawn with the same oval nib held at an angle, so down strokes are heavy and cross strokes are light. It looks written, not typed, at any size.
5. **The grid is the alphabet.** There are no gaps and no exceptions: every cell of the phonology grid (01-phonology.md §3) has a sign, and every sign is built by the rules below.

## 2. The consonant: four base shapes

The base shape is a picture of the place in the mouth where the sound is made.

| Place | Base shape | Picture | Stop |
|---|---|---|---|
| **Labial** (lips) | an **arch** ∩ | two closed lips | **p** |
| **Alveolar** (tongue tip) | a **tee** ⊤ | the tongue tip pressed to the ridge | **t** |
| **Palatal** (tongue body) | a **vee** ∨ | the tongue body rising to the palate | — (only the changes below) |
| **Velar** (back of tongue) | a **chevron** < | the back of the tongue meeting the soft palate | **k** |

The plain base shape is the **stop**. Palatal has no stop in Ringa, so the plain vee is never used on its own.

## 3. The consonant: four changes and a dot

Each manner of articulation changes the base shape in one way, the same way for every shape:

| Manner | Change | Why | Signs |
|---|---|---|---|
| **Fricative** | the shape is **broken open** by a gap | the air leaks through the gap | f (arch split at the top), s (tee with its stem lifted off), sh (vee split at the point), h (chevron split at the point) |
| **Nasal** | the shape is **closed** with a bar | the mouth is shut, the air goes out the nose | m (arch closed into a dome), n (tee closed at the foot: I), ny (vee closed into a triangle ▽) |
| **Approximant** | the shape ends in a **soft curl** | the tongue or lips barely touch | w (arch, right foot curls out), r (tee, stem curls left), y (vee, right arm curls out) |
| **Affricate** | the shape is **cut by a short slash** | a stop and its release in one | ts (tee + slash), ch (vee + slash) |
| **Voiced** | **one dot** at the top right | voicing is added to the voiceless sign | b d g v z j dz |

**Every voiced sound is its voiceless sign plus the dot**, with no exceptions: p/b, t/d, k/g, f/v, s/z, sh/j, ts/dz. This is the one idea kept from the old Japanese *dakuten*, made universal.

So the whole consonant row of the chart reads like this:

| | Labial ∩ | Alveolar ⊤ | Palatal ∨ | Velar < |
|---|---|---|---|---|
| stop | p · b | t · d | | k · g |
| fricative (broken) | f · v | s · z | sh · j | h |
| nasal (closed) | m | n | ny | |
| approximant (curl) | w | r | y | |
| affricate (slash) | | ts · dz | ch | |

## 4. The vowel: five marks below

The vowel mark sits under the consonant, centred.

| Vowel | Mark | Mnemonic |
|---|---|---|
| **a** | a flat bar — | the open mouth, the ground |
| **e** | a small peak ∧ | halfway between flat *a* and pointed *i* |
| **i** | a dot • | the smallest, tightest vowel |
| **o** | a ring ○ | lips rounded into an O |
| **u** | a cup ◡ | lips pushed forward and rounded, a smaller round |

## 5. Bare vowels, bare consonants, final -n

- **Bare vowel** (a, e, i, o, u with no consonant): the vowel mark under a small open **diamond** ◇, the "empty mouth". So *a* = ◇ over a bar.
- **Bare consonant** (a consonant mora with no vowel, 01-phonology.md §4a): the consonant sign **alone and small**, standing on the baseline. *tak* = *ta* + small chevron; gemination writes itself: *takki* = *ta* + small chevron + *ki*.
- **Final -n**: its own **hook** sign, a short stroke hanging below the line and turning right. It always follows the syllable it closes: *pan* = *pa* + hook. (A bare *n* written with the small I-sign is the same sound; the hook is the everyday spelling because final *-n* is so common.)

## 6. Punctuation

| Mark | Shape | Use |
|---|---|---|
| full stop | a small ring on the baseline | `.` |
| comma | a short slanted stroke | `,` |
| question | the ring with a rising tail (the voice goes up) | `?` |
| exclamation | a single upright stroke | `!` |
| word space | **optional** — particles already mark the words, so spaces are a style choice | |

## 7. Writing direction

- **Everyday:** left to right, lines top to bottom.
- **Vertical:** top to bottom, columns right to left, for signs and poetry. The signs are not rotated.

## 8. Shibo in Unicode

Shibo has a block in the Unicode **Private Use Area**, the range Unicode leaves for scripts it does not encode itself (Klingon and Tengwar live there too). The block is **U+EE00–U+EEFF**. The ConScript registries (CSUR and UCSUR), which coordinate invented scripts, use U+E000–U+EDFF and a few ranges near U+F8FF, so U+EE00 does not collide with any registered script.

The layout is arithmetic, like Hangul: **row = consonant, column = vowel**.

```
code point = U+EE00 + 8 × row + column

column  0  1  2  3  4  5          6–7
        a  e  i  o  u  bare mora  reserved

row  0 Ø (bare vowels)   8 v    16 ny
     1 p                 9 s    17 w
     2 b                10 z    18 r
     3 t                11 sh   19 y
     4 d                12 j    20 ts
     5 k                13 h    21 dz
     6 g                14 m    22 ch
     7 f                15 n    23 signs
```

Row 23 holds the signs: **U+EEB8** final-*n* hook, **U+EEB9** full stop, **U+EEBA** comma, **U+EEBB** question mark, **U+EEBC** exclamation mark.

Examples: *pa* = EE00 + 8×1 + 0 = **U+EE08**. *chu* = EE00 + 8×22 + 4 = **U+EEB4**. Bare *k* = EE00 + 8×5 + 5 = **U+EE2D**.

142 code points are used (115 syllables, 22 bare consonants, the hook and 4 punctuation marks). The rest of the block is free for later additions, such as numerals.

Word spaces, line breaks and digits stay ordinary Unicode characters.

## 9. The font and the tools

| File | What it does |
|---|---|
| `font/Shibo-Regular.ttf` | The Shibo font. Install it like any font, then type or paste Shibo text. |
| `font/Shibo-Regular.woff2` | The same font for web pages (`@font-face`). |
| `font/specimen.html` | Open in a browser: the chart, and a live box that turns romanized Ringa into Shibo as you type. |
| `tools/shibo.py` | The single source of truth: the drawing of every sign, the code point table and the spelling rules. |
| `tools/build_shibo_font.py` | Rebuilds the font from `shibo.py` (`pip install fonttools shapely brotli`). |
| `tools/generate_shibo.py` | Redraws `shibo-chart.svg` / `.png`. |
| `tools/render_shibo_text.py` | Converts text: `"Pan obu nino su eda!"` → Shibo text, `--codes` for code points, `--back` to romanize Shibo text, or give an output `.png` to draw it. |

The converter enforces the phonology: a word with an *l* or a consonant cluster is refused, not guessed at. Romanization rules it follows (01-phonology.md §4a and §9): geminates are spelled Hepburn-style (*takki*, *issha*, *mattsu*), and a syllable-final *n* before a vowel or *y* is written *n'* (*kan'ya*).

## 10. A sample, sign by sign

![Pan obu nino su eda!](shibo-sample.png)

**Pan obu nino su eda!** — "The child eats bread!"

| Sound | Sign | Built from |
|---|---|---|
| pa | U+EE08 | arch (labial stop) + bar (a) |
| -n | U+EEB8 | the hook |
| o | U+EE03 | diamond (no consonant) + ring (o) |
| bu | U+EE14 | arch + voicing dot + cup (u) |
| ni | U+EE7A | closed tee I (alveolar nasal) + dot (i) |
| no | U+EE7B | closed tee + ring |
| su | U+EE4C | tee with lifted stem (alveolar fricative) + cup |
| e | U+EE01 | diamond + peak (e) |
| da | U+EE20 | tee + voicing dot + bar |
| ! | U+EEBC | exclamation stroke |

## 11. Learning load

| System | What to memorize |
|---|---|
| Japanese kana (with dakuten) | ~100 signs, irregular voicing, historical spellings |
| Hangul | ~24 letters + block-building rules |
| **Shibo** | **4 base shapes + 4 changes + 1 dot + 5 vowel marks + diamond + hook + 4 punctuation = 20 items**; every other sign is built from them |
