# Ringa — a language that sounds Japanese, works like a toy, and is documented like a lab

**Ringa** (from *lingua* → *ringa* — the l→r loan filter in action) is a constructed language that is **Japanese-inspired, not Japanese-borrowed**:

- **The machine is Japanese:** mora timing, a complete filled kana-style syllable grid, CV word shapes ending in vowels or -n, no /l/, clusters shattered with vowel inserts, 1–4 mora words. It *sounds* like Japanese.
- **The fuel is not:** the grammar words are coined from international material (*su* subject, *obu* object, *pa-* past, *fu-* future, *ne-* not, *mu-* plural), and the vocabulary is international roots pushed through the Japanese-style filter — *aqua → awa*, *luna → runa*, *libro → ribo*, *música → muzika*, *gracias → gurashi*, *edibile → eda*, *petite → piti*. No word is taken from Japanese. A few international words also exist in Japanese because Japanese borrowed them too (*pan* "bread", *takusi* "taxi", *kamera* "camera"), and some words sound like an unrelated Japanese word by chance (*kasa* "house").
- **Far simpler than Japanese:** no conjugation, no politeness registers, no pitch accent, no keigo — about 30 grammar items total.
- **Borrows from the world:** nursery universals (*mama, papa, tata, baba*), travel words (*takusi, kafe, choko, piza, banana, wifi*), Romance numerals (*un du tiri kua kin se sete oto nove deka*).
- **Gender-neutral by default:** one word for partner, neutral job titles, and a neutral form for every gendered family word and pronoun (*onu* they, *paren* parent, *emanu* sibling).
- **The world's rarest word order** — **O-S-V** — made robust by the particle system.
- **A complete alphabet with zero gaps:** every consonant × every vowel, filled row to column, **plus a bare moraic form of every consonant** (Japanese's ん/っ, generalized to all 22). Where Japanese lost *si, ti, tu, zi, di, hu, wi, we*, Ringa has every single cell — and every coda.

## File map

| File | Contents |
|---|---|
| [PLAN.md](PLAN.md) | Design brief, the v2 rework rationale, research log, decisions, milestones |
| [01-phonology.md](01-phonology.md) | Vowels, consonants, the complete 115-syllable grid, phonotactics, the l→r loan lens, orthography |
| [02-grammar.md](02-grammar.md) | OSV order, 10 coined particles, tense/negation/plural prefixes, adjectives, prepositions, clauses |
| [03-lexicon.md](03-lexicon.md) | 356-word core dictionary with etymologies, by semantic field |
| [04-lessons.md](04-lessons.md) | 10-lesson course with exercises + answer key + graduation text |
| [05-reference.md](05-reference.md) | One-page cheat sheet: grid, particles, prefixes, 40 power words, courtesy phrases |
| [06-script.md](06-script.md) | Shibo: the native featural syllabary — 22 frames + 5 vowel marks + 1 coda hook |
| `tools/generate_shibo.py` | Renders the complete 137-glyph chart (115 syllables + 22 bare morae) (`shibo-chart.svg` / `.png`) |
| `tools/render_shibo_text.py` | Renders any romanized Ringa sentence in Shibo |

## The script

Ringa is written in **Shibo** — a featural syllabary where a consonant's frame encodes its articulation (stops are angular, fricatives curved, nasals humped) and a vowel mark sits inside. Voiced obstruents are voiceless frames plus one dot (dakuten, made universal). 22 frames + 5 marks + 1 coda hook = the entire writing system, and the parametric generator renders all 137 glyphs — the chart can't have a missing entry, ever.

## The language in five lines

1. **Grid:** every consonant (p b t d k g f v s z sh j h m n ny w r y ts dz ch) × every vowel (a e i o u) — 110 syllables + 5 bare vowels, no gaps, no allophony, no /l/.
2. **Order:** Object–Subject–Verb. *Apo obu mi su eda.* — "I eat an apple."
3. **Particles:** su (subj), obu (obj), tema (topic), de (of), go (to), bi (at/with), kue (?), anka (also), e (and), vero (right?).
4. **Prefixes:** pa- past, fu- future, ne- not, mu- plural. Verbs never conjugate; nouns never decline.
5. **Adjuncts:** adjectives *after* nouns (*kato negu* — black cat), prepositions *before* nouns (*in-kasa* — at home), numbers *before* nouns (*tiri kato* — three cats).

## What it takes to learn it

- Grammar: ~30 items (see 02-grammar.md §15).
- Sounds: 22 consonants + 5 vowels, one reading rule each, plus the loan filter (l→r).
- Core conversation: the top ~120 words.
- A motivated learner can hold simple conversations after a weekend; the full 356-word core is a week of casual study.
