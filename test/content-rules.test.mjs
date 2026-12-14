// Validator rules not covered by content.test.mjs: per-field rules for
// lessons and slang, and the checks loadContent makes across files, run
// against small content folders written to a temporary directory.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { loadContent, validateLesson, validateSlang } from "../scripts/lib/content.mjs";

// --- Per-field rules ---------------------------------------------------------

const lesson = (overrides = {}) => ({
  id: "x",
  level: "A1",
  order: 1,
  title: "T",
  summary: "S",
  sections: [{ heading: "H", vocab: [{ es: "hola", en: "hello" }] }],
  ...overrides,
});

const lessonErrors = (value) => {
  const errors = [];
  validateLesson(value, { where: "x", levelIds: ["A1", "A2"] }, errors);
  return errors.join("\n");
};

const slang = (overrides = {}) => ({
  id: "x",
  term: "x",
  meaning_en: "X.",
  countries: ["MX"],
  register: "informal",
  examples: [{ es: "x", en: "x" }],
  sources: [{ name: "D", url: "https://example.org/x", checked: "2026-01-31" }],
  review: { native_speaker: false },
  ...overrides,
});

const slangErrors = (value) => {
  const errors = [];
  validateSlang(value, { where: "x", countryCodes: ["MX", "ES"] }, errors);
  return errors.join("\n");
};

test("the helpers' base lesson and entry are valid", () => {
  assert.equal(lessonErrors(lesson()), "");
  assert.equal(slangErrors(slang()), "");
});

test("a lesson or entry that is not an object is rejected", () => {
  assert.match(lessonErrors([]), /x: must be an object/);
  assert.match(slangErrors("chido"), /x: must be an object/);
});

test("a lesson must name a known level", () => {
  assert.match(lessonErrors(lesson({ level: "D1" })), /level "D1" is not one of A1, A2/);
});

test("a lesson order must be a whole number from 1", () => {
  for (const order of [0, -1, 1.5, "1"]) {
    assert.match(
      lessonErrors(lesson({ order })),
      /order must be a whole number from 1/,
      `${order}`,
    );
  }
});

test("a lesson needs a title and a summary that are not blank", () => {
  assert.match(lessonErrors(lesson({ title: "  " })), /x\.title: must be non-empty text/);
  assert.match(lessonErrors(lesson({ summary: "" })), /x\.summary: must be non-empty text/);
  assert.match(lessonErrors(lesson({ title_es: "" })), /x\.title_es: must be non-empty text/);
});

test("a lesson needs at least one section, each with a heading", () => {
  assert.match(lessonErrors(lesson({ sections: [] })), /sections: needs at least one section/);
  assert.match(
    lessonErrors(lesson({ sections: [{ heading: " ", body: ["p"] }] })),
    /sections\[0\]\.heading: must be non-empty text/,
  );
});

test("a section body must be a list of paragraphs", () => {
  for (const body of ["one paragraph", [], ["ok", ""]]) {
    assert.match(
      lessonErrors(lesson({ sections: [{ heading: "H", body }] })),
      /body: must be a list of paragraphs/,
      JSON.stringify(body),
    );
  }
});

test("a vocab pair needs Spanish and English text, and any note must not be blank", () => {
  const withPair = (pair) => lesson({ sections: [{ heading: "H", vocab: [pair] }] });
  assert.match(lessonErrors(withPair({ es: "", en: "x" })), /vocab\[0\]\.es: must be non-empty/);
  assert.match(lessonErrors(withPair({ es: "x", en: " " })), /vocab\[0\]\.en: must be non-empty/);
  assert.match(lessonErrors(withPair({ es: "x", en: "x", note: "" })), /\.note: must be non-empty/);
});

test("table captions and rows are checked", () => {
  const withTable = (table) => lesson({ sections: [{ heading: "H", table }] });
  assert.match(
    lessonErrors(withTable({ caption: " ", headers: ["a", "b"], rows: [["x", "y"]] })),
    /table\.caption: must be non-empty text/,
  );
  assert.match(
    lessonErrors(withTable({ headers: ["a", "b"], rows: [] })),
    /table\.rows: needs at least one row/,
  );
});

test("an exercise explanation must not be blank", () => {
  const exercises = [{ type: "text", prompt: "P", answers: ["a"], explanation: " " }];
  assert.match(
    lessonErrors(lesson({ sections: [{ heading: "H", exercises }] })),
    /exercises\[0\]\.explanation: must be non-empty text/,
  );
});

test("slang ids must be lowercase with dashes", () => {
  for (const id of ["Chido", "chido_2", "-chido", "chido-"]) {
    assert.match(slangErrors(slang({ id })), /id must be lowercase-with-dashes/, id);
  }
});

test("slang part_of_speech, if given, must not be blank", () => {
  assert.match(slangErrors(slang({ part_of_speech: " " })), /part_of_speech: must be non-empty/);
});

test("slang must list at least one country, each once", () => {
  assert.match(slangErrors(slang({ countries: [] })), /countries: needs at least one country/);
  assert.match(slangErrors(slang({ countries: ["MX", "MX"] })), /countries: lists a country twice/);
});

test("slang register must be one of the three allowed", () => {
  assert.match(slangErrors(slang({ register: "slangy" })), /register: must be one of neutral/);
});

test("a source needs a name, a full URL and a checked date", () => {
  const withSource = (source) =>
    slang({
      sources: [{ name: "D", url: "https://example.org", checked: "2026-01-31", ...source }],
    });
  assert.match(slangErrors(withSource({ name: "" })), /sources\[0\]\.name: must be non-empty/);
  assert.match(
    slangErrors(withSource({ url: "not a url" })),
    /sources\[0\]\.url: must be a full URL/,
  );
  for (const checked of ["13/12/2026", "2026-1-31", ""]) {
    assert.match(slangErrors(withSource({ checked })), /checked: must be a date like/, checked);
  }
});

