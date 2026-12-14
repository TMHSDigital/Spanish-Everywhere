// Runs the real site/app.js against a stand-in DOM (test/helpers/fake-dom.mjs)
// and the repository's real content, then checks what a visitor would see.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadContent } from "../scripts/lib/content.mjs";
import { installPage } from "./helpers/fake-dom.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const { errors, ...data } = loadContent(root);
let page;

before(async () => {
  assert.deepEqual(errors, []);
  page = installPage(data);
  await import("../site/app.js");
  await page.ready();
});

const $ = (selector) => page.document.querySelector(selector);
const $$ = (selector) => page.document.querySelectorAll(selector);
const h1 = () => $("main h1");
const buttonNamed = (label, scope = page.main) =>
  scope.querySelectorAll("button").find((b) => b.textContent === label && !b.closest("[hidden]"));

// Every page a visitor can reach from the menus and lists.
function allRoutes() {
  return [
    "#/",
    "#/levels",
    "#/slang",
    "#/about",
    ...data.levels.map((l) => `#/level/${l.id}`),
    ...data.lessons.flatMap((l) => [`#/lesson/${l.id}`, `#/practice/${l.id}`]),
    ...data.countries.map((c) => `#/slang/${c.code}`),
    ...data.slang.map((s) => `#/word/${s.id}`),
  ];
}

test("the start page loads the data and renders", () => {
  page.go("#/");
  assert.equal(h1().textContent, "Learn Spanish, everywhere it is spoken");
  assert.match(page.main.textContent, new RegExp(`${data.lessons.length} lessons so far`));
});

