# tester
this is my fun attempt at vibecoding a language lol

## How the repo is laid out

Everything about the language is **data first**. The JSON files in [`data/`](data/) are the single source of truth; the docs, the website dictionary and the translator are generated from them, so they can never disagree.

| Folder | What it holds | Edit by hand? |
|---|---|---|
| [`data/lexicon/`](data/lexicon/) | The dictionary: one JSON file per section, one entry per line (word, part of speech, meaning, etymology, gender) | yes |
| [`data/course/`](data/course/) | The course: one JSON file per lesson (new words, explanations, examples, exercises). `tools/build_course.py` checks that a lesson only uses words already taught | yes |
| [`data/languages.json`](data/languages.json) | Language codes used in etymologies (`es`, `no`, `sla` ...) | yes |
| [`data/phrasebook.json`](data/phrasebook.json) | Everyday sentences by situation, for the printed phrasebook, the Anki deck and `/api/v1/phrases.json` | yes |
| [`data/phonology.json`](data/phonology.json) | Vowels, consonants and the syllable grid (also drives the Shibo code chart) | yes |
| [`data/gender.json`](data/gender.json) | The gender policy: which word sets may be gendered (see [`ringa/07-gender.md`](ringa/07-gender.md)) | yes |
| [`data/examples.json`](data/examples.json) | An everyday sentence, with English, for each word that the texts, lessons and phrasebook leave out; shown on the word pages. `tools/check_examples.py` checks every word and the grammar; with `--missing` it lists the words that still have no sentence | yes |
| [`data/texts/`](data/texts/) | The reading texts for the Texts page: one JSON file per text, line by line with English. `tools/build_texts.py` checks every word against the dictionary and writes the glosses | yes |
| [`data/schema/`](data/schema/) | JSON Schemas for every data file (editors such as VS Code use them for autocomplete) | yes |
| [`ringa/`](ringa/) | The hand-written docs (grammar, lessons, script ...). `{{table:...}}` and `{{words}}` placeholders are filled from `data/` | yes |
| [`tools/`](tools/) | Checkers, generators and tests | yes |
| [`site/`](site/) | The website: a SvelteKit app (pages in `site/src/routes/`, shared parts in `site/src/lib/`). `site/src/lib/generated/` and `site/static/ringa/` are **generated** by the tools and not in git | yes, except the generated folders |

### A dictionary entry

```json
{"word": "kasuteru", "pos": "n", "meaning": "castle", "etymology": {"la": "castellum", "nl": "kasteel", "en": "castle", "es": "castillo", "comment": "l→r"}}
```

`etymology` is keyed by language code (ISO 639-1 where one exists), with the source word as the value and an optional `comment`. Words for people may carry `"gender"` (`m`, `f` or `n`) and `"genderSet"`; [`ringa/07-gender.md`](ringa/07-gender.md) explains the rules. A word appears in full once; another section can list it again with `{"see": "word"}`.

### After editing

```sh
pip install jsonschema markdown genanki reportlab fonttools pillow brotli   # once
python3 tools/format_data.py           # tidy the JSON layout
python3 tools/build_all.py             # validate, check the language, build everything, run the translator test
cd site && npm run preview             # preview the site (npm run dev while editing pages), reference under /ringa/
```

`python3 tools/check_ringa.py --candidate WORD ...` checks new word ideas against the phonology and the dictionary.

### Downloads and the dictionary address

The **Downloads** page offers a printable phrasebook, an Anki deck, the Shibo fonts and the dictionary as data. `npm run build` makes all of them first ([`tools/build_downloads.py`](tools/build_downloads.py), [`tools/build_phrasebook.py`](tools/build_phrasebook.py)) and checks them ([`tools/test_downloads.py`](tools/test_downloads.py)), so they are always as new as the site. Other programs can read the dictionary at

    https://pastelrbx.github.io/tester/api/v1/dictionary.json

Its fields are described in [`data/schema/api-dictionary.schema.json`](data/schema/api-dictionary.schema.json). Under `v1` fields may be added but never renamed or removed. An `id` in `data/phrasebook.json`, once published, stays: learners' Anki progress hangs on it.

## Licence: free for anything

Ringa's words, texts, grammar, code, voice recordings and the Shibo fonts are dedicated to the public domain with [CC0 1.0](LICENSE). Use them for anything, change them, sell them. You don't have to ask or give credit.

A few parts were made by other people and are not covered, such as the fonts of the website: [`THIRD-PARTY.md`](THIRD-PARTY.md) lists them. By opening a pull request or suggesting a word you agree that what you add is free under CC0 too.

A package added to the site whose code or fonts reach visitors also belongs in `PACKAGES` in [`tools/build_downloads.py`](tools/build_downloads.py), so that its notice is published with the site.