test("review notes, if given, must not be blank, and native_speaker must be a boolean", () => {
  assert.match(
    slangErrors(slang({ review: { native_speaker: false, notes: "" } })),
    /review\.notes: must be non-empty text/,
  );
  assert.match(
    slangErrors(slang({ review: { native_speaker: "yes" } })),
    /review\.native_speaker: must be true or false/,
  );
});

test("caution, when given, must be text", () => {
  assert.match(slangErrors(slang({ caution: "" })), /caution: must be non-empty text/);
  assert.doesNotMatch(slangErrors(slang({ caution: "Vulgar in Honduras." })), /caution/);
});

test("see_also must be a list of slang ids", () => {
  assert.match(slangErrors(slang({ see_also: "other" })), /see_also: must be a list of slang ids/);
  assert.match(
    slangErrors(slang({ see_also: ["Other"] })),
    /see_also: must be a list of slang ids/,
  );
});

// --- Rules across files (loadContent) ----------------------------------------

const roots = [];
after(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

const LEVELS = [
  { id: "A1", name: "Beginner", summary: "S" },
  { id: "A2", name: "Elementary", summary: "S" },
];
const COUNTRIES = [
  { code: "MX", name: "Mexico", group: "North America", speech_lang: "es-MX" },
  { code: "ES", name: "Spain", group: "Europe", speech_lang: "es-ES" },
];

// Writes a content/ folder. `files` maps paths under content/ to values;
// a string value is written as is, so it can be invalid JSON.
function contentRoot(files, { levels = LEVELS, countries = COUNTRIES } = {}) {
  const root = mkdtempSync(join(tmpdir(), "se-content-"));
  roots.push(root);
  const all = { "levels.json": levels, "countries.json": countries, ...files };
  mkdirSync(join(root, "content", "lessons"), { recursive: true });
  mkdirSync(join(root, "content", "slang"), { recursive: true });
  for (const [path, value] of Object.entries(all)) {
    const full = join(root, "content", ...path.split("/"));
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, typeof value === "string" ? value : JSON.stringify(value));
  }
  return root;
}

const errorsFor = (files, options) => loadContent(contentRoot(files, options)).errors.join("\n");

test("a content folder with valid files loads with no errors", () => {
  const {
    errors,
    lessons,
    slang: entries,
  } = loadContent(contentRoot({ "lessons/a1/x.json": lesson(), "slang/x.json": slang() }));
  assert.deepEqual(errors, []);
  assert.equal(lessons.length, 1);
  assert.equal(entries.length, 1);
});

test("a file that is not valid JSON is reported by path", () => {
  const text = errorsFor({ "lessons/a1/broken.json": "{ not json" });
  assert.match(text, /lessons[\\/]a1[\\/]broken\.json: not valid JSON/);
});

test("two lessons with the same id are reported, even in different levels", () => {
  const text = errorsFor({
    "lessons/a1/x.json": lesson(),
    "lessons/a2/x.json": lesson({ level: "A2" }),
  });
  assert.match(text, /lesson id "x" is used twice/);
});

test("two lessons in one level with the same order are reported", () => {
  const text = errorsFor({
    "lessons/a1/x.json": lesson(),
    "lessons/a1/y.json": lesson({ id: "y" }),
  });
  assert.match(text, /two A1 lessons share order 1/);
});

test("the same order in different levels is allowed", () => {
  const text = errorsFor({
    "lessons/a1/x.json": lesson(),
    "lessons/a2/y.json": lesson({ id: "y", level: "A2" }),
  });
  assert.equal(text, "");
});

test("see_also must name an entry that exists", () => {
  const text = errorsFor({ "slang/x.json": slang({ see_also: ["missing"] }) });
  assert.match(text, /slang "x": see_also "missing" does not exist/);
});

test("levels.json ids must be CEFR levels", () => {
  const text = errorsFor({}, { levels: [{ id: "D1", name: "N", summary: "S" }] });
  assert.match(text, /levels\.json\[0\]\.id: must be a CEFR level like A1/);
});

test("countries.json codes must be two capital letters, each used once", () => {
  const bad = { ...COUNTRIES[0], code: "mex" };
  assert.match(errorsFor({}, { countries: [bad] }), /code: must be a two-letter ISO code/);
  const twice = [COUNTRIES[0], { ...COUNTRIES[1], code: "MX" }];
  assert.match(errorsFor({}, { countries: twice }), /a country code appears twice/);
});

test("lessons come out sorted by level, then by order", () => {
  const { lessons } = loadContent(
    contentRoot({
      "lessons/a2/c.json": lesson({ id: "c", level: "A2", order: 1 }),
      "lessons/a1/b.json": lesson({ id: "b", order: 2 }),
      "lessons/a1/a.json": lesson({ id: "a", order: 10 }),
      "lessons/a1/d.json": lesson({ id: "d", order: 1 }),
    }),
  );
  assert.deepEqual(
    lessons.map((l) => l.id),
    ["d", "b", "a", "c"],
  );
});

test("slang comes out in Spanish alphabetical order, with ñ after n", () => {
  const entry = (id, term) => [`slang/${id}.json`, slang({ id, term })];
  const { slang: entries } = loadContent(
    contentRoot(
      Object.fromEntries([
        entry("nono", "ñoño"),
        entry("nube", "nube"),
        entry("oso", "oso"),
        entry("abeja", "Ábeja"),
      ]),
    ),
  );
  assert.deepEqual(
    entries.map((s) => s.term),
    ["Ábeja", "nube", "ñoño", "oso"],
  );
});
