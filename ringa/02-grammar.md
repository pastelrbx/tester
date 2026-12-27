# 02 — Ringa Grammar (v2)

> Everything is a particle, a prefix or a plain ending. Nothing conjugates. Nothing declines. One speech level. {{count:particles}} particles, {{count:prefixes}} prefixes, 1 adjective ending, 1 default word order. Grammar words come from widely known international words; the four prefixes are invented on purpose so they lean on no language at all. None is Japanese.

---

## 0. The whole grammar on one line

> **[time, place] OBJECT obu SUBJECT su [how] (nyu-)(zo-/zi-)VERB (po) (kue).**
> Plural prefix on nouns; Object first, Subject second, Verb last by default (any order works while the particles are there); particles `su` (subject), `obu` (object), `tema` (topic), `de` (of); tense and negation are verb prefixes; adjectives follow nouns; prepositions precede their noun; *how*-words precede the verb; a whole sentence becomes a noun with `dato` (§13.2).

---

## 1. Word order

### 1.1 The template

```
OBJECT – SUBJECT – VERB
```

The object comes **first**:

- **Apo obu mi su eda.**
  apple OBJ I SBJ eat
  "I eat an apple." (lit. *An apple, I eat.*)

- **Vata obu kato su dirinka.**
  water OBJ cat SBJ drink
  "The cat drinks water."

