# Contributing

Thanks for helping. The two most useful things you can do are:

1. **Correct something.** If a word, meaning or example is wrong for your country, say so.
2. **Add slang you know**, with a published source.

You can do either by [opening an issue](https://github.com/TMHSDigital/Spanish-Everywhere/issues/new/choose) or by sending a pull request. Issues are fine if you do not use Git.

## Be kind

People here are learning. Explain corrections, assume good intent, and keep discussion about the language, not the person. Maintainers may remove comments that are rude or off topic.

## The source rule for slang

Slang varies by country, city, age and decade, and much of what is online is wrong or out of date. So:

- **Every slang entry needs at least one published source**: a dictionary (such as the RAE's _Diccionario de la lengua española_ or ASALE's _Diccionario de americanismos_), a regional dictionary, a linguistics paper, or a reputable language reference. Forum posts, AI answers and social media are not sources.
- **The source must support the country.** If the dictionary marks a word as used in Mexico, list Mexico. Do not add countries the source does not support; a native speaker review can add them.
- **Write the meaning in your own words.** Do not copy definitions from the source.
- **Write your own examples.** Short, natural sentences a person from that country would actually say.
- **Mark the register honestly**: `neutral`, `informal`, or `vulgar`.
- **New entries start unreviewed** (`"native_speaker": false`). Only set it to `true` if you are a native speaker from one of the listed countries and you have checked the entry. Say so in your pull request.

The automated checks reject an entry with no source, no country, no example, or an unknown field.

## Correction flow

1. Open the entry's file in `content/slang/` (or the lesson in `content/lessons/`).
2. Fix it. If you are a native speaker who confirms the entry, set `"native_speaker": true` and add a short `"notes"` with what you checked, for example `"Common in Bogotá and Medellín."`.
3. Open a pull request. Say which country you speak for and why the change is right. Add a source if you are changing a meaning or adding a country.
4. CI runs the checks. A maintainer reviews and merges.

If two native speakers disagree, that usually means the word varies by region. We record both, with notes, rather than pick one.

## Adding a slang entry

Create `content/slang/<id>.json`. The `id` must match the file name and use lowercase letters, numbers and dashes. Use a suffix when one word has two meanings (`guagua-bus`, `guagua-baby`).

```json
{
  "id": "chido",
  "term": "chido, chida",
  "part_of_speech": "adjective",
  "meaning_en": "Cool, great, really good.",
  "countries": ["MX"],
  "register": "informal",
  "examples": [{ "es": "El concierto estuvo muy chido.", "en": "The concert was really great." }],
  "sources": [
    {
      "name": "Diccionario de la lengua española (RAE and ASALE)",
      "url": "https://dle.rae.es/chido",
      "checked": "2026-12-13"
    }
  ],
  "review": { "native_speaker": false }
}
```

| Field            | Required | Notes                                                                                              |
| ---------------- | -------- | -------------------------------------------------------------------------------------------------- |
| `id`             | yes      | Same as the file name                                                                              |
| `term`           | yes      | The word or phrase, with gender forms if any                                                       |
| `part_of_speech` | no       | For example `adjective`, `noun (feminine)`                                                         |
| `meaning_en`     | yes      | In your own words                                                                                  |
| `countries`      | yes      | Two-letter codes from `content/countries.json`                                                     |
| `register`       | yes      | `neutral`, `informal` or `vulgar`                                                                  |
| `examples`       | yes      | At least one `{ "es", "en" }` pair                                                                 |
| `sources`        | yes      | At least one `{ "name", "url", "checked" }`; `url` must be https, `checked` is the date you looked |
| `review`         | yes      | `{ "native_speaker": false }`, plus optional `notes`                                               |
| `see_also`       | no       | Ids of related entries                                                                             |
| `caution`        | no       | A warning shown with the entry when the word has a vulgar or offensive meaning somewhere           |

## Adding a lesson

Create `content/lessons/<level>/<id>.json`, where `<level>` is `a1` to `c2`. Lessons are ordered by `order` within a level.

```json
{
  "id": "greetings",
  "level": "A1",
  "order": 1,
  "title": "Greetings and introductions",
  "title_es": "Saludos y presentaciones",
  "summary": "Say hello, ask someone's name, and say goodbye.",
  "sections": [
    {
      "heading": "Saying hello",
      "body": ["A paragraph of explanation."],
      "vocab": [{ "es": "hola", "en": "hello" }],
      "examples": [{ "es": "Hola, ¿qué tal?", "en": "Hi, how are you?" }]
    }
  ]
}
```

Each section needs a `heading` and at least one of `body`, `vocab`, `examples` or `table`. A vocab or example pair can have a `note`. When a word or form is regional (for example `vosotros` in Spain), say so in a note.

Use a `table` for conjugations and other grids of Spanish forms, rather than writing them out as text, so they display as a table and screen readers pronounce them as Spanish:

```json
{
  "heading": "The present subjunctive",
  "table": {
    "caption": "Presente de subjuntivo",
    "headers": ["", "hablar", "comer"],
    "rows": [["yo", "hable", "coma"], ["tú", "hables", "comas"]]
  }
}
```

Every row has one cell per header. Only the first header (the corner above the row labels) may be empty. Cells and headers are treated as Spanish. If some columns are in English (for example meanings), list their numbers, counted from 0, in `"english_columns": [1, 2]`.

A section can also hold `exercises` for the learner to answer, such as a "Check yourself" section at the end of a lesson. There are two kinds:

```json
{
  "heading": "Check yourself",
  "exercises": [
    {
      "type": "choice",
      "prompt": "Quiero que tú ___ conmigo.",
      "options": ["vienes", "vengas", "venir"],
      "answer": 1,
      "explanation": "Two different subjects, so the second verb is subjunctive."
    },
    { "type": "text", "prompt": "Ojalá ___ (hacer) buen tiempo.", "answers": ["haga"] }
  ]
}
```

For `choice`, `answer` is the number of the right option, counted from 0. For `text`, list every answer to accept in `answers`. Case, extra spaces and punctuation at the ends do not matter, and an answer that is right apart from its accents is flagged as "check the accents" rather than accepted. `explanation` is optional and is shown after checking.

## Before you open a pull request

```sh
npm install
npm run verify
```

This is what CI runs. Keep changes focused: one lesson or a few related entries per pull request is easiest to review.

## Licence of contributions

By sending a pull request, you agree that your contribution is published under this repository's licences: content in `content/` (lessons, slang entries, examples) under [CC BY-SA 4.0](LICENSE-CONTENT), and everything else under the [MIT licence](LICENSE). Only contribute work you wrote yourself or are free to share under those terms.

## Never commit

This is a public repository. Do not commit personal details, email addresses, passwords, tokens, `.env` files, or anything copied from a private source.

## Labels

| Label                                                                                                                       | Use                                                   |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `slang`                                                                                                                     | Adding or changing a slang entry                      |
| `lesson`                                                                                                                    | Adding or changing a lesson                           |
| `correction`                                                                                                                | Something is wrong                                    |
| `needs-source`                                                                                                              | A slang entry or change is missing a published source |
| `needs-native-review`                                                                                                       | Waiting for a native speaker to check                 |
| `site`                                                                                                                      | The web app itself                                    |
| `bug`, `enhancement`, `documentation`, `good first issue`, `help wanted`                                                    | As usual                                              |
| `region: mexico`, `region: spain`, `region: southern cone`, `region: andes`, `region: central america`, `region: caribbean` | Where the content applies                             |
