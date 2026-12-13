import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadContent, validateLesson, validateSlang } from "../scripts/lib/content.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

const goodSlang = () => ({
  id: "chido",
  term: "chido",
  meaning_en: "Cool.",
  countries: ["MX"],
  register: "informal",
  examples: [{ es: "¡Qué chido!", en: "How cool!" }],
  sources: [{ name: "A dictionary", url: "https://example.org/chido", checked: "2026-01-01" }],
  review: { native_speaker: false },
});

const slangErrors = (entry) => {
  const errors = [];
  validateSlang(entry, { where: "x", countryCodes: ["MX", "ES"], fileId: "chido" }, errors);
  return errors;
};

test("the repository's content passes every check", () => {
  const { errors, lessons, slang } = loadContent(root);
  assert.deepEqual(errors, []);
  assert.ok(lessons.length > 0);
  assert.ok(slang.length > 0);
});

test("a complete slang entry is accepted", () => {
  assert.deepEqual(slangErrors(goodSlang()), []);
});

test("slang without a source is rejected", () => {
  const entry = goodSlang();
  entry.sources = [];
  assert.match(slangErrors(entry).join("\n"), /published source/);
});

test("slang sources must use https", () => {
  const entry = goodSlang();
  entry.sources[0].url = "http://example.org/chido";
  assert.match(slangErrors(entry).join("\n"), /https/);
});

test("slang must name known countries", () => {
  const entry = goodSlang();
  entry.countries = ["XX"];
  assert.match(slangErrors(entry).join("\n"), /"XX" is not in/);
});

test("slang needs an example and a review flag", () => {
  const entry = goodSlang();
  entry.examples = [];
  entry.review = {};
  const text = slangErrors(entry).join("\n");
  assert.match(text, /examples: needs at least 1/);
  assert.match(text, /native_speaker/);
});

test("unknown fields are reported, so typos do not slip through", () => {
  const entry = goodSlang();
  entry.meaning = "typo";
  assert.match(slangErrors(entry).join("\n"), /unknown field "meaning"/);
});

test("the id must match the file name", () => {
  const entry = goodSlang();
  entry.id = "chida";
  assert.match(slangErrors(entry).join("\n"), /must match the file name/);
});

test("a lesson must sit in the folder for its level", () => {
  const errors = [];
  validateLesson(
    {
      id: "greetings",
      level: "A2",
      order: 1,
      title: "Greetings",
      summary: "Hello.",
      sections: [{ heading: "Hi", vocab: [{ es: "hola", en: "hello" }] }],
    },
    { where: "x", levelIds: ["A1", "A2"], folderLevel: "A1", fileId: "greetings" },
    errors,
  );
  assert.match(errors.join("\n"), /must match its folder/);
});

test("a lesson section needs some content", () => {
  const errors = [];
  validateLesson(
    { id: "a", level: "A1", order: 1, title: "A", summary: "A", sections: [{ heading: "Empty" }] },
    { where: "x", levelIds: ["A1"] },
    errors,
  );
  assert.match(errors.join("\n"), /needs body, vocab, examples, table or exercises/);
});

const tableErrors = (table) => {
  const errors = [];
  validateLesson(
    {
      id: "a",
      level: "A1",
      order: 1,
      title: "A",
      summary: "A",
      sections: [{ heading: "T", table }],
    },
    { where: "x", levelIds: ["A1"] },
    errors,
  );
  return errors.join("\n");
};

test("a well-formed table is accepted, with an empty corner header", () => {
  const table = {
    caption: "Presente",
    headers: ["", "hablar", "comer"],
    rows: [
      ["yo", "hablo", "como"],
      ["tú", "hablas", "comes"],
    ],
  };
  assert.equal(tableErrors(table), "");
  assert.equal(tableErrors({ ...table, english_columns: [2] }), "");
});

test("a table row must have one cell per header", () => {
  assert.match(
    tableErrors({ headers: ["", "hablar"], rows: [["yo", "hablo", "extra"]] }),
    /rows\[0\]: must have 2 cells/,
  );
  assert.match(tableErrors({ headers: ["", "hablar"], rows: [["yo", ""]] }), /non-empty text/);
});

test("table headers and english_columns are checked", () => {
  assert.match(tableErrors({ headers: ["solo"], rows: [["x"]] }), /at least 2 column names/);
  assert.match(
    tableErrors({ headers: ["a", ""], rows: [["x", "y"]] }),
    /only the first may be empty/,
  );
  assert.match(
    tableErrors({ headers: ["a", "b"], rows: [["x", "y"]], english_columns: [2] }),
    /english_columns/,
  );
});

const exerciseErrors = (exercises) => {
  const errors = [];
  validateLesson(
    {
      id: "a",
      level: "A1",
      order: 1,
      title: "A",
      summary: "A",
      sections: [{ heading: "Check yourself", exercises }],
    },
    { where: "x", levelIds: ["A1"] },
    errors,
  );
  return errors.join("\n");
};

test("well-formed choice and text exercises are accepted", () => {
  assert.equal(
    exerciseErrors([
      { type: "choice", prompt: "¿Ser o estar?", options: ["es", "está"], answer: 1 },
      { type: "text", prompt: "Ojalá ___ (hacer) sol.", answers: ["haga"], explanation: "Ojalá." },
    ]),
    "",
  );
});

test("exercise answers must point at a real option", () => {
  assert.match(
    exerciseErrors([{ type: "choice", prompt: "P", options: ["a", "b"], answer: 2 }]),
    /answer: must be the number of the right option/,
  );
  assert.match(
    exerciseErrors([{ type: "choice", prompt: "P", options: ["a", "a"], answer: 0 }]),
    /at least 2 different options/,
  );
  assert.match(exerciseErrors([{ type: "text", prompt: "P", answers: [] }]), /accepted answer/);
});

test("exercise types and fields are checked", () => {
  assert.match(exerciseErrors([{ type: "essay", prompt: "P" }]), /"choice" or "text"/);
  assert.match(
    exerciseErrors([{ type: "text", prompt: "P", answers: ["x"], answer: 0 }]),
    /unknown field "answer"/,
  );
  assert.match(exerciseErrors([]), /at least one exercise/);
});
