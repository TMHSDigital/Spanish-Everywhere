// Remembering progress in the real app: practised lessons, the review deck,
// and forgetting, with an in-memory localStorage.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadContent } from "../scripts/lib/content.mjs";
import { PROGRESS_KEY } from "../site/lib.js";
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

const $ = (selector) => page.main.querySelector(selector);
const buttonNamed = (label) =>
  page.main
    .querySelectorAll("button")
    .find((b) => b.textContent === label && !b.closest("[hidden]"));
const front = () => $(".flash-front").textContent;

// Play the current deck to the end in order, marking Again on the cards
// whose Spanish is listed in `miss`.
function playDeck(miss = []) {
  $("#practice-shuffle").click();
  const left = [...miss];
  while (buttonNamed("Show answer")) {
    const current = front();
    const again = left.includes(current);
    buttonNamed("Show answer").click();
    buttonNamed(again ? "Again" : "Got it").click();
    // Miss each listed card once; when it comes back, get it right.
    if (again) left.splice(left.indexOf(current), 1);
  }
}
const practisedOnLevelPage = (level) => {
  page.go(`#/level/${level}`);
  return page.main
    .querySelectorAll("ol.lessons li")
    .filter((li) => li.textContent.includes("Practised"))
    .map((li) => li.querySelector("a").getAttribute("href"));
};
const reviewButton = () => {
  page.go("#/levels");
  return page.main.querySelector('a[href="#/review"]');
};

test("before any practice, nothing is marked and there is nothing to review", () => {
  page.storage.removeItem(PROGRESS_KEY);
  assert.deepEqual(practisedOnLevelPage("A1"), []);
  assert.equal(reviewButton(), null);
  page.go("#/review");
  assert.match(page.main.textContent, /Nothing to review yet/);
});

test("finishing a lesson's deck marks it as practised on its level page", () => {
  page.storage.removeItem(PROGRESS_KEY);
  page.go("#/practice/numbers-0-10");
  playDeck();
  assert.deepEqual(practisedOnLevelPage("A1"), ["#/lesson/numbers-0-10"]);
});

test("leaving a deck before the end marks nothing", () => {
  page.storage.removeItem(PROGRESS_KEY);
  page.go("#/practice/greetings");
  $("#practice-shuffle").click();
  buttonNamed("Show answer").click();
  buttonNamed("Got it").click();
  page.go("#/levels");
  assert.deepEqual(practisedOnLevelPage("A1"), []);
});

test("words marked Again wait in the review deck until they are got right", () => {
  page.storage.removeItem(PROGRESS_KEY);
  page.go("#/practice/numbers-0-10");
  playDeck(["cero", "cinco"]);
  assert.equal(reviewButton().textContent, "Words to review (2)");

  page.go("#/review");
  assert.equal(page.main.querySelector("h1").textContent, "Words to review");
  $("#practice-shuffle").click();
  const cards = [];
  while (buttonNamed("Show answer")) {
    cards.push(front());
    buttonNamed("Show answer").click();
    buttonNamed(cards.length === 1 ? "Got it" : "Again").click();
    if (cards.length > 2) break;
  }
  assert.deepEqual(cards.slice(0, 2).sort(), ["cero", "cinco"]);
  while (buttonNamed("Show answer")) {
    buttonNamed("Show answer").click();
    buttonNamed("Got it").click();
  }
  // One was right the first time; the other was missed again, so it stays.
  assert.equal(reviewButton().textContent, "Words to review (1)");
});

test("the About page says what is stored, and forgetting clears it", () => {
  page.storage.removeItem(PROGRESS_KEY);
  page.go("#/practice/numbers-0-10");
  playDeck(["cero"]);
  page.go("#/about");
  assert.match(page.main.textContent, /kept only in this browser and are never sent anywhere/);
  assert.match(page.main.textContent, /Remembered now: 1 practised lesson, 1 word to review\./);
  const forget = buttonNamed("Forget my progress");
  assert.equal(forget.disabled, false);
  forget.click();
  assert.equal(page.storage.getItem(PROGRESS_KEY), null);
  assert.match(page.main.textContent, /Your progress has been forgotten\./);
  assert.equal(forget.disabled, true);
  assert.deepEqual(practisedOnLevelPage("A1"), []);
  assert.equal(reviewButton(), null);
});

test("with nothing remembered, the forget button is disabled", () => {
  page.storage.removeItem(PROGRESS_KEY);
  page.go("#/about");
  assert.equal(buttonNamed("Forget my progress").disabled, true);
  assert.match(page.main.textContent, /Remembered now: 0 practised lessons, 0 words to review\./);
});
