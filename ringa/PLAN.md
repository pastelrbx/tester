# PLAN.md — Building the Conlang "Ringa" (v2)

This is the working plan for constructing a fully documented constructed language.
The plan is the spec; the other files are the product.

## 0. v2 RETWORK — "Japanese-inspired, not Japanese with inspiration"

The v1 build ("Kotama") failed a core design test: its vocabulary was
relexified Japanese (*taberu, nomu, neko, sensei, genki, aru, ichi-ni-san*)
and its particles were Japanese's own (*ga, o, wa, no, ni, ne, desu*).
It read as "Japanese with a coat of paint."

**The v2 principle:** Japanese is the *phonological and architectural*
inspiration only. What we borrow from Japanese is the machine — the
mora grid, CV rhythm, the loanword adaptation filters (no /l/, clusters
broken up, words truncated to a few morae). What we do NOT borrow is
Japanese words.

| Layer | v1 (wrong) | v2 (right) |
|---|---|---|
| Vocabulary | Japanese roots + a few loans | International roots (aqua, lingua, cane, edibile, petite, sol, luna...) pushed through a Japanese-style adaptation machine |
| Particles | ga o wa no ni ka mo to ne | su obu to de go bi ka anka e na (coined, internationally mnemonizable) |
| Tense prefixes | ta- (Japanese past -ta!) | pa- (past), fu- (future), ne- (neg-), mu- (multi-) |
| Numerals | ichi ni san... | un du tri kua kin se sete oto nove deka (Latin/Romance) |
| Copula/existential | aru/iru/desu (Japanese) | esta (one verb — simpler than Japanese!) |
| Name | Kotama (koto+tama, Japanese) | Ringa (lingua → ringa) |
| Kept | nursery universals (mama papa tata baba nana — universal, not specifically Japanese), international travel words (takusi kafe choko piza banana wifi), the no-gaps grid, OSV, prefix grammar |

The Japanese ear-feel survives everywhere: every v2 word still ends in a
vowel or -n, has 1–4 morae, uses the same familiar syllable shapes
(ka-ze? no — kato, riva, runa, manya, gurashi, mushika). It *sounds* like
Japanese. It just isn't.

---

---

## 1. Design Brief (from the request)

| Requirement | Decision |
|---|---|
| Sound system based on Japanese | Japanese-style 5-vowel system, mora-timed rhythm, syllabary logic, romaji-like orthography |
| Simpler grammar than Japanese | No conjugation classes, no verb inflection for person/agreement, no keigo (politeness registers), no clause-final particle stacking rules beyond a fixed small set |
| Vocabulary from internationally understood words | Nursery words (mama/papa), widespread travel words (takushi/taxi, hoteru/hotel, kafe/coffee), animal names chosen for maximum cross-language overlap (kato ← cat/gato/katze/kato [Finnish]), numerals from a widely-spread set |
| "Stupidly simple to learn, stupidly detailed" | Tiny closed grammar (~10 particles, 3 tense prefixes, 1 plural prefix), but exhaustively documented: full phoneme table with zero gaps, complete allophony rules, full orthography, ~350+ word lexicon, idiom and syntax chapters |
| Word order: OSV | Object–Subject–Verb as the basic order |
| Preposed adpositions | All adpositions are prepositions, none postpositions |
| Prefix tense | Verbs take tense prefixes, never suffixes |
| Prefix plurality | Nouns take a plural prefix, never suffixes |
| Adjectives after nouns | Head-initial NP: NOUN + ADJ |
| Particles | Grammatical particles carry case/topic/coordination, Japanese-style but fewer and fully regular |
| Full alphabet, no missing entries | The syllable table is completely filled: every consonant combines with every vowel; no Japanese-style holes (\*ti, \*tu, \*si, \*di, \*du, \*hu, \*wi, \*we, etc.) |

## 2. Language Identity

- **Name:** Kotama (koto "word/speech" + tama "spirit/jewel" — "the jewel of words")
- **Aesthetic target:** a language that *sounds* like Japanese to an untrained ear but is analytically closer to a creole or an IAL (international auxiliary language).
- **Self-description:** *Kotama wa kotoba no tama desu.* → In Kotama: **Kotama — kotoba no tama.**

## 3. Deliverables (file map)

