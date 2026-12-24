# tester
this is my fun attempt at vibecoding a language lol

## How the repo is laid out

Everything about the language is **data first**. The JSON files in [`data/`](data/) are the single source of truth; the docs, the website dictionary and the translator are generated from them, so they can never disagree.

| Folder | What it holds | Edit by hand? |
|---|---|---|
| [`data/lexicon/`](data/lexicon/) | The dictionary: one JSON file per section, one entry per line (word, part of speech, meaning, etymology, gender) | yes |
| [`data/languages.json`](data/languages.json) | Language codes used in etymologies (`es`, `no`, `sla` ...) | yes |
| [`data/phonology.json`](data/phonology.json) | Vowels, consonants and the syllable grid (also drives the Shibo code chart) | yes |
| [`data/gender.json`](data/gender.json) | The gender policy: which word sets may be gendered (see [`ringa/07-gender.md`](ringa/07-gender.md)) | yes |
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
pip install jsonschema markdown        # once
python3 tools/format_data.py           # tidy the JSON layout
python3 tools/build_all.py             # validate, check the language, build everything, run the translator test
cd site && npm run preview             # preview the site (npm run dev while editing pages), reference under /ringa/
```

`python3 tools/check_ringa.py --candidate WORD ...` checks new word ideas against the phonology and the dictionary.

## Website

The Ringa website lives in [`site/`](site/): a [SvelteKit](https://svelte.dev/docs/kit) app (Svelte 5) that is exported as plain static files, so GitHub Pages can host it (home, dictionary, lessons, Shibo script, texts, translator, Suggest a word, and the reference docs). Old addresses such as `dictionary.html#kato` and `ringa/02-grammar.html` keep working. It is published by GitHub Actions ([`.github/workflows/site.yml`](.github/workflows/site.yml)): every push to `main` checks the data against its schemas, checks the language, builds all generated files, tests the Shibo fonts, the Suggest checks and the translator, builds the site and deploys `site/build/` to GitHub Pages. Pull requests run the same checks without deploying. GitHub Pages must be set to **Settings → Pages → Source: GitHub Actions**.

The site has a **quick search** on every page (Ctrl/Cmd+K, `/`, or the Search button). Its index, `search.json`, is made during the build from the dictionary and from the `h2`/`h3` headings of the finished pages, so new words, lessons and grammar sections are found without extra work ([`site/src/routes/search.json/`](site/src/routes/search.json/), matching in [`site/src/lib/search.js`](site/src/lib/search.js)). A heading can be linked to when it has an `id`, or when the `article` or `section` around it has one.

It can also be **installed as an app and used offline**: [`site/src/service-worker.js`](site/src/service-worker.js) saves the whole site after the first visit, except audio, Markdown and other extra files, which are saved when first used. Visitors who are online always get the newest deploy: pages are fetched from the network first, a tab that stays open notices a new version within five minutes and offers to load it, and the next link followed loads it anyway. To see this locally use `npm run build && npm run preview`; `npm run dev` does not save anything.

Word suggestions from the website's **Suggest a word** page arrive as GitHub issues. A second workflow ([`.github/workflows/word-suggestion.yml`](.github/workflows/word-suggestion.yml), no AI) adds the issue's dictionary line to the section picked under **Category** with [`tools/add_suggestion.py`](tools/add_suggestion.py), runs the checks, and opens a pull request credited to the suggester that closes the issue; if something is wrong it comments on the issue instead. It needs **Settings → Actions → General → Workflow permissions → Allow GitHub Actions to create and approve pull requests**.

Commit only sources (`data/`, `ringa/`, `tools/`, `site/` without its generated folders): the site rebuilds on deploy. To work on the site: `pip install jsonschema markdown`, `python3 tools/build_all.py` once (it also runs `npm ci` and the build), then `cd site && npm run dev`.