## Website

The Ringa website lives in [`site/`](site/): a [SvelteKit](https://svelte.dev/docs/kit) app (Svelte 5) that is exported as plain static files, so GitHub Pages can host it (home, dictionary, lessons, Shibo script and handwriting, texts, games, translator, Suggest a word, and the reference docs). Old addresses such as `dictionary.html#kato` and `ringa/02-grammar.html` keep working. It is published by GitHub Actions ([`.github/workflows/site.yml`](.github/workflows/site.yml)): every push to `main` checks the data against its schemas, checks the language, builds all generated files, tests the Shibo fonts, the Suggest checks, the translator and the rules of the games, builds the site and deploys `site/build/` to GitHub Pages. Pull requests run the same checks without deploying. GitHub Pages must be set to **Settings → Pages → Source: GitHub Actions**.

The site has a **quick search** on every page (Ctrl/Cmd+K, `/`, or the Search button). Its index, `search.json`, is made during the build from the dictionary and from the `h2`/`h3` headings of the finished pages, so new words, lessons and grammar sections are found without extra work ([`site/src/routes/search.json/`](site/src/routes/search.json/), matching in [`site/src/lib/search.js`](site/src/lib/search.js)). A heading can be linked to when it has an `id`, or when the `article` or `section` around it has one.

It can also be **installed as an app and used offline**: [`site/src/service-worker.js`](site/src/service-worker.js) saves the whole site after the first visit, except audio, Markdown and other extra files, which are saved when first used. Visitors who are online always get the newest deploy: pages are fetched from the network first, a tab that stays open notices a new version within five minutes and offers to load it, and the next link followed loads it anyway. To see this locally use `npm run build && npm run preview`; `npm run dev` does not save anything.

The **Sentence playground** (`/playground`) builds a sentence from blocks. Its rules (which noun is the subject, what is unclear, what a change did) are in [`site/src/lib/playground.js`](site/src/lib/playground.js); the English comes from the translator. After a grammar change, run `node tools/test_playground.js`.

The **Your name** page (`/name`) adapts a visitor's name to Ringa's sounds and draws it in Shibo as a picture. It runs entirely in the browser: names are never sent anywhere. The spelling rules per language and the list of known names are in [`site/src/lib/names/`](site/src/lib/names/); check changes with `node tools/test_names.js`.

**Ringa Pro** (`/pro`, linked only from the footer) is a joke: a product page for a language that is free. It has its own look and no site header. Its claims are in [`site/src/lib/pro/pitch.js`](site/src/lib/pro/pitch.js), and `node tools/test_pro.js` checks that the Ringa in them is right. The waitlist sends and saves nothing.

Word suggestions from the website's **Suggest a word** page arrive as GitHub issues. A second workflow ([`.github/workflows/word-suggestion.yml`](.github/workflows/word-suggestion.yml), no AI) adds the issue's dictionary line to the section picked under **Category** with [`tools/add_suggestion.py`](tools/add_suggestion.py), runs the checks, and opens a pull request credited to the suggester that closes the issue; if something is wrong it comments on the issue instead. It needs **Settings → Actions → General → Workflow permissions → Allow GitHub Actions to create and approve pull requests**.

The **Origins** page ([`site/src/routes/origins/`](site/src/routes/origins/), parts in [`site/src/lib/origins/`](site/src/lib/origins/)) maps the languages behind the vocabulary. Its numbers and words come straight from the dictionary's etymologies. A language added to `data/languages.json` also needs a line in [`places.js`](site/src/lib/origins/places.js) (its family and where it sits on the map); [`tools/test_origins.js`](tools/test_origins.js) says so if it is missing.

Commit only sources (`data/`, `ringa/`, `tools/`, `site/` without its generated folders): the site rebuilds on deploy. To work on the site: `pip install jsonschema markdown genanki reportlab fonttools pillow brotli`, `python3 tools/build_all.py` once (it also runs `npm ci` and the build), then `cd site && npm run dev`.

### Spoken Ringa

`<Say text="Apo obu mi su eda." label="Hear it" />` ([`Say.svelte`](site/src/lib/components/Say.svelte)) puts a play button anywhere; leave out `label` for the round one. It speaks any Ringa text in the browser, so new words need no work. The voice is 931 short recordings, one for every way two Ringa sounds can meet, in [`site/src/lib/voice/`](site/src/lib/voice/); [`speech.js`](site/src/lib/speech.js) joins them with one beat per mora. They were spoken by [Kokoro-82M](https://github.com/hexgrad/kokoro) (an open neural voice, Apache 2.0) from the IPA of [`ringa/01-phonology.md`](ringa/01-phonology.md). Run [`tools/build_voice.py`](tools/build_voice.py) again only if the sounds of the language change.