1. **PLAN.md** (this file) — spec, milestones, research log.
2. **01-phonology.md** — full consonant/vowel inventory, the complete no-gaps syllabary (the "filled grid"), allophony, prosody, romanization rules, forbidden sequences, phonotactics.
3. **02-grammar.md** — word order, particles (full table), tense prefixes, plural prefix, noun phrases, adjective system, pronouns, questions, negation, numbers, comparison, clause combining.
4. **03-lexicon.md** — ~350+ entry core dictionary, organized by semantic domain, each entry with pronunciation, part of speech, and etymology (which international word it descends from).
5. **04-lessons.md** — a 10-lesson graded course with exercises (and answer key), so "stupidly simple to learn" is demonstrably true.
6. **05-reference.md** — quick-reference cheat sheet: one-page grammar card, the full syllable grid, the 40 "power words" that cover most conversation.

## 4. Research Phase

Before writing 01–05, research and confirm:

- [ ] Japanese phonology: exact inventory, the gaps in the gojūon table, allophony (devoicing of i/u, g → ŋ, etc.) so we can *consciously* not reproduce the gaps while keeping the sound feel.
- [ ] OSV word order: attested natural languages (Hixkaryana, Warao, Urarina), particle behavior in them, to keep OSV natural rather than arbitrary.
- [ ] Nursery universals: "mama/papa" hypothesis (Jakobson), cross-language baby words.
- [ ] International vocabulary sources: the most widely recognizable word shapes (taxi, hotel, coffee, chocolate, banana, bus, sofa, doctor...), plus what Japanese itself already borrowed (kissaten → cafe, tookyuu...).
- [ ] Preposed vs postposed adpositions cross-linguistically (Greenberg correlations) — we break correlations deliberately (OSV with prepositions is rare; document the choice).
- [ ] Minimal-core-vocabulary priors: Swadesh list, Toki Pona's 120–137 words, Basic English 850, to design the "stupidly simple" closed core.

## 5. Design Locks (non-negotiable decisions)

- **Phonemes:** 5 vowels /a e i o u/; consonants chosen so every consonant × vowel cell is pronounceable and distinct.
- **Syllabary completeness:** if a consonant can't fill a full row (like Japanese ふ/fu or つ/tsu), it does not enter the language at all.
- **Tense prefixes:** 3 (past, present/habitual = bare, future). No aspect conjugation paradigms.
- **Plural prefix:** exactly one (mu-). No case prefixes/suffixes; case is 100% particles.
- **Particles:** closed set of ~10, each with exactly one function. None are omissible in writing; omission only allowed in casual speech where context is unambiguous.
- **Adjectives:** a closed class of ~60 roots; all other "adjectives" are verbs ("be-red") or genitive nouns, exactly like Japanese i-adjective/na-adjective logic but simpler.
- **No politeness registers.** One speech level. Respect is expressed lexically, not grammatically.
- **Every word is ≤ 4 morae.** Ideal word: 2 morae.

## 6. Milestones

**v2 (current):**

9. ✅ v2 rework: all Japanese roots, particles, prefixes, numerals replaced with coined/international forms; language renamed Ringa.
10. ✅ Shibo script: 06-script.md (featural syllabary), tools/generate_shibo.py (115-glyph chart, PNG+SVG, visually verified), tools/render_shibo_text.py (renders arbitrary sentences).
11. ✅ Bare consonant morae (01-phonology §4a): all 22 consonants get a bare mora — final codas (unreleased) + geminates (bare mora + homorganic syllable, Hepburn romanization). Shibo writes them as small plain frames; chart extended to 137 glyphs.
12. ✅ Pronoun fix (found by the script renderer crashing on the letter l): elo/ela/elu violated the no-/l/ filter — recast as ero/era/eru (muero/muera/mueru). Singular-they is now **eru**.
13. ✅ Consistency pass: every example in every file uses v2 vocabulary; welded prefix forms mechanically verified (paeda, paveda, nedoma, needa, nepabiba, nefuvena); no draft artifacts remain.

**v1 (superseded):**

1. ✅ PLAN.md written.
2. ✅ Research log filled in (section 7; all section 4 topics covered).
3. ✅ 01-phonology.md: inventory + complete 80-syllable grid + orthography.
4. ✅ 02-grammar.md: particles + prefixes + syntax.
5. ✅ 03-lexicon.md: core vocabulary with etymologies.
6. ✅ 04-lessons.md: course with exercises + key + graduation text.
7. ✅ 05-reference.md: cheat sheet.
8. ✅ Consistency pass: draft artifacts removed; all example sentences use attested lexicon words and grid-legal forms.

## 7. Research Log

### 7.1 Japanese phonology (Wikipedia: Japanese phonology)

Key findings that shape our design:

