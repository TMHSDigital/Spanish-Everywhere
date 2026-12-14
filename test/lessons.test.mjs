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

test("A1 runs from greetings and numbers to verbs, articles, the café, likes and questions", () => {
  assert.deepEqual(
    lessons.filter((l) => l.level === "A1").map((l) => l.id),
    [
      "greetings",
      "numbers-0-10",
      "present-regular",
      "gender-articles",
      "cafe-ordering",
      "gustar",
      "question-words",
    ],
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
      // When the prompt starts with a subject ("Tú ___ (comer)"), the answer
      // must be that person's form; otherwise any form of the verb will do.
      // Prefer a table that has both the verb and that person.
      const subject = ex.prompt.split(/\s/)[0].toLocaleLowerCase("es");
      const personRow = (t) => t.rows.find((r) => r[0].split(/,\s*/).includes(subject));
      const withVerb = tables.filter((t) => t.headers.includes(verb));
      const table = withVerb.find(personRow) ?? withVerb[0];
      if (!table) continue;
      const column = table.headers.indexOf(verb);
      const row = personRow(table);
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

// The rule the forms-of-you lesson teaches: vos forms come from the
// infinitive, so the table can be checked against the rule itself.
const STRESS = { a: "á", e: "é", i: "í" };
const vosPresent = (inf) => `${inf.slice(0, -2)}${STRESS[inf.at(-2)]}s`;
const vosCommand = (inf) => `${inf.slice(0, -2)}${STRESS[inf.at(-2)]}`;

function tableByCaption(lesson, caption) {
  return lesson.sections.map((s) => s.table).find((t) => t?.caption === caption);
}
function formsFor(table, person) {
  const row = table.rows.find((r) => r[0] === person);
  return Object.fromEntries(table.headers.slice(1).map((verb, i) => [verb, row[i + 1]]));
}

test("A2 runs from ser and estar through the past tenses to comparisons", () => {
  const a2 = lessons.filter((l) => l.level === "A2").map((l) => l.id);
  assert.deepEqual(a2, [
    "ser-vs-estar",
    "preterite",
    "preterite-irregular",
    "present-perfect",
    "forms-of-you",
    "imperfect-preterite",
    "reflexive-routine",
    "por-para",
    "comparisons",
  ]);
});

test("its vos present forms follow the rule it teaches, with sos for ser", () => {
  const vos = formsFor(tableByCaption(byId("forms-of-you"), "Presente: tú y vos"), "vos");
  for (const [verb, form] of Object.entries(vos)) {
    assert.equal(form, verb === "ser" ? "sos" : vosPresent(verb), verb);
  }
});

test("its vos commands follow the rule it teaches", () => {
  const vos = formsFor(tableByCaption(byId("forms-of-you"), "Imperativo: tú y vos"), "vos");
  for (const [verb, form] of Object.entries(vos)) assert.equal(form, vosCommand(verb), verb);
});

test("its tú and plural forms match the present-tense lesson", () => {
  const regular = tableByCaption(byId("present-regular"), "Presente: verbos regulares");
  const lookup = (person, verb) =>
    regular.rows.find((r) => r[0] === person)[regular.headers.indexOf(verb)];
  const tu = formsFor(tableByCaption(byId("forms-of-you"), "Presente: tú y vos"), "tú");
  for (const verb of ["hablar", "comer", "vivir"]) assert.equal(tu[verb], lookup("tú", verb), verb);
  const plural = tableByCaption(byId("forms-of-you"), "Plural: vosotros y ustedes");
  for (const verb of ["hablar", "comer", "vivir"]) {
    assert.equal(formsFor(plural, "ustedes")[verb], lookup("ellos, ellas, ustedes", verb));
    assert.equal(formsFor(plural, "vosotros, vosotras")[verb], lookup("vosotros, vosotras", verb));
  }
});

// --- A2 rules ---------------------------------------------------------------

const PERSONS = [
  "yo",
  "tú",
  "él, ella, usted",
  "nosotros, nosotras",
  "vosotros, vosotras",
  "ellos, ellas, ustedes",
];
const IMPERFECT = {
  ar: ["aba", "abas", "aba", "ábamos", "abais", "aban"],
  er: ["ía", "ías", "ía", "íamos", "íais", "ían"],
  ir: ["ía", "ías", "ía", "íamos", "íais", "ían"],
};

test("the regular imperfect table follows -aba for -ar and -ía for -er and -ir", () => {
  const table = tableByCaption(byId("imperfect-preterite"), "Imperfecto: verbos regulares");
  for (const verb of ["hablar", "comer", "vivir"]) {
    const stem = verb.slice(0, -2);
    const endings = IMPERFECT[verb.slice(-2)];
    PERSONS.forEach((person, i) => {
      assert.equal(formsFor(table, person)[verb], stem + endings[i], `${verb}, ${person}`);
    });
  }
});

test("the reflexive table pairs the right pronoun with a regular -ar form", () => {
  const table = tableByCaption(byId("reflexive-routine"), "Presente: levantarse");
  const regular = tableByCaption(byId("present-regular"), "Presente: verbos regulares");
  const pronouns = ["me", "te", "se", "nos", "os", "se"];
  PERSONS.forEach((person, i) => {
    const hablar = formsFor(regular, person).hablar;
    const expected = `${pronouns[i]} ${hablar.replace(/^habl/, "levant")}`;
    assert.equal(formsFor(table, person).levantarse, expected, person);
  });
});

test("the comparisons lesson lists the four irregular comparatives", () => {
  const table = tableByCaption(byId("comparisons"), "Comparativos irregulares");
  assert.deepEqual(
    table.rows.map((r) => r[1]),
    ["mejor", "peor", "mayor", "menor"],
  );
});

// --- B1 rules ---------------------------------------------------------------

test("B1 runs from wishes to the future, pronouns and opinions", () => {
  assert.deepEqual(
    lessons.filter((l) => l.level === "B1").map((l) => l.id),
    ["subjunctive-wishes", "future-conditional", "object-pronouns", "opinions"],
  );
});

test("the regular future and conditional are the infinitive plus their endings", () => {
  const lesson = byId("future-conditional");
  const endings = {
    "Futuro: verbos regulares": ["é", "ás", "á", "emos", "éis", "án"],
    "Condicional: verbos regulares": ["ía", "ías", "ía", "íamos", "íais", "ían"],
  };
  for (const [caption, list] of Object.entries(endings)) {
    const table = tableByCaption(lesson, caption);
    for (const verb of ["hablar", "comer", "vivir"]) {
      PERSONS.forEach((person, i) => {
        assert.equal(
          formsFor(table, person)[verb],
          verb + list[i],
          `${caption}: ${verb}, ${person}`,
        );
      });
    }
  }
});

test("each irregular stem is shared by the future and the conditional", () => {
  const table = tableByCaption(byId("future-conditional"), "Raíces irregulares");
  for (const [verb, future, conditional] of table.rows) {
    assert.match(future, /é$/, verb);
    assert.equal(conditional, future.replace(/é$/, "ía"), verb);
    assert.notEqual(future, `${verb}é`, `${verb} is listed as irregular`);
  }
});

test("third-person object pronouns: lo and la direct, le indirect", () => {
  const table = tableByCaption(byId("object-pronouns"), "Pronombres de objeto");
  assert.deepEqual(formsFor(table, "él, ella, usted"), { directo: "lo, la", indirecto: "le" });
  assert.deepEqual(formsFor(table, "ellos, ellas, ustedes"), {
    directo: "los, las",
    indirecto: "les",
  });
});

test("in the opinions table, the doubting form always differs from the believing one", () => {
  const table = tableByCaption(byId("opinions"), "Creo que / No creo que");
  for (const [verb, believe, doubt] of table.rows) assert.notEqual(believe, doubt, verb);
  assert.deepEqual(table.rows.find((r) => r[0] === "ser").slice(1), ["es", "sea"]);
});

// --- B2 rules ---------------------------------------------------------------

test("B2 runs from si clauses to reported speech and se, then connectors and register", () => {
  assert.deepEqual(
    lessons.filter((l) => l.level === "B2").map((l) => l.id),
    ["si-clauses", "reported-speech", "se-passive-impersonal", "connectors", "register"],
  );
});

test("every reported sentence is introduced with dijo que", () => {
  const table = tableByCaption(byId("reported-speech"), "Estilo indirecto: los tiempos");
  for (const [direct, reported] of table.rows) {
    assert.match(direct, /^«.+»$/, direct);
    assert.match(reported, /^Dijo que /, reported);
  }
});

test("reported speech moves the future to the conditional and ir a to iba a", () => {
  const table = tableByCaption(byId("reported-speech"), "Estilo indirecto: los tiempos");
  const reportedOf = (direct) => table.rows.find((r) => r[0] === direct)[1];
  assert.match(reportedOf("«Llegaré mañana.»"), /llegaría al día siguiente/);
  assert.match(reportedOf("«Voy a salir.»"), /iba a salir/);
  assert.match(reportedOf("«Comí tarde.»"), /había comido/);
});

test("in the se passive table, the plural verb is the singular plus -n", () => {
  const table = tableByCaption(byId("se-passive-impersonal"), "Se pasiva");
  for (const [singular, plural] of table.rows) {
    const verb = (phrase) => phrase.split(" ")[1];
    assert.match(singular, /^se /);
    assert.equal(verb(plural), `${verb(singular)}n`, singular);
  }
});

// --- C1 and C2 ----------------------------------------------------------------

test("C1 and C2 hold only lessons at those levels", () => {
  // Connectors and register are B2 material (they moved there); the
  // nuance lesson is C1 and hearing regional pronunciation is C2.
  const ids = (level) => lessons.filter((l) => l.level === level).map((l) => l.id);
  assert.deepEqual(ids("C1"), ["idioms-and-nuance"]);
  assert.deepEqual(ids("C2"), ["pronunciation-by-region"]);
});

test("every formal word in the register table differs from the everyday one", () => {
  const table = tableByCaption(byId("register"), "Del habla a la escritura");
  for (const [spoken, formal] of table.rows) {
    assert.ok(!formal.split(/,\s*/).includes(spoken), spoken);
  }
  // The fill-in exercise's answer comes from this table.
  const fill = exercisesOf(byId("register")).find((e) => e.type === "text");
  const conseguir = table.rows.find((r) => r[0] === "conseguir")[1].split(/,\s*/);
  assert.ok(fill.answers.every((a) => conseguir.includes(a)));
});

test("the pronunciation table places each feature in the right region", () => {
  const table = tableByCaption(byId("pronunciation-by-region"), "Rasgos por región");
  const where = (feature) => table.rows.find((r) => r[0] === feature)[1];
  assert.match(where("seseo"), /América/);
  assert.match(where("distinción"), /España/);
  assert.match(where("sheísmo, zheísmo"), /Argentina y Uruguay/);
  assert.equal(new Set(table.rows.map((r) => r[0])).size, table.rows.length);
});
