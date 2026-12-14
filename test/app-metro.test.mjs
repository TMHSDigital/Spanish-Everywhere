// The Metro Line pages: the start page's next stop, a lesson's place on its
// line, keyboard shortcuts in a deck, and picking up an unfinished deck.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadContent } from "../scripts/lib/content.mjs";
import { DECK_KEY } from "../site/lib.js";
import { installPage, MemoryStorage } from "./helpers/fake-dom.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const { errors, ...data } = loadContent(root);
let page;

before(async () => {
  assert.deepEqual(errors, []);
  page = installPage(data, { session: new MemoryStorage() });
  await import("../site/app.js");
  await page.ready();
});

const $ = (selector) => page.main.querySelector(selector);
const buttonNamed = (label) =>
  page.main
    .querySelectorAll("button")
    .find((b) => b.textContent === label && !b.closest("[hidden]"));
const counter = () => page.main.querySelectorAll("p.muted").at(-1).textContent;
const first = data.lessons[0];

test("the start page draws every level as a line, one stop per lesson", () => {
  page.go("#/");
  const rows = page.main.querySelectorAll(".network .net-row");
  assert.equal(rows.length, data.levels.length);
  for (const [i, level] of data.levels.entries()) {
    const stops = rows[i].querySelectorAll("a.stop").map((a) => a.getAttribute("href"));
    assert.deepEqual(
      stops,
      data.lessons.filter((l) => l.level === level.id).map((l) => `#/lesson/${l.id}`),
      level.id,
    );
  }
});

test("before any practice, the start page offers the first lesson", () => {
  page.go("#/");
  const next = $(".next");
  assert.match(next.textContent, /Start here/);
  assert.equal(next.querySelector("a.button").getAttribute("href"), `#/lesson/${first.id}`);
  assert.equal($(".network a.stop[aria-current]").getAttribute("href"), `#/lesson/${first.id}`);
});

test("a lesson shows its stop on the line and links on to the next lesson", () => {
  const second = data.lessons[1];
  page.go(`#/lesson/${second.id}`);
  const siblings = data.lessons.filter((l) => l.level === second.level);
  assert.match($(".where-on-line").textContent, new RegExp(`Stop 2 of ${siblings.length}`));
  assert.equal(
    $(".lesson-head a.stop[aria-current]").getAttribute("href"),
    `#/lesson/${second.id}`,
  );
  const next = page.main
    .querySelectorAll("a.button")
    .find((a) => a.textContent.startsWith("Next stop:"));
  assert.equal(next.getAttribute("href"), `#/lesson/${data.lessons[2].id}`);
});

test("in a deck, Space shows the answer, 1 is Got it, 2 is Again", () => {
  page.go("#/practice/numbers-0-10");
  $("#practice-shuffle").click();
  assert.ok(buttonNamed("Show answer"));
  assert.equal(page.key(" ").defaultPrevented, true);
  assert.ok(buttonNamed("Got it"), "Space revealed the answer");
  page.key("1");
  assert.match(counter(), /^Card 2 of/);
  page.key(" ");
  page.key("2");
  assert.match(counter(), /\(1 to repeat\)/);
  page.key("ArrowLeft");
  assert.match(counter(), /^Card 2 of/);
});

test("keys typed into a field are left alone, and only a deck has shortcuts", () => {
  page.go("#/practice/numbers-0-10");
  const input = page.document.createElement("input");
  assert.equal(page.key(" ", input).defaultPrevented, false);
  assert.ok(buttonNamed("Show answer"));
  page.go("#/");
  assert.equal(page.key(" ").defaultPrevented, false, "no deck on screen, no shortcut");
});

test("leaving a deck half way and coming back picks it up again", () => {
  page.session.removeItem(DECK_KEY);
  page.go("#/practice/greetings");
  $("#practice-shuffle").click();
  buttonNamed("Show answer").click();
  buttonNamed("Got it").click();
  buttonNamed("Show answer").click();
  buttonNamed("Got it").click();
  assert.match(counter(), /^Card 3 of/);
  page.go("#/");
  page.go("#/practice/greetings");
  assert.match(counter(), /^Card 3 of/);
  assert.match(page.main.textContent, /Picked up where you left off/);
  buttonNamed("Start over").click();
  assert.match(counter(), /^Card 1 of/);
});

test("a finished deck is not picked up again, and offers the next stop", () => {
  page.session.removeItem(DECK_KEY);
  page.go(`#/practice/${first.id}`);
  while (buttonNamed("Show answer")) {
    buttonNamed("Show answer").click();
    buttonNamed("Got it").click();
  }
  assert.equal(page.session.getItem(DECK_KEY), null);
  const next = $(".summary")
    .querySelectorAll("a.button")
    .find((a) => a.textContent.startsWith("Next stop:"));
  assert.equal(next.getAttribute("href"), `#/lesson/${data.lessons[1].id}`);
  page.go("#/");
  assert.match($(".next").textContent, /Next stop/);
  assert.equal($(".next a.button").getAttribute("href"), `#/lesson/${data.lessons[1].id}`);
});

test("each exercise section keeps a running count of right answers", () => {
  page.go("#/lesson/connectors");
  const form = page.main.querySelectorAll("form.exercise")[0];
  const tally = form.closest("section").querySelector("p.tally");
  assert.equal(tally.textContent, "");
  form.querySelector("input[value=1]").click();
  form.requestSubmit();
  assert.match(tally.textContent, /^1 of \d+ right so far\.$/);
});

test("an answer that ends in a full stop is not given a second one", () => {
  page.go("#/lesson/cafe-ordering");
  const form = page.main.querySelectorAll("form.exercise")[0];
  form.querySelector("input[value=1]").click();
  form.requestSubmit();
  assert.match(
    form.querySelector(".feedback").textContent,
    /The answer is La cuenta, por favor\.( |$)/,
  );
});

test("a word with a vulgar meaning somewhere says so, in the list and on its page", () => {
  const entry = data.slang.find((s) => s.caution);
  assert.ok(entry, "at least one entry has a caution");
  page.go("#/slang");
  const card = page.main.querySelector(`#slang-${entry.id}`);
  assert.match(card.textContent, /Vulgar meaning somewhere/);
  page.go(`#/word/${entry.id}`);
  assert.equal($("p.caution").textContent, `Take care: ${entry.caution}`);
});

test("lessons read aloud in Spain's accent until the learner picks another", () => {
  page.go("#/lesson/greetings");
  page.main.querySelector("button.listen").click();
  assert.equal(page.spoken.at(-1).lang, "es-ES");
  const select = $("#voice-accent");
  select.value = "es-MX";
  select.dispatch("change");
  page.main.querySelector("button.listen").click();
  assert.equal(page.spoken.at(-1).lang, "es-MX");
  page.go("#/lesson/greetings");
  assert.equal($("#voice-accent").value, "es-MX", "the choice is remembered");
  page.main.querySelector("button.listen").click();
  assert.equal(page.spoken.at(-1).lang, "es-MX");
});