- 5 vowels /a e i o u/; mora timing; length is contrastive for both vowels and consonants.
- The **gaps in the gojūon table** are the thing we must NOT reproduce. Historically: /si/ → [ɕi] (shi), /ti/ → [tɕi] (chi), /tu/ → [tsu], /di/ /zi/ merged, /hu/ → [ɸu], and modern /wi/ /we/ are dead in native vocab. We resolve this by **making plain /s t d z h w rows complete**: si, ti, tu, di, zi, hu, wi, we all exist as distinct, stable syllables in Kotama. No palatalized conditioned allophony that "steals" a cell.
- The moraic nasal /N/ and geminate /Q/ are useful rhythm devices; we adopt a **syllable-final n** (simple, placeless but written always as ⟨n⟩) and **forbid geminates** in core words (complexity cut).
- Japanese /h/ is [ç] before i and [ɸ] before u — the exact kind of allophonic chaos we will avoid: **one consonant = one pronunciation across all vowels.**
- Pitch accent exists but we drop it: Kotama has **no phonemic tone or pitch accent** (major simplification).

### 7.2 OSV word order (Wikipedia: OSV word order; Tomlin 1986)

- OSV is the rarest basic order: ~0% of a 1980s sample of ~1,000 languages; attested unmarked-OSV languages are mostly Amazonian (Xavante, Apurinã, Warao, Jamamadi, Nadëb) plus Mizo.
- Japanese/Korean produce OSV surface strings via **topic-fronting of the object** — this is the naturalness trick we will use: Kotama's OSV is stable precisely because every noun phrase is case-marked by a particle, so order is free for emphasis but the default template is O‑S‑V. Particles make a rare order robust.
- Decision confirmed: OSV default, with topic fronting (TO-S-V → effectively O before S) as the pragmatic engine.

### 7.3 Mama/papa nursery universals (Wikipedia: Mama and papa; Jakobson)

- /m/ + /a/ ≈ "mother" is near-universal (nasal murmur while nursing — Jakobson); /p b/ + /a/ ≈ "father". Attested: mama/papa/baba/abba/amma/appa/ana/ata/tata.
- Japanese itself: formal haha "mother" (< ​*papa), chichi "father" (< *titi); colloquial mama/papa borrowed post-WWII.
- Decision: **mama** "mother", **papa** "father", **tata** "father's father / old man" (Slavic/Turkic tata), **baba** "grandmother/old woman" (Slavic/Chinese baba​), **nana** "maternal grandmother" (Greek/Turkish), **anna** "older sister woman-elder" pattern available.

### 7.4 Greenberg correlations & prepositions (Dryer, "The Greenbergian Word Order Correlations")

- OV languages strongly tend to be **postpositional**; prepositional-OV is a rare (but attested) mixed type. The user demands OSV + prepositions: a typologically *marked* combination, found in only ~11 genera in Dryer's sample. We keep it deliberately and document the markedness (that's part of the conlang's character: like Japanese, it sounds familiar but is structurally unusual).
- Greenberg U2: preposition languages almost always have **Genitive after the noun** ("N of X"). We follow it: possession is expressed as `possessed no possessor`, which conveniently also gives us a Japanese-sounding `no` particle.

### 7.5 International vocabulary (Duolingo blog, The Language Nerds, multiple)

Near-universal words confirmed across 20+ languages: **taxi** (takushi/taksi/taxí), **hotel**, **coffee** (kafe/kahve/kopi), **tea** (cha/chai/te — the famous cha/te split; we take **cha** since Japanese already says cha), **banana**, **ananas** (pineapple — everywhere except English!), **pizza**, **chocolate**, **bar**, **metro**, **telefon**, **metro**, **OK**, **bye**, **mama/papa**, **kangaroo**, **kiwi**, **hippopotamus**, **dinosaur**, **balloon**, **university**.
- Animal names with wide overlap: **kato** (cat: English cat, Spanish gato, Finnish kato​... plus Japanese katto for "cut"; we pick kato), **inu** (dog — native Japanese, and unmistakably Japanese-sounding), **neko** vs kato — decision: **kato** for the international resonance, keep **inu** for Japanese flavor, **panda**, **kirin** (giraffe via Japanese/Dutch), **zeta**?
- Numerals: adopt Japanese **ichi ni san shi/yon go roku nana hachi kyu ju** wholesale — they are already globally iconic (dice gaming, martial arts) and satisfy "internationally understood" in the pop-culture sense.

### 7.6 Minimal-core priors

- Toki Pona (~120–137 words) proves a full conversational language can run on a tiny closed lexicon where each word covers a semantic span.
- Basic English (850 words) sets the "fully functional daily life" ceiling; Swadesh 100/207 sets the floor for core entries.
- Target: **~360 words**, i.e. ~3× Toki Pona — enough for genuine detail (terms for weather, emotions, technology, food) while still learnable in a weekend.
