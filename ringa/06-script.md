# 06 — Shibo: the Ringa Script

> **Shibo** (from *skribo* → **shibo**, Ringa's own word for "write") is Ringa's native writing system: a **featural syllabary**. Every glyph is *constructed*, not memorized — learn 22 consonant frames and 5 vowel marks, and you can write (and read) all 115 syllables, all 22 bare consonant morae, plus every possible word of the language. The design logic is Hangul-inspired (shapes encode articulation); the aesthetic target is kana (calm, brushy, syllabic rhythm).

---

## 1. Design principles

1. **One glyph = one syllable.** Shibo is a syllabary, like kana — but unlike kana it has *zero* irregular or exceptional glyphs. Every cell of the 115-syllable grid has a glyph, and every glyph is transparently built.
2. **Featural construction.** The frame of a glyph encodes the consonant's articulation; the mark inside encodes the vowel. Related sounds look related:
   - voiceless/voiced pairs (p/b, t/d, ...) share a frame — the voiced member adds one **voicing dot** (bottom-left)
   - all fricatives use open, curved strokes; all stops use closed, angular frames; all nasals use rounded humps; all affricates combine a stop frame with a friction notch
3. **No ligatures, no context forms.** A glyph looks the same everywhere, in every word. Handwriting and print differ only in weight.
4. **The grid is the alphabet.** Writing a new word requires zero new symbols: if you can say it, you can write it, cell by cell.

## 2. The five vowel marks

Drawn inside/above the consonant frame. Mnemonic: **a is the ground stroke, o is a mouth-circle, u stands up, e leans left, i leans right.**

A **bare consonant** (the consonant alone as a mora — see 01-phonology.md §4a) is written as the **plain frame with no vowel mark**, drawn at reduced size. The frame *is* the consonant; the vowel mark is the modifier. This is where the featural design pays off twice over: no new shapes to learn, the bare consonant just *is* its frame.

| Vowel | Mark | Shape | Mnemonic |
|---|---|---|---|
| **a** | horizontal stroke inside the frame | `—` | the ground: default, flat |
| **e** | dot at the frame's **left** | `•` (left side) | e leans left (in the a-e-i row, e is the left neighbor) |
| **i** | dot at the frame's **right** | `•` (right side) | i leans right |
| **o** | small circle low in the frame | `○` | a mouth making a round O |
| **u** | short vertical stroke, low in the frame | `│` | u stands upright |

Where a vowel mark touches a frame stroke, the stroke is broken by a thin white gap around the mark, so the mark always reads as separate (e.g. the i-dot of *ri* on the r-frame's tail).

For **bare vowels** (a e i o u with no consonant), the vowel mark sits on a tiny cradle frame — a shallow underline `⌣` — the "empty consonant" frame.

## 3. The consonant frames

| Class | Consonant | Frame | ASCII sketch |
|---|---|---|---|
| **Stops (closed, angular)** | p | open-bottom box | `┌─┐` then sides down |
| | b | = p + voicing dot | |
| | t | tent (inverted V with legs) | `/\`-frame |
| | d | = t + voicing dot | |
| | k | chevron pointing left | `<`-frame |
| | g | = k + voicing dot | |
| **Fricatives (open, curved)** | f | single left bow | `(` |
| | v | = f + voicing dot | |
| | s | zigzag stroke | `∫`-like single notch |
| | z | = s + voicing dot | |
| | sh | triple short diagonal (brushy) | `彡`-like |
| | j | = sh + voicing dot | |
| | h | bridge arch | `∩` |
| **Nasals (rounded humps)** | m | double hump | `ᔐ`-like |
| | n | single hump | `ᘉ`-like |
| | ny | single hump + curl mark above | |
| **Glides & liquid (line-based)** | w | double stacked wave | `≈`-like |
| | r | single wave with tail | `〜`-like |
| | y | forked vertical | `Y`-like skeleton |
| **Affricates (stop + friction notch)** | ts | t-frame + notch on its leg | |
| | dz | ts + voicing dot | |
| | ch | t-frame + hump on top (t + arch) | |

**Why voicing dots?** Japanese kana historically handled voicing exactly this way (dakuten ゛) — but inconsistently and only for some kana. Shibo makes it a universal rule: **every voiced obstruent = voiceless frame + one dot**, no exceptions. That's the Japanese-inspired idea, systematized.

## 4. Codas: the syllable-final morae

Final **-n** is by far the most common coda, so it keeps the traditional single **hook** glyph, placed after (never fused with) the preceding syllable glyph, slightly below the baseline ≈ `⋌`. It does not combine, it attaches.

- *pan* = `pa`-glyph + hook
- *padon* = `pa` + `do` + hook on `do`

Every other bare consonant (§ 4a of the phonology) is written as its **own plain frame at reduced size**, attached after the syllable glyph the same way — an unreleased [k̚] in *tak* is just a small k-frame. Gemination writes itself: a small frame followed by the full syllable with the same frame, e.g. *takki* = `ta` + small-k + `ki`.

## 5. Punctuation

| Mark | Shape | Use |
|---|---|---|
| full stop | small filled square | `.`
| question | small square + right-side hook (echoes the *kue* question particle... and looks like its own question) | `?` |
| exclamation | tall stroke above a small square | `!` |
| comma | small open bow | `,` |
| word separator | **none** — particles do the work; spacing is stylistic only | |

## 6. Writing direction

- **Everyday:** horizontal, left to right, top to bottom. Glyphs sit on a baseline like kana on genkō paper.
- **Calligraphic/traditional:** vertical columns, top to bottom, columns ordered right to left — used for poetry, signs, and ceremonial writing. The shapes are direction-neutral: rotate the layout, not the glyphs.

## 7. The full glyph chart

The complete, canonical chart — every glyph of the language, generated from the construction rules above — is rendered by `tools/generate_shibo.py` into **`shibo-chart.svg`** and **`shibo-chart.png`**. The chart contains:

- 23 rows (22 consonant frames + the bare-vowel cradle) × 5 vowels = **115 syllable glyphs** (every cell of the phonology §3 grid)
- a **bare-consonant row**: all 22 frames drawn bare and small — the moraic consonants
- the `-n` coda hook
- the four punctuation marks

Total: **137 syllabic glyphs** (115 syllables + 22 bare morae), plus the hook and the four punctuation marks: every sign the language can ever need.

Because the glyphs are parametric, the chart is *provably complete*: the script renders every legal syllable of Ringa and can never be missing an entry. (A property the gojūon table never had — see 01-phonology.md §2.2.) The chart was checked by script: no two of the 115 syllable glyphs are pixel-identical, and every glyph fits its cell. The only similar-looking row pairs are the intended voicing-dot pairs (p/b, t/d, k/g, f/v, s/z, sh/j, ts/dz).

There is also a text renderer: **`tools/render_shibo_text.py` "<any Ringa sentence>" out.png** syllabifies romanized Ringa and draws it in Shibo, coda hooks and punctuation included. It refuses words that break the phonology (an *l*, a cluster) instead of guessing, and `tools/check_ringa.py` checks the whole dictionary and every example sentence. The rendered sample `shibo-sample.png` ("Pan obu nino su eda!") is the reference handwriting model.

## 8. A sample, fully written out

Sentence: **Apo obu mi su eda.** — "I eat an apple."

Syllable by syllable, glyph by glyph:

| Syllable | Construction |
|---|---|
| a | cradle + ground stroke (bare vowel a) |
| po | open-box frame + mouth-circle |
| o | cradle + mouth-circle (bare vowel o) |
| bu | open-box frame + voicing dot + upright stroke |
| mi | double-hump frame + right dot |
| su | zigzag frame + upright stroke |
| e | cradle + left dot (bare vowel e) |
| da | tent frame + voicing dot + ground stroke |

Eight syllables, eight glyphs, zero exceptions. Write the punctuation square at the end and you're done.

### Longer sample (with coda and punctuation)

**Pan obu nino su eda!** — "The child eats bread!"

`pa`+hook-n · `o` · `bu` · `ni` · `no` · `su` · `e` · `da` · exclamation-mark.

## 9. Learning load

| System | Symbols to memorize |
|---|---|
| Japanese kana (with dakuten) | ~100+ glyphs, irregular voicing, historical spellings |
| Hangul | ~24 letters + block-combination rules |
| **Shibo** | **22 frames + 5 marks + 1 hook + 4 punctuation = 32 items**, everything else is construction |

A learner who has finished Lesson 1 of the course (the grid) can write the entire language the same afternoon.