OSV is the rarest basic order in natural languages (~0% of Tomlin's 1980s sample; attested mainly in Amazonia: Apurinã, Warao, Xavante). Ringa makes it work the way topic-prominent languages do: **the doer and the thing done to are each tagged with a particle**, so a hearer never loses track of who does what.

### 1.2 Flexible order: the particles carry the roles

Because `obu`, `su`, `tema` label every noun, **the order of the marked nouns and the verb is free**. OSV is the neutral default, the order textbooks, the dictionary and the translator use. Every other order is just as grammatical; moving a phrase forward gives it a little weight, the way English can say *"This apple, I ate"*:

| Sentence | Order | Nuance |
|---|---|---|
| Apo obu mi su eda. | O-S-V | neutral default |
| Mi su apo obu eda. | S-O-V | just as normal; leans a little on *mi* ("me, I eat an apple") |
| Mi su eda apo obu. | S-V-O | fine; the object comes as an afterthought or for weight ("I eat… an apple") |
| Eda mi su apo obu. | V-S-O | storytelling, dramatic ("Eat, I did, the apple") |

How the hearer finds the verb: every noun phrase is closed by its particle or opened by its preposition, and **the verb is the word that has neither.** A verb used as a noun (§3.2) takes a particle or a preposition like any noun, so it can't be mistaken for the verb. Only the words that say *how* or *when* (§3.4) also stand bare, and they sit in front of the verb. No extra "verb marker" is needed.

Three limits keep the freedom safe:

- A noun phrase stays in one piece: the adjective, `de` phrase and particle travel with their noun (*kato suvato su*, never *kato su suvato*).
- A preposition stays right before its noun (*in-hausu*, §7), `na` and `bi` stay right after theirs (*foruka bi*), and question words sit where their answer would (§10).
- After a verb, `dato` always means the *that* of a clause (§13). To say "that apple", put it before the verb: *Dato apo obu mi su eda* "I eat that apple". *Mi su eda dato apo* is "the apple that I eat".

Rule of thumb for learners: **just say OSV and you can never be wrong.** In casual speech without particles (§1.5), order matters again, and OSV is the only order to use.

### 1.3 Intransitives

No object → the template shrinks to S-V:

- **Kato su doma.** — The cat sleeps.
- **Regen su fare.** — Rain falls (It's raining).

### 1.4 Existence and "to be": one verb, esuta

English *be* does three jobs. Ringa has a verb only for the first, *being somewhere*; the other two need no verb at all:

- **Esuta** = exists / is (located): **In-hausu, kato su esuta.** — In the house, there's a cat. The same verb says where a known thing is: **Kato su in-hausu esuta.** — The cat is in the house.
- **Identity by juxtaposition:** **Dito su kato.** — This is a cat.
- **Quality by adjective:** **Kato su guroto.** — The cat is big. (Negate or put it in the past with the verb prefixes on the adjective: *Kato su nyuguroto.* "The cat is not big." See §5.1.)

### 1.5 Casual speech: dropping su and obu

Among friends, speakers often leave out **`su` and `obu`**, the same way English drops words in *"Want coffee?"* or *"Saw him yesterday."* This is a **register**, not a politeness level: Ringa still has one speech level, no polite verb forms, and the same words for everyone. Casual Ringa is simply looser, like spoken English compared to written English. In writing, in anything formal, and whenever you're unsure, keep the particles.

| Full | Casual | Meaning |
|---|---|---|
| Apo obu mi su eda. | Apo mi eda. | I eat an apple. |
| Vata obu kato su dirinka. | Vata kato dirinka. | The cat drinks water. |
| Kato su doma. | Kato doma. | The cat sleeps. |
| Kafe obu tu su dirinka kue? | Kafe tu dirinka kue? | Do you drink coffee? |

**When dropping is safe.** Once the particles go, word order does their job, so:

1. **Use OSV and put the verb last.** Two bare nouns before the verb are always *object, then subject*: *Fisu kato zoeda* = "The cat ate the fish", never "The fish ate the cat". Never move a bare noun after the verb.
2. **Keep at least one particle when you change the order.** *Mi su apo eda* (one particle kept) is fine: *mi* is the subject, so the bare *apo* must be the object. *Mi apo eda* would mean "The apple eats me".
3. **One bare noun before the verb is the subject** (*Kato doma*). *Apo eda* would be "The apple eats", so a lone object keeps `obu`: *Apo obu eda* "Eat the apple". Next to a `tema` noun, a bare noun simply takes the other role: *Mi tema, kafe dirinka.* "Me, I drink coffee." *Apo tema, mi eda.* "That apple, I'll eat it."
4. **Keep `su` in descriptions.** *Kato su guroto* "The cat is big", but *kato guroto* is just "big cat".
5. **Keep a particle on a verb used as a noun** (*herupu obu*), so it isn't read as the verb.
6. **Only `su` and `obu` drop.** `tema`, `de`, `na`, `bi`, `kue`, `anka`, `e`, `ya` carry meaning that order can't recover, so they always stay. (In speech, a rising tone may stand in for `kue`; see 01 Phonology.)

If a bare sentence could be read two ways in context, put the particle back.

### 1.6 Where time and place go

Time and place phrases stand **at the start of the sentence** (the default) or **right before the verb**:

- **Imogen mi su zikomen.** / **Mi su imogen zikomen.** — I'll come tomorrow.
- **In-kafe, cha obu mi su dirinka.** — At the cafe, I drink tea.
- **Kato su subu tabu doma.** — The cat sleeps under the table.

With both, time comes first: **Gesuta, in-kafe, piza obu mi su zoeda.** "Yesterday, at the cafe, I ate pizza."

A phrase at the start may take **`tema`** when it sets the scene for what follows ("as for the evening..."): **Aben tema, fisu obu kato su eda.** "In the evening, the cat eats fish." This is a choice, not a rule: *In-kafe, ...* and *In-kafe tema, ...* are both right.

**Goals sit right before the verb or at the start**, with `na`: **Mi su hausu na va.** "I go home." With *give, say, show, send*, the receiver is the goal: **Buku obu mi su tu na gibu.** "I give you the book."

### 1.7 Leaving out what is obvious

A subject or object that everyone already knows may be left out: **Wen zikomen kue?** "When will (you) come?" A bare present verb with no subject is a command (§3.5), so keep the subject when you only mean "I do" or "they do".

---

## 2. Particles (the entire closed set)

{{count:particles}} particles. Each has exactly one job. Every one is mnemonizable from an international word — none is a Japanese particle.

{{table:particles}}

### 2.1 Particle position and stacking ban

- A particle comes **immediately after** its noun (after any adjective: §6).
- A noun phrase carries **at most one** particle. Never `tema su`, `obu tema`, `na bi`. In *kato de mi su* the `de` joins two nouns into one phrase, and `su` closes the whole phrase.
- `tema` and `anka` are strong enough to **take the place of** `su` or `obu` (§2.2, §2.3).
- The sentence-end words come in this order: `po`, then `kue` or `ya`.

### 2.2 tema vs su vs obu — the only subtle part, made simple

- `su` = grammatical subject. `obu` = grammatical object. Both are used in full sentences; casual speech may drop them under the rules of §1.5.
- `tema` = "as for...". It marks what the sentence is about, something already known, and **replaces** that noun's `su` or `obu`.

> **Rule: a `tema` noun takes whichever role is still free.** If the sentence has a subject with `su`, the topic is the object; if it has an object with `obu`, the topic is the subject. If both are filled, the topic is just the setting.

- *Apo obu mi su eda.* — I eat an apple. (new info)
- *Apo tema, mi su eda.* — As for that apple, I'll eat it. (*mi* is the subject, so the apple is the object)
- *Mi tema, kafe obu dirinka.* — As for me, I drink coffee. (*kafe* is the object, so *mi* is the subject)
- *Sutado tema, takusi su dure.* — As for the city, taxis are expensive. (the setting)

### 2.3 anka and aren: "also" and "only"

**`anka`** "also" follows the word it adds, and like `tema` it takes the place of `su` or `obu`:

- **Kafe obu mi anka dirinka.** — I drink coffee too (not just you).
- **Kafe anka mi su dirinka.** — I drink coffee too (not just tea).

**`aren`** "only" is an adverb, not a particle. It follows the word it limits, and the particle comes after it as usual:

- **Kafe obu mi aren su dirinka.** — Only I drink coffee.
- **Kafe aren obu mi su dirinka.** — I drink only coffee.

### 2.4 Which word for "at" and "with"

- **in-** is the everyday word for being in or at a place, and for the time something happens: *in-hausu* at home, *in-vinta* in winter.
- **bi** is "by": the tool or the company (*foruka bi* with a fork, *furen bi* with a friend), or a spot you are next to rather than in (*doa bi* at the door).
- **e** joins two equal nouns: *Mi e furen su va* "My friend and I go".
- **na** is the goal, "to": *hausu na va* go home.

---

## 3. Verbs — tense as prefixes

Verbs **never conjugate**. No person, no number, no politeness morphology, no aspect paradigms. Tense is a **prefix** on the bare verb (every Ringa verb ends in a vowel, so the prefix always meets a clean syllable boundary):

| Prefix | From | Meaning | Example |
|---|---|---|---|
| **zo-** | invented: back vowel *o* = behind | past | *zoveda* — saw |
| **(none)** | | present / habitual / near future | *veda* — see(s) |
| **zi-** | invented: front vowel *i* = ahead | future / intention | *ziveda* — will see |

- **Apo obu mi su zoeda.** — I ate an apple. (zo- + eda → zoeda; both vowels stay: *zo·eda* [zo.e.da])
- **Regen su zifare.** — It will rain.
- **Kafe obu tu su dirinka.** — You drink coffee.

Rules:

1. One tense per verb, chosen by meaning — no agreement with anything.
2. The negation prefix (§5) comes **before** the tense prefix, so prefix order is always **NEG-TENSE-VERB**: *nyu-zo-eda* → **nyuzoeda** "did not eat"; *nyu-zi-komen* → **nyuzikomen** "will not come". Prefixes are written joined and always segmentable because they are fixed short forms.
3. Commands use the bare verb: **Eda!** — Eat! (§3.5)
4. "To be X" needs no verb: **Kato su roto.** — The cat is red (§1.4). "Become" is the verb **verude** (from *werden/worden*), placed after the adjective: **Kato su guroto verude.** — The cat becomes big.

### 3.1 Verb chains and helper verbs

**One after the other: `e`.** Two verbs with the same subject are joined by `e`. The tense prefix on the first covers the rest; `nyu-` covers only its own verb:

- **Kafe obu mi su dirinka e va.** — I drink coffee and go.
- **Kafe obu mi su zodirinka e va.** — I drank coffee and went.

**Helper verbs** stand right before the main verb, both bare. The object belongs to the main verb and stays where it always is:

| Helper | Meaning | Example |
|---|---|---|
| *vori* | want to | **Mi su vori dirinka.** — I want to drink. |
| *kan* | can, be able to, may | **Mi su kan komen.** — I can come. |
| *muse* | must, have to, should | **Mi su muse komen.** — I must come. |
| *nodi* | need to | **Mi su nodi doma.** — I need to sleep. |
| *begin, sutopu, purobe, fageta* | begin to, stop, try to, forget to | **Ringa obu mi su begin kapi.** — I am beginning to understand Ringa. |

**Prefixes go on the helper**, because it is the first verb: **Mi su zokan komen.** "I could come (was able to)." **Mi su nyukan komen.** "I can't come." Put `nyu-` on the main verb instead and you negate only that verb. The difference matters with *muse*:

- **Tu su nyumuse komen.** — You don't have to come.
- **Tu su muse nyukomen.** — You must not come.

**Purpose** is a goal, so it takes `na`: bare verb + **na** + motion verb. **Kafe obu dirinka na va.** — Go to drink coffee. With any other verb use the preposition *poru* "for": **Poru eda, mi su roba.** — I work in order to eat. When the purpose is a whole sentence, see §13.3.

### 3.2 Verbs as nouns

Any verb can be used as a noun for its act or its result, with no change at all. It takes particles like any noun:

- **Herupu obu mi su furaga.** — I ask for help. (*herupu* "help" as a noun)
- **Ruhe obu mi su nodi.** — I need a rest.
- **Anto obu onu su zogibu.** — They gave an answer.
- **Singa obu mi su mage.** — I like singing.
- **Minu veda, onu su zova.** — They went without looking.

A verb-noun never takes *zo-* or *zi-*; those prefixes always mark a verb (or a description, §5.1). If the action has its own subject or object, turn the whole sentence into a noun instead (§13.2).

### 3.3 Finer shades of time

There are only three tenses. Everything English does with *have done*, *am doing* and *used to* is done with an ordinary time word before the verb:

| English | Ringa | Example |
|---|---|---|
| am doing (right now) | **nun** now | **Mi su nun eda.** — I'm eating. |
| have (already) done | **shon** already + zo- | **Mi su shon zoeda.** — I have already eaten. |
| haven't done yet | **noku** still, yet + nyuzo- | **Mi su noku nyuzoeda.** — I haven't eaten yet. |
| still do | **noku** | **Kato su noku doma.** — The cat is still asleep. |
| have just done | **gerade** just + zo- | **Onu su gerade zokomen.** — They have just come. |
| am about to do | **barudu** soon + zi- | **Regen su barudu zifare.** — It's about to rain. |
| used to do | **ofute** often, **ime** always + zo- | **Mi su ofute zosinga.** — I used to sing a lot. |

### 3.4 How: words before the verb

Words that say *how, how often* or *how much* stand **right before the verb** (before the helper, if there is one):

- **Kafe obu mi su ofute dirinka.** — I often drink coffee.
- **Tu obu mi su sere ribu.** — I love you very much.
- **Jumi su samen va.** — We go together.

**Any adjective can do this job**, with no ending: Ringa has no *-ly*. After a noun it describes the noun; right before the verb it describes the action:

- **Kato rapa su ran.** — The fast cat runs.
- **Kato su rapa ran.** — The cat runs fast.
- **Onu su foguji singa.** — They sing like a bird. (*foguji* "bird-ish", §6.2)

This is also how *guroto verude* "become big" works. In casual speech keep the `su` here, since it is what separates "fast cat" from "runs fast".

**Degree words** go right before the adjective or how-word they strengthen: *sere guroto* very big, *genu guroto* big enough, *fasuto foru* almost full, *sere rapa ran* run very fast. After a noun: *hausu sere guroto* a very big house.

### 3.5 Commands, requests and suggestions

| Kind | Pattern | Example |
|---|---|---|
| command | bare verb | **Eda!** — Eat! **Apo obu eda!** — Eat the apple! |
| request | + **po** | **Buku obu mi na gibu po.** — Please give me the book. |
| "don't" | **nyu-** | **Nyuran!** — Don't run! **Nyutima po.** — Please don't be scared. |
| "be..." | bare adjective | **Sira!** — Be quiet! |
| "let's" | **jumi su** + verb | **Jumi su va!** — Let's go! |
| "shall we?" | the same + **kue** | **Jumi su va kue?** — Shall we go? |
| "may I?" | **kan** + **kue** | **Mi su kan intora kue?** — May I come in? |
| "let me..." | **eraube** | **Mi su doma dato obu eraube po.** — Please let me sleep. (§13.2) |

### 3.6 No passive needed

English says *The fish was eaten by the cat* to put the fish first. In Ringa the object is already first, so there is nothing to change: **Fisu obu kato su zoeda.**

When you don't know or don't care who did it, the subject is **eman** "someone", or **peso** / **rudu** "people" for what everyone does:

- **Fisu obu eman su zoeda.** — The fish was eaten. (someone ate the fish)
- **Ringa obu peso su in-dito tara.** — Ringa is spoken here.

---

## 4. Nouns — plurality as a prefix

- Singular is unmarked: *kato* — cat / a cat / the cat.
- **Plural prefix `ju-`** (invented, like the other prefixes; *j* is the sound in *vision*): *jukato* — cats.
- Use `ju-` only when number matters. Vagueness is fine: *kato su esuta* = "there's a cat / there are cats".
- `ju-` never appears on names, mass nouns (*vata* water), or abstracts (*ribu* love).
- After a number or a quantity word, `ju-` is not needed: *tiri kato* three cats, *manige kato* many cats.
- `in-` goes outside it: *in-juhausu* in the houses.
- Pronouns pluralize the same way: *mi* → **jumi** (we), *eto* → **jueto** (they, of things and animals).

### 4.1 The noun phrase, in order

> **(this/that) – (number or quantity) – NOUN – (adjectives) – (de owner) – particle**

- *kato* · *dito kato* this cat · *tiri kato* three cats · *dito tiri kato suvato* these three black cats
- **Dito tiri kato suvato de mi su doma.** — These three black cats of mine are asleep.

What **points or counts** goes before the noun; what **describes** goes after it. A relative clause comes before everything (§13.4).

**Owners** follow with `de`, pronouns included: *kato de mi* my cat, *noma de kato de furen* the name of the friend's cat. "Mine, yours" is *dingu de mi*, "my thing": **Dito su dingu de mi.** — This is mine.

### 4.2 Saying a word twice

Doubling a whole word means "over and over" or "one after another": *nota* night → *notanota* night after night, *kusu* kiss → *kusukusu* kiss and kiss. It is an expressive extra; you never need it.

## 5. Negation

Prefix **nyu-** (invented) on the verb, before tense (§3):

- *veda* → **nyuveda** — not see
- *zoveda* → **nyuzoveda** — did not see
- *ziveda* → **nyuziveda** — will not see

No root begins with a syllable from the *z, j* or *ny* rows, so a prefix can never be mistaken for the start of a word: *nyunodi* is always *nyu-nodi* "not need".

**Why these prefixes?** The old set (*pa- fu- ne- mu-*) read as clipped English words (*past, future, no, multi*). The new set comes from no language. All four sit in the *z, j, ny* rows of the syllable grid, which no root uses, and the tense pair is sound-symbolic: back-vowel *zo-* points behind (past), front-vowel *zi-* points ahead (future).

**Rejecting a noun** ("not X but Y"): put **nyu-** on the rejected noun, then **aba** "but" and the right one. Only the right one takes the particle:

- **Nyukafe aba cha obu mi su dirinka.** — I drink not coffee but tea.

For "that's wrong / not so", use the verb **difera** (differ): **Dito su difera.** — "That's different / not so."

**One negative is enough.** *Nimere* never, *niman* nobody and *nihitsu* nothing already say "not", so the verb stays positive:

- **Kafe obu mi su nimere dirinka.** — I never drink coffee.
- **Niman su zokomen.** — Nobody came.
- **Nihitsu obu mi su zoveda.** — I saw nothing.

"No" with a noun is "there isn't": **Kafe su nyuesuta.** — There is no coffee.

### 5.1 Negating and tensing a description

A sentence with no verb ("X su Y") describes or identifies its subject: **Kato su guroto.** "The cat is big." **Dito su kato.** "This is a cat." Such a sentence takes the same prefixes as a verb, in the same order (NEG-TENSE), on the **first word of the description**:

| Ringa | Meaning |
|---|---|
| **Kato su nyuguroto.** | The cat is not big. |
| **Kato su zoguroto.** | The cat was big. |
| **Kato su ziguroto.** | The cat will be big. |
| **Kato su nyuzoguroto.** | The cat was not big. |
| **Dito su nyukato.** | This is not a cat. |
| **Dito su nyumera dure dan dato.** | This is not more expensive than that. |

"First word" means exactly that, so a degree word takes the prefix: **Kato su nyusere guroto.** "The cat is not very big."

The prefixes do this only in the description slot. Inside a noun phrase an adjective never takes one: *kato guroto* is always "big cat", and *kato nyuguroto* is not a phrase. To say "a cat that is not big", use a relative clause (§13.4): **nyuguroto dato kato**. The one other place `nyu-` meets a noun is "not X but Y", above.

*Verude* "become" still covers change: *guroto ziverude* "will become big" (a change), next to *ziguroto* "will be big" (a state).

## 6. Adjectives — after the noun

**NOUN + ADJ**, always.

- *kato suvato* — black cat (cat black)
- *hausu guroto* — a big house
- *vata heisu* — hot water

### 6.1 Rules

1. Adjectives never inflect: no plural, no agreement. The only thing that ever attaches to one is a verb prefix when it is the description of a sentence (§5.1).
2. Adjectives are an open class: they are listed under Qualities in the lexicon, and new ones can be added.
3. Multiple adjectives: opinion → size → color → material (mnemonic **OSSCM**): *kato sote suvato* — cute black cat.
4. Particles attach after the **last element of the NP**, i.e. after the adjective: **Fisu obu kato suvato su zoeda.** — The black cat ate the fish. (NP = *kato suvato*; the particle trails the adjective; the verb is *zo- + eda → zoeda*.)

### 6.2 Adjectives from nouns: -ji

Add **-ji** to any noun and it becomes an adjective meaning "to do with that noun": the job English does with *-al, -ic, -ish, -en* (anal, musical, childish, wooden).

{{table:suffixes}}

**-ji is only ever added.** The noun stays whole and nothing in it changes, and the ending is the same on every word. English bends *anus* into *anal* and *sun* into *solar*; Ringa just says *anuso-ji* "anus-ic" and *soru-ji* "sun-ic".

| Noun | + -ji | Example | Meaning |
|---|---|---|---|
| *anuso* anus | **anusoji** | *sekusu anusoji* | anal sex |
| *mun* mouth | **munji** | *sekusu munji* | oral sex |
| *muzika* music | **muzikaji** | *peso muzikaji* | a musical person |
| *soru* sun | **soruji** | *vindo soruji* | solar wind |
| *famiya* family | **famiyaji** | *fesuta famiyaji* | a family party |
| *houto* wood | **houtoji** | *tabu houtoji* | a wooden table |
| *kindu* child | **kinduji** | *sangu kinduji* | a children's song |
| *hisutori* history | **hisutoriji** | *buku hisutoriji* | a history book |

Rules:

1. **Whole word + ji**, always written joined: *mun* → *munji*, *natura* → *naturaji*. Never shorten the noun, never change a vowel. The 4-mora limit is for roots, not for built words, so *hisutoriji* is fine.
2. **A NOUN-ji word is an ordinary adjective.** It goes after the noun, never changes, and the particle comes after it: **Sekusu anusoji obu juonu su zomaka.** — They had anal sex. It can stand next to other adjectives (*tabu houtoji guroto* — a big wooden table).
3. **In a description it takes the verb prefixes** like any adjective (§5.1): **Dito su naturaji.** "This is natural." **Dito su nyunaturaji.** "This is not natural." The prefixes go in front of the whole word: *nyu-natura-ji*.
4. **Only nouns take -ji**, including verbs used as nouns (§3.2): *herupu* help → *herupuji* "to do with help". An adjective already describes, so it never takes -ji. The plural prefix *ju-* never goes inside it: *sangu kinduji* covers one child or many.
5. **The meaning is broad:** "of, about, made of, typical of". Context picks the reading, as with English *gold ring* or *family party*. If a -ji word settles into a special meaning of its own, it gets its own dictionary entry with *NOUN + -ji* as its etymology.
6. No root ends in *-ji* (the *j* row is kept for grammar), so a word ending in *-ji* always splits cleanly: *anusoji* can only be *anuso + ji*.

**-ji, de, or a bare noun?** All three are correct:

- **NOUN-ji** describes a kind: *noma katoji* — a cat name (the sort of name cats get).
- **de** points at one owner: *noma de kato* — the cat's name (this cat's).
- **A bare noun after a noun** still works as a loose compound: *sekusu anuso*. It is fine in full sentences, but in casual speech without particles (§1.5) two bare nouns before the verb read as *object, subject*, so *sekusu anuso zomaka* could mean "the anus had sex". *Sekusu anusoji* can never be read that way.

## 7. Prepositions (preposed adpositions)

Ringa has **prepositions**: they come *before* the noun phrase — a deliberate typological rebellion (OV languages are usually postpositional; we break the Greenberg correlation on purpose, per the design brief).

{{table:prepositions}}

{{count:prepositions}} internationally transparent prepositions, counting the locative *in-* (*fon* "from" was added on 2026-12-12), all **before** the noun, never after. (`na` and `bi` in §2 are particles and follow theirs.) A prepositional phrase takes no particle, unless `tema` marks it as the setting. By default it stands **before the object**, or right before the verb (§1.6):

```
[PP] – OBJECT – SUBJECT – VERB
```

- **In-kafe tema, cha obu mi su dirinka.** — At the cafe, I drink tea.
- **Posu nota, soru su radia.** — After the night, the sun shines.
- **Omu kato jumi su zotara.** — We talked about cats.

### 7.1 Place words as prepositions

The place adverbs *hinta* behind, *forune* in front, *nahe* near and *ausu* outside also work as prepositions. Alone they are adverbs; before a noun they are prepositions, exactly like English *inside* and *behind*:

- **Kato su hinta esuta.** — The cat is at the back.
- **Kato su hinta hausu esuta.** — The cat is behind the house.
- **Nahe riva, jumi su vone.** — We live near the river.

*Feren* "far" takes *fon* "from": *feren fon sutado* far from the city.

### 7.2 Here and there

**hira** "here" and **dara** "there" rhyme with **wara** "where" and stand where it stands, so the answer fits the question. For movement, use `na` and *fon*:

| | where | here | there |
|---|---|---|---|
| at | **wara** | **hira** | **dara** |
| to | **wara na** | **hira na** | **dara na** |
| from | **fon wara** | **fon hira** | **fon dara** |

- **Kato su hira esuta.** — The cat is here.
- **Hira na komen!** — Come here!
- **Mi su dara na nyukan va.** — I can't go there.

You can also point at the place itself, with "this" and "that": *in-dito* "in this", *in-dato* "in that". **Ringa obu peso su in-dito tara.** — Ringa is spoken here.

## 8. Pronouns

{{table:pronouns}}

### 8.1 The gender vowel system: o / a / u

Third-person pronouns and most family words with gendered forms share one stem and change only the last vowel. This is a habit, not a rule: *papa*, *opa*, *man*, *fura*, *yungen* and *meida* do not follow it, and new words need not.

- **u** = neutral: *onu*, pl. *juonu*; *paren* parent, *burudu* sibling, *kindu* child, *gurandu* grandparent
- **o** = male: *ono*, pl. *juono*; *burudo* brother, *kindo* son, *gurando* grandfather
- **a** = female: *ona*, pl. *juona*; *buruda* sister, *kinda* daughter, *guranda* grandmother

**The neutral form is the default.** Use **-o** or **-a** only when gender is the point. *Onu* is Ringa's singular "they": a person whose gender is unknown, irrelevant, or none of the speaker's business. It costs the grammar nothing, since verbs never conjugate for person or number. Unlike English "they", the number is clear: bare *onu* = one person, *juonu* = several.

- **Onu su veda.** — They (one person) see.
- **Juonu su veda.** — They (several people) see.
- **Mi obu onu su zoveda.** — They saw me. (object *mi* first, subject *onu* second, as always)

Words that are not about family have only one form and no gender: *patonu* (partner, spouse), *mesutoro* (teacher), *dokuta* (doctor), *furen* (friend). There is no female form of any job title.

The full gender policy, with every gender set and every deliberately neutral word, is in [07-gender.md](07-gender.md).

*Eto* (it) is for things and animals: **Hundo su fati. Eto su doma.** — The dog is tired. It is asleep. Never use it of a person: that is dehumanizing, as in English. A pet, or an animal that talks in a story, can be *onu*, *ono* or *ona*, just as English says *he* or *she* of a dog it knows.

Pronouns take particles exactly like nouns: *mi su* (I, subject), *mi obu* (me, object), *mi tema* (as for me).

### 8.2 Self, own and each other

**sebi** "self" points back to the subject, whoever that is:

- **Sebi obu mi su veda.** — I see myself.
- **Kato de sebi obu onu su ribu.** — They love their own cat. (*kato de onu* would be somebody else's)

**un anda** "one another" is for each other:

- **Un anda obu juonu su ribu.** — They love each other.

### 8.3 Some, every, no, any

| | person | thing | place | time |
|---|---|---|---|---|
| **some** | *eman* | *etova* | *in-un puratsu* | *un kere* (once) |
| **every** | *aro peso* | *aro dingu* | *in-aro puratsu* | *ime*, *aro kere* |
| **no** | *niman* | *nihitsu* | — (use *nyu-*) | *nimere* |

"Any" needs no word of its own. In a question or an *if* it is *some*: **Eman obu tu su zoveda kue?** "Did you see anyone?" After *not* it is *no*: **Niman obu mi su zoveda.** "I didn't see anyone." Meaning "whichever you like", it is *every*: **Aro peso su kan komen.** "Anyone can come."

## 9. Politeness

Exactly one politeness softener, used like salt: final **po** (from *por favor* / *please*).

- Blunt but correct: **Dito su takusi.** — This is a taxi.
- Polite: **Dito su takusi po.** — This is a taxi (polite).
- On its own: **Po!** — Please!

No verb ever changes for politeness. That's the whole system.

## 10. Questions

- Every question ends in **kue** (in speech a rising tone may replace it).
- **Yes/no:** the statement + **kue**: **Tu su komen kue?** — Are you coming?
- **Wh-words** sit where their answer would sit (OSV):
  - **wi** — who (from Nl *wie*, De *wer*): *Wi su veda kue?* — Who sees?
  - **wara** — where (from Nl *waar*, Sv *var*): *Wara na va kue?* — Going where?
  - **wato** — what, which (from *what/wat*): *Wato obu eda kue?* — Eating what?
  - **wen** — when (from *when/wann*): *Wen zikomen kue?* — When will (you) come?
  - **wa** — why (from *waarom/warum*): *Wa nyuzikomen kue?* — Why won't (you) come?
  - **hu** — how (from Nl *hoe*, Sv *hur*): *Hu maka kue?* — How is it done / what do we do?
- **Which:** *wato* before a noun: **Wato buku obu tu su rese kue?** — Which book are you reading?
- **Whose:** *de wi*: **Dito su buku de wi kue?** — Whose book is this?
- **How big, how old, how many:** *hu* before the adjective or quantity word: **Hausu su hu guroto kue?** — How big is the house? **Tu su hu aruto kue?** — How old are you? **Hu manige kato obu tu su habe kue?** — How many cats do you have? **Dito su hu dure kue?** — How much is this?
- **How are you:** **Tu su hu kue?** The answer goes in the same place: **Mi su gudo.** — I'm good.
- **This or that:** join the choices with *o*: **Cha o kafe obu tu su vori kue?** — Do you want tea or coffee?
- **Answers:** **ya** yes, **nei** no, **mi su nyukena** I don't know.
- **Answering a negative question:** answer the facts, not the wording. To **Tu su nyukomen kue?** "Aren't you coming?", *ya* means "yes, I am coming" and *nei* means "no, I'm not". To be extra clear, repeat the verb: **Nei, mi su nyukomen.**
- A question inside another sentence ("I know where...") is in §13.2.

## 11. Numbers

From the numerals that Germanic, Romance and Slavic share (*two/duo/dva, three/tres/tri, six/sechs/shest, seven/sieben/sem, eight/acht/otto, nine/neun/nove*), with four and five from the Germanic side:

| # | Ringa | # | Ringa |
|---|---|---|---|
| 1 | un | 6 | se |
| 2 | du | 7 | sete |
| 3 | tiri | 8 | oto |
| 4 | fia | 9 | nove |
| 5 | fifu | 10 | deka |

- 100 = **sento** (cento), 1000 = **kiro** (kilo/chili-).
- Compounds are additive: 11 *deka-un*, 20 *du-deka*, 21 *du-deka-un*.
- Counting things: NUMBER + NOUN: *tiri kato* — three cats. Fixed rule: **quantifier before the noun, quality (adjective) after it**: *tiri kato suvato* — three black cats.
- Ordinal: N + **-esu**: *unesu* — first, *duesu* — second; "best/first" also **purima**. An ordinal describes, so it follows the noun like an adjective: *dagu duesu* — the second day.
- **A number after the noun is its label**, the way English says *room three*: *raumu tiri* — room 3, *sida deka* — page 10. Before the noun it counts: *tiri raumu* — three rooms.

### 11.1 Clock, calendar and age

- **The hour is a label:** *ora tiri* — three o'clock (*tiri ora* is three hours). **In-ora oto, mi su zikomen.** — I'll come at eight. Minutes follow with `e`: *ora oto e du-deka minuta* — 8:20; the half with *harufu*: *ora oto e harufu* — 8:30.
- **What time is it?** asks for the label: **Ora su wato kue?** — **Ora oto.**
- **Days and months** are ordinary nouns, so "on" and "in" are `in-`: *in-daguun* — on Monday, *in-yanuari* — in January. Days are numbered from Monday (*dagu* + *un, du, tiri...*). That is one word: *dagudu* is Tuesday, *du dagu* is two days and *dagu duesu* is the second day.
- **How long:** the bare amount before the verb: **Mi su oto ora zodoma.** — I slept for eight hours.
- **Ago and in:** *bifo* and *posu* with an amount of time count from now, as in German *vor drei Tagen*: *bifo tiri dagu* — three days ago, *posu tiri dagu* — in three days. So *bifo un wiku* is last week and *posu un wiku* next week. *Gesuta nota* is last night, *hoite aben* this evening, *dito wiku* this week.
- **Since and until:** *fon* and *bisu*: *fon gesuta* — since yesterday, *bisu imogen* — until tomorrow, *fon mogen bisu aben* — from morning to evening.
- **Times:** **kere** is an occasion: *un kere* — once, *du kere* — twice, *aro kere* — every time. **Tiri kere mi su zofuraga.** — I asked three times.
- **Age** is a description: **Mi su du-deka anyo.** — I'm twenty.

## 12. Comparison

One pattern does all three: **WORD + adjective + dan + the other thing.**

| | Word | Example |
|---|---|---|
| more | **mera** (Sv *mera*, Nl *meer*, De *mehr*) | *Dito su mera dure dan dato.* — This is more expensive than that. |
| less | **minda** (Sv/No/Da *mindre*, De/Nl *minder*) | *Dito su minda dure dan dato.* — This is less expensive than that. |
| equally | **samu** same | *Dito su samu dure dan dato.* — This is as expensive as that. |

(*dito* = this, *dato* = that, *dure* = expensive, *dan* "than" from Dutch)

- **Most:** **masima** (*máximo*): *masima dure* — most expensive. "Least" is "less than all": *minda dure dan aro*. "Best" is *purima*.
- **After a noun**, the whole comparison follows like any adjective: **Hausu mera guroto obu mi su vori.** — I want a bigger house.
- **With verbs**, the word goes before the verb: **Mi su mera roba dan tu.** — I work more than you.
- **With amounts**, it goes before the noun like a number: *mera pan* — more bread, *minda suka* — less sugar.
- **Too:** "more than enough": **Kafe su mera heisu dan genu.** — The coffee is too hot.
- **The same as:** *samu* with nothing between: **Dito su samu dato.** — This is the same as that. **Different from:** *varia fon*: **Dito su varia fon dato.**
- **The more ..., the more ...:** an *if* with *mera* on both sides: **Tu su mera roba aga, tu su mera apuna.** — The more you work, the more you learn.

## 13. Clause combining

### 13.1 Joining two sentences

Two kinds of words do it, and they stand in different places:

- **Joining words stand between the sentences**, or start the second one: *e, o, aba, darumu, dane*.
- **Clause words end their own clause**: *kauza, aga, wen, dato*. That clause normally comes first, then a comma, then the main sentence.

| Relation | Pattern | Example |
|---|---|---|
| "and" (nouns) | **e** | *mama e papa* |
| "and" (clauses) | **e**, or just two sentences | **Piza obu mi su eda e cha obu tu su dirinka.** — I eat pizza and you drink tea. |
| "or" | **o** | *cha o kafe* — tea or coffee |
| "but" | **aba** | **Aba mi su nyuzikomen.** — But I won't come. |
| "so" | **darumu** | **Regen su fare, darumu mi su buribe.** — It's raining, so I'm staying. |
| "then" | **dane** | **Mi su zoeda, dane mi su zodoma.** — I ate, then I slept. |
| "because" | clause + **kauza** | **Regen su fare kauza, mi su buribe.** — Because it's raining, I'm staying. |
| "because of" | noun + **kauza** | **Regen kauza, mi su buribe.** — I'm staying because of the rain. |
| "if" | clause + **aga** | **Tu su komen aga, mi su gurado.** — If you come, I'm happy. |
| "even if, although" | clause + **aga anka** | **Regen su fare aga anka, jumi su va.** — Even if it rains, we're going. (De *auch wenn*, "also if") |
| "when, while" | clause + **wen** | **Mi su doma wen, kato su eda.** — When I sleep, the cat eats. |

*Wen* is both "when?" and "when". The question word stands where its answer would and the sentence ends in `kue`; the clause word ends its clause.

### 13.2 A sentence as a noun: dato

Put **dato** after a whole sentence and that sentence becomes a noun, "(the fact) that ...". It then takes a particle and a place like any other noun:

> **[sentence] dato** = one noun

- **Onu su zikomen dato obu mi su kena.** — I know that they will come. (lit. *They will come, that I know.*)
- **Kafe su gudo dato obu mi su denke.** — I think that the coffee is good. (*mene* is "mean": *Dato obu mi su nyumene* "I don't mean that")
- **Tu su zokomen dato su gudo.** — It's good that you came.

This is all the machinery there is for *think, know, say, hope, believe, want, see that...*. The most useful cases:

- **Reported speech:** the inner sentence keeps the tense the speaker used; nothing shifts. **Onu su zikomen dato obu onu su zosage.** — They said that they would come. **Exact words** are an ordinary object, with no `dato`: *"Mi su zikomen," obu onu su zosage.* A long quote may come last after a colon: *Onu su zosage: "..."*
- **Wanting or asking someone else to act:** **Tu su komen dato obu mi su vori.** — I want you to come. (Your own act needs only the helper: *Mi su vori komen*, §3.1.)
- **Making and letting:** **Mi su raha dato obu tu su maka.** — You make me laugh.
- **Questions inside a sentence** keep their `kue`, then take `dato`: **Onu su wara vone kue dato obu mi su nyukena.** — I don't know where they live. **Onu su zikomen kue dato obu mi su nyukena.** — I don't know whether they will come.

When the noun-sentence is long, it may follow the verb, since `obu` still marks it: **Mi su kena onu su zikomen dato obu.** In casual speech `obu` may drop as usual: **Tu komen dato mi vori.**

### 13.3 Before, after, until, so that

A noun can follow a preposition, so a noun-sentence can too. Close it with `tema`, which shows where it ends:

> **PREPOSITION [sentence] dato tema,** main sentence

- **Posu mi su zoeda dato tema, mi su zodoma.** — After I ate, I slept.
- **Bifo tu su va dato tema, kafe obu dirinka!** — Before you go, drink some coffee!
- **Bisu regen su sutopu dato tema, jumi su buribe.** — We're staying until the rain stops.
- **Poru bebe su kan doma dato tema, mi su sira.** — I'm quiet so that the baby can sleep.

If the subject is the same, the plain verb-noun is shorter: **Posu eda, mi su zodoma.** — After eating, I slept.

### 13.4 Relative clauses

> **[clause] dato NOUN** — the clause comes before the noun

- *mi su veda dato peso* — the person whom I see
- **Gesuta fisu obu zoeda dato kato su pura.** — The cat that ate the fish yesterday is crying. (*gesuta* = yesterday, *pura* = cry)

The relative clause is the one description that comes before its noun. **Dato** is the same word as "that", as English *that* and Dutch *dat* do double duty, and the missing piece inside the clause is left empty. What follows `dato` tells you which *that* it is: **a noun makes it a relative clause, a particle makes it a noun-sentence** (§13.2).

The missing piece can have any role, a place or a time too:

- **Mi su vone dato hausu su piti.** — The house where I live is small.
- **Tu su zokomen dato dagu obu mi su erine.** — I remember the day you came.

If the missing piece is an owner, hold its place with a pronoun: **Kato de onu su zomori dato peso su torisuto.** — The person whose cat died is sad.

"The one who" is *peso*, "what" is *dingu*: **Tu su zosage dato dingu obu mi su nyukapi.** — I don't understand what you said.

### 13.5 Real and unreal "if"

The tense prefixes show whether an *if* is a real possibility:

| | In the *aga* clause | In the main sentence | Example |
|---|---|---|---|
| **real** | present | present or **zi-** | **Regen su fare aga, mi su ziburibe.** — If it rains, I'll stay. |
| **unreal now** | **zo-** | **zi-** | **Mi su zorika aga, hausu obu mi su zikupa.** — If I were rich, I would buy a house. |
| **unreal past** | **zo-** | **zo-** | **Tu su zokomen aga, mi su zogurado.** — If you had come, I would have been happy. |

Context tells "unreal now" from a real past (*If they left yesterday, ...*); add *shon* "already" to the *aga* clause to make a real past clear.

So English *would* is `zi-` and *could* is `zikan` in an unreal sentence, and `zokan` when it means "was able to".

## 14. Topic-comment pragmatics

Ringa is topic-prominent. The most natural speech pattern is:

> **TOPIC tema (REST, still OSV).**

- *Mi tema, kafe obu dirinka.* — As for me, (I) drink coffee. (the topic is the subject)
- *Sutado tema, takusi su dure.* — As for the city, taxis are expensive. (the topic is only the setting; §2.2)

## 15. Grammar summary checklist (the total memorization load)

- {{count:particles}} particles: {{list:particles}}
- 2 tense prefixes: **zo-** (past), **zi-** (future); no prefix = present
- 1 negation prefix: **nyu-** (also on a description: *Kato su nyuguroto*, §5.1)
- 1 plural prefix: **ju-**
- 1 adjective ending: **-ji**, added whole to a noun (*anuso* → *anusoji* anal, §6.2); plus the ordinal *-esu* on numbers (§11)
- 1 politeness word: **po**
- 1 default order: **O-S-V** (free while particles mark the roles; casual speech without `su`/`obu` keeps OSV, §1.5)
- 1 adjective rule: **NOUN + ADJ** (and NOUN-ji makes an adjective from any noun)
- 1 preposition rule: **PREP + NOUN**
- 1 how rule: **how-words and bare adjectives go before the verb** (§3.4)
- 1 clause rule: **[sentence] dato** is a noun; **[clause] dato NOUN** describes one (§13)
- 6 question words: **wi wara wato wen wa hu**
- 8 connecting words: **dato dan o aba darumu kauza aga wen**
- 4 comparison words: **mera minda samu masima**

**Everything else is vocabulary.** Total grammar to master: about 45 small items. Not one of them is Japanese.
