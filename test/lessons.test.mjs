// Checks on the lessons themselves, beyond the format rules: the order of
// the A1 path, and that exercise answers agree with the lesson's own tables.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadContent } from "../scripts/lib/content.mjs";
import { checkAnswer } from "../site/lib.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const { lessons } = loadContent(root);
const byId = (id) => lessons.find((l) => l.id === id);
const exercisesOf = (lesson) => lesson.sections.flatMap((s) => s.exercises ?? []);
const cardsOf = (lesson) =>
  lesson.sections.flatMap((s) => [...(s.vocab ?? []), ...(s.examples ?? [])]);

test("A1 runs from greetings and numbers to verbs, articles and the café", () => {
  assert.deepEqual(
    lessons.filter((l) => l.level === "A1").map((l) => l.id),
    ["greetings", "numbers-0-10", "present-regular", "gender-articles", "cafe-ordering"],
  );
});

test("the core A1 lessons each give flashcards and a Check yourself section", () => {
  for (const id of ["present-regular", "gender-articles", "cafe-ordering"]) {
    const lesson = byId(id);
    assert.ok(cardsOf(lesson).length >= 15, `${id}: ${cardsOf(lesson).length} cards`);
    assert.ok(exercisesOf(lesson).length >= 4, `${id}: ${exercisesOf(lesson).length} exercises`);
  }
});

test("a fill-in exercise naming a verb in a lesson table expects the right form", () => {
  let checked = 0;
  let byPerson = 0;
  for (const lesson of lessons) {
    const tables = lesson.sections.map((s) => s.table).filter(Boolean);
    for (const ex of exercisesOf(lesson)) {
      const verb = ex.type === "text" ? ex.prompt.match(/\(([a-záéíóúñ]+)\)/)?.[1] : undefined;
      const table = tables.find((t) => t.headers.includes(verb));
      if (!table) continue;
      const column = table.headers.indexOf(verb);
      // When the prompt starts with a subject ("Tú ___ (comer)"), the answer
      // must be that person's form; otherwise any form of the verb will do.
      const subject = ex.prompt.split(/\s/)[0].toLocaleLowerCase("es");
      const row = table.rows.find((r) => r[0].split(/,\s*/).includes(subject));
      const allowed = row ? [row[column]] : table.rows.map((r) => r[column]);
      if (row) byPerson++;
      assert.ok(
        ex.answers.some((answer) => allowed.includes(answer)),
        `${lesson.id}: "${ex.prompt}" expects ${ex.answers.join(" or ")}, table has ${allowed.join(", ")}`,
      );
      checked++;
    }
  }
  assert.ok(checked >= 4, `only ${checked} exercises could be checked against a table`);
  assert.ok(byPerson >= 3, `only ${byPerson} exercises could be checked by person`);
});

test("every typed answer a lesson lists is accepted as right", () => {
  for (const lesson of lessons) {
    for (const ex of exercisesOf(lesson).filter((e) => e.type === "text")) {
      for (const answer of ex.answers) {
        assert.equal(checkAnswer(answer, ex.answers), "right", `${lesson.id}: ${answer}`);
      }
    }
  }
});