test("no page shows null, undefined or an [object ...] where content should be", () => {
  for (const hash of allRoutes()) {
    page.go(hash);
    const text = page.main.textContent;
    assert.doesNotMatch(text, /\bnull\b|\bundefined\b|\[object /, `${hash}: ${text.slice(0, 120)}`);
  }
});

test("a slang card links each country it is used in, separated by commas (#13)", () => {
  const entry = data.slang.find((s) => s.countries.length > 1);
  page.go(`#/word/${entry.id}`);
  const where = $("main p.where");
  const links = where.querySelectorAll("a");
  assert.equal(links.length, entry.countries.length);
  assert.deepEqual(
    links.map((a) => a.getAttribute("href")),
    entry.countries.map((code) => `#/slang/${code}`),
  );
  const names = entry.countries.map((code) => data.countries.find((c) => c.code === code).name);
  assert.equal(where.textContent, `Used in: ${names.join(", ")}`);
});

test("a slang card links its sources", () => {
  const entry = data.slang[0];
  page.go(`#/word/${entry.id}`);
  const links = $("main p.sources").querySelectorAll("a");
  assert.deepEqual(
    links.map((a) => a.getAttribute("href")),
    entry.sources.map((s) => s.url),
  );
});

test("unknown and malformed pages show Page not found", () => {
  for (const hash of ["#/nowhere", "#/constructor", "#/__proto__", "#/lesson/%E0", "#/word/none"]) {
    page.go(hash);
    assert.equal(h1().textContent, "Page not found", hash);
  }
});

test("the menu marks the current section, including on a slang entry's page", () => {
  const current = () => $$("[aria-current=page]").map((a) => a.dataset.nav);
  page.go("#/levels");
  assert.deepEqual(current(), ["levels"]);
  page.go(`#/lesson/${data.lessons[0].id}`);
  assert.deepEqual(current(), ["levels"]);
  page.go(`#/word/${data.slang[0].id}`);
  assert.deepEqual(current(), ["slang"]);
  page.go("#/about");
  assert.deepEqual(current(), ["about"]);
});

test("page titles use the heading text without button labels", () => {
  page.go("#/word/guagua-bus");
  assert.equal(page.document.title, "guagua | Spanish Everywhere");
  page.go("#/");
  assert.equal(page.document.title, "Spanish Everywhere");
});

test("after navigating, focus moves to the new page's heading", () => {
  page.go("#/levels");
  page.go("#/about");
  assert.equal(page.document.activeElement, h1());
  assert.equal(h1().textContent, "About");
});

test("the skip link keeps the current page and puts its address back", () => {
  page.go("#/about");
  page.go("#main");
  assert.equal(h1().textContent, "About");
  assert.equal(page.location.hash, "#/about");
  assert.equal(page.document.activeElement, page.main);
});

// --- Exercises ---------------------------------------------------------------

function exerciseForms() {
  page.go("#/lesson/connectors");
  return page.main.querySelectorAll("form.exercise");
}
const feedback = (form) => form.querySelector(".feedback").textContent;

test("checking an exercise with no answer asks for one", () => {
  const [choice, , , text] = exerciseForms();
  choice.requestSubmit();
  assert.equal(feedback(choice), "Pick an answer first.");
  text.requestSubmit();
  assert.equal(feedback(text), "Type an answer first.");
});

test("a wrong choice shows the right answer; the right one says Correct", () => {
  const [choice] = exerciseForms();
  choice.querySelector("input[value=0]").click();
  buttonNamed("Check", choice).click();
  assert.equal(feedback(choice), "Not quite. The answer is sin embargo.");
  choice.querySelector("input[value=1]").click();
  buttonNamed("Check", choice).click();
  assert.equal(feedback(choice), "Correct.");
});

test("an explanation is shown after checking, when the exercise has one", () => {
  const [, , choice] = exerciseForms();
  choice.querySelector("input[value=1]").click();
  choice.requestSubmit();
  assert.match(feedback(choice), /^Correct\. The rain is only a possibility/);
});

test("a typed answer is accepted regardless of case and end punctuation", () => {
  const [, , , text] = exerciseForms();
  text.querySelector("input[type=text]").value = " Embargo. ";
  text.requestSubmit();
  assert.equal(feedback(text), "Correct.");
});

test("a typed answer that is right apart from accents is flagged, not accepted", () => {
  page.go("#/lesson/preterite");
  const text = page.main
    .querySelectorAll("form.exercise")
    .find((f) => f.querySelector("legend").textContent.includes("(hablar)"));
  text.querySelector("input[type=text]").value = "hablo";
  text.requestSubmit();
  assert.match(feedback(text), /^Almost: check the accents\. The answer is habló\./);
});

// --- Flashcards --------------------------------------------------------------

function practiceInOrder(id) {
  page.go(`#/practice/${id}`);
  $("#practice-shuffle").click(); // shuffle is on by default; turn it off
  return data.lessons
    .find((l) => l.id === id)
    .sections.flatMap((s) => [...(s.vocab ?? []), ...(s.examples ?? [])]);
}
const counter = () => page.main.querySelectorAll("p.muted").at(-1).textContent;
const front = () => $("main .flash-front").textContent;

test("practice starts shuffled, and in order once shuffle is off", () => {
  page.go("#/practice/numbers-0-10");
  assert.equal($("#practice-shuffle").checked, true);
  const cards = practiceInOrder("numbers-0-10");
  assert.equal(front(), cards[0].es);
  assert.equal(counter(), `Card 1 of ${cards.length}`);
});

test("Show answer reveals the English and offers Got it and Again", () => {
  const cards = practiceInOrder("numbers-0-10");
  assert.equal(buttonNamed("Got it"), undefined);
  buttonNamed("Show answer").click();
  assert.equal($("main .flash-back").textContent, cards[0].en);
  assert.ok(buttonNamed("Got it") && buttonNamed("Again"));
  assert.equal(page.document.activeElement, buttonNamed("Got it"));
});

test("Again brings a card back before the end; Previous goes back one", () => {
  const cards = practiceInOrder("numbers-0-10");
  assert.equal(buttonNamed("Previous").disabled, true);
  buttonNamed("Show answer").click();
  buttonNamed("Again").click();
  assert.equal(counter(), `Card 2 of ${cards.length + 1} (1 to repeat)`);
  buttonNamed("Previous").click();
  assert.equal(front(), cards[0].es);
});

test("the summary counts first-time answers and lists the missed words", () => {
  const cards = practiceInOrder("numbers-0-10");
  buttonNamed("Show answer").click();
  buttonNamed("Again").click();
  while (buttonNamed("Show answer")) {
    buttonNamed("Show answer").click();
    buttonNamed("Got it").click();
  }
  const summary = $("main .summary");
  assert.equal(summary.hidden, false);
  assert.match(summary.textContent, new RegExp(`${cards.length - 1} of ${cards.length} right`));
  assert.deepEqual(
    summary.querySelectorAll("li span[lang=es]").map((s) => s.textContent),
    [cards[0].es],
  );
  buttonNamed("Practise these again", summary).click();
  assert.equal(counter(), "Card 1 of 1");
  assert.equal(front(), cards[0].es);
});

test("a perfect round shows no missed list and no retry button", () => {
  practiceInOrder("numbers-0-10");
  while (buttonNamed("Show answer")) {
    buttonNamed("Show answer").click();
    buttonNamed("Got it").click();
  }
  const summary = $("main .summary");
  assert.equal(summary.querySelector("ul"), null);
  assert.equal(buttonNamed("Practise these again", summary), undefined);
  assert.doesNotMatch(summary.textContent, /null|undefined/);
});

test("English first swaps the sides and their languages", () => {
  const cards = practiceInOrder("numbers-0-10");
  $("#practice-english").click();
  assert.equal(front(), cards[0].en);
  assert.equal($("main .flash-front").lang, "en");
  buttonNamed("Show answer").click();
  assert.equal($("main .flash-back").textContent, cards[0].es);
  assert.equal($("main .flash-back").lang, "es");
});

// --- Slang search ------------------------------------------------------------

test("slang search finds entries by their example sentences, in both languages", () => {
  page.go("#/slang");
  const search = $("#slang-search");
  const terms = () =>
    page.main.querySelectorAll(".slang h2 span[lang=es]").map((s) => s.textContent);
  // Every entry whose examples mention the word is found, and only those.
  for (const query of ["concierto", "concert"]) {
    search.value = query;
    search.dispatch("input");
    const expected = data.slang
      .filter((e) => e.examples.some((ex) => `${ex.es} ${ex.en}`.toLowerCase().includes(query)))
      .map((e) => e.term);
    assert.ok(expected.includes("chido, chida"), "chido's examples mention a concert");
    assert.deepEqual(terms().sort(), expected.sort(), query);
  }
});

// --- Listen ------------------------------------------------------------------

test("Listen on a slang entry says its first form in the voice of its first country", () => {
  const entry = data.slang.find((s) => s.term.includes(","));
  const lang = data.countries.find((c) => c.code === entry.countries[0]).speech_lang;
  page.go(`#/word/${entry.id}`);
  page.spoken.length = 0;
  buttonNamed("Listen").click();
  assert.deepEqual(page.spoken, [{ text: entry.term.split(",")[0], lang }]);
});

test("with English first, Listen stays hidden until the Spanish side shows", () => {
  const cards = practiceInOrder("numbers-0-10");
  assert.ok(buttonNamed("Listen"), "Listen is offered when Spanish is on the front");
  $("#practice-english").click();
  assert.equal(buttonNamed("Listen"), undefined);
  buttonNamed("Show answer").click();
  page.spoken.length = 0;
  buttonNamed("Listen").click();
  assert.equal(page.spoken[0].text, cards[0].es);
});

test("every exercise in every lesson says Correct for its own answer", () => {
  for (const lesson of data.lessons) {
    const exercises = lesson.sections.flatMap((s) => s.exercises ?? []);
    if (exercises.length === 0) continue;
    page.go(`#/lesson/${lesson.id}`);
    const forms = page.main.querySelectorAll("form.exercise");
    assert.equal(forms.length, exercises.length, lesson.id);
    exercises.forEach((ex, i) => {
      if (ex.type === "choice") forms[i].querySelector(`input[value=${ex.answer}]`).click();
      else forms[i].querySelector("input[type=text]").value = ex.answers[0];
      forms[i].requestSubmit();
      const text = forms[i].querySelector(".feedback").textContent;
      assert.match(text, /^Correct\./, `${lesson.id} #${i + 1} "${ex.prompt}": ${text}`);
    });
  }
});

test("the gender table marks its English row labels as English", () => {
  page.go("#/lesson/gender-articles");
  const table = $("main table.forms");
  const firstRow = table.querySelector("tbody tr");
  assert.deepEqual(
    firstRow.children.map((cell) => `${cell.textContent}/${cell.lang}`),
    ["the (one)/en", "el libro/es", "la casa/es"],
  );
});

test("the Chile page lists the Chilean entries, including the new ones", () => {
  page.go("#/slang/CL");
  const terms = page.main.querySelectorAll(".slang h2 span[lang=es]").map((s) => s.textContent);
  for (const term of ["fome", "luca", "pata"]) assert.ok(terms.includes(term), term);
  assert.equal(h1().textContent, "Words from Chile");
});

test("each slang card links to a prefilled correction form", () => {
  const entry = data.slang.find((s) => s.id === "fome");
  page.go(`#/word/${entry.id}`);
  const link = $("main p.review-link a");
  const url = new URL(link.getAttribute("href"));
  assert.equal(url.searchParams.get("template"), "correction.yml");
  assert.match(url.searchParams.get("where"), /#\/word\/fome\)$/);
  assert.equal(link.textContent, "Is this right where you're from? Tell us");
  assert.equal(link.getAttribute("target"), "_blank");
  // The list keeps each card short; every card links to its own page,
  // where the correction form is.
  page.go("#/slang");
  assert.deepEqual(
    page.main.querySelectorAll(".slang h2 a").map((a) => a.getAttribute("href")),
    data.slang.map((s) => `#/word/${s.id}`),
  );
});

// --- Practising a whole level -------------------------------------------------

function levelDeck(levelId) {
  const seen = new Set();
  const all = data.lessons
    .filter((l) => l.level === levelId)
    .flatMap((l) => l.sections.flatMap((s) => [...(s.vocab ?? []), ...(s.examples ?? [])]));
  return all.filter((c) => {
    const key = `${c.es}|${c.en}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

test("each level page offers to practise all its words, with the count", () => {
  for (const { id } of data.levels) {
    page.go(`#/level/${id}`);
    const link = page.main
      .querySelectorAll("a.button")
      .find((a) => a.getAttribute("href") === `#/practice-level/${id}`);
    assert.ok(link, id);
    assert.equal(link.textContent, `Practise all ${id} words (${levelDeck(id).length})`);
  }
});

test("the level deck holds every word from the level's lessons once, in lesson order", () => {
  const cards = levelDeck("A1");
  page.go("#/practice-level/A1");
  assert.equal(h1().textContent, "Practice: all A1 words");
  $("#practice-shuffle").click(); // in order
  assert.equal(counter(), `Card 1 of ${cards.length}`);
  const seen = [];
  while (buttonNamed("Show answer")) {
    seen.push(front());
    buttonNamed("Show answer").click();
    buttonNamed("Got it").click();
  }
  assert.deepEqual(
    seen,
    cards.map((c) => c.es),
  );
  const cafe = data.lessons.find((l) => l.id === "cafe-ordering");
  assert.ok(seen.includes(cafe.sections[0].vocab[0].es), "includes the café lesson");
});

test("the level deck links back to its level and keeps Lessons current in the menu", () => {
  page.go("#/practice-level/B1");
  const crumbs = $("main p.crumbs")
    .querySelectorAll("a")
    .map((a) => a.getAttribute("href"));
  assert.deepEqual(crumbs, ["#/levels", "#/level/B1"]);
  assert.deepEqual(
    $$("[aria-current=page]").map((a) => a.dataset.nav),
    ["levels"],
  );
});

test("an unknown level has no deck", () => {
  page.go("#/practice-level/Z9");
  assert.equal(h1().textContent, "Page not found");
});
