# Spanish Everywhere

Learn Spanish at every level, plus the everyday words that change from country to country.

**Live site:** https://tmhsdigital.github.io/Spanish-Everywhere/

[![CI](https://github.com/TMHSDigital/Spanish-Everywhere/actions/workflows/ci.yml/badge.svg)](https://github.com/TMHSDigital/Spanish-Everywhere/actions/workflows/ci.yml)
[![Deploy](https://github.com/TMHSDigital/Spanish-Everywhere/actions/workflows/pages.yml/badge.svg)](https://github.com/TMHSDigital/Spanish-Everywhere/actions/workflows/pages.yml)

## What it is

- **Lessons by level.** Short lessons grouped by CEFR level (A1 to C2), with vocabulary, conjugation tables, examples and "Check yourself" exercises. Regional differences (vos, vosotros, words that change by country, pronunciation) are taught, not hidden.
- **Flashcard practice** for a lesson or a whole level, with a review deck of the words you missed.
- **Slang by country.** Everyday words from the Spanish-speaking countries. Every entry lists the countries where it is used, gives examples, and cites a published source.
- **Honest about accuracy.** Each slang entry shows whether a native speaker has reviewed it, and links straight to a prefilled correction form.
- **Private by default.** No accounts, cookies or analytics. Progress is kept only in your browser and can be forgotten from the About page.

The content is growing, and contributions are welcome, especially from native speakers.

## Run it locally

You need [Node.js](https://nodejs.org/) 22 or newer.

```sh
npm install
npm run build
npm run serve
```

Then open http://127.0.0.1:8080. After you edit content, run `npm run build` again.

To use a different port, set `PORT`: `PORT=3000 npm run serve` in a POSIX shell, or `$env:PORT=3000; npm run serve` in PowerShell. `PORT=0` takes any free port; the line the server prints shows which one.

| Command              | What it does                                      |
| -------------------- | ------------------------------------------------- |
| `npm run validate`   | Checks every content file against the rules       |
| `npm test`           | Runs the unit tests                               |
| `npm run lint`       | Lint and format check (Biome)                     |
| `npm run build`      | Validates content and writes the site to `_site/` |
| `npm run check:site` | Checks the built site for broken local links      |
| `npm run verify`     | All of the above, in the same order as CI         |

## How it is organised

```
content/
  levels.json          CEFR levels A1 to C2
  countries.json       The 21 Spanish-speaking countries
  lessons/<level>/     One file per lesson, in the folder for its level (a1 to c2)
  slang/*.json         One file per slang entry
site/                  The web app: plain HTML, CSS and JavaScript, no framework
  lib.js               The app's logic that does not touch the page, unit tested
scripts/               Validation, build, local preview
test/                  Unit tests: content rules, app logic, and the build
```

The site is static. `npm run build` copies `site/` to `_site/` and bundles the content into `_site/data/*.json`, which the app loads in the browser. GitHub Pages serves `_site/` on every push to `main`.

## Contributing

Corrections from native speakers are the most valuable thing this project can get. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add a lesson, add or correct a slang entry, and the source rule every slang entry must follow.

## Licence

- **Code** (everything outside `content/`): [MIT](LICENSE)
- **Content** (lessons, slang entries and everything else in `content/`): [CC BY-SA 4.0](LICENSE-CONTENT)

Dictionary entries linked from the site belong to their publishers and are cited, not copied.
