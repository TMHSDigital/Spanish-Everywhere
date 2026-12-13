// With storage turned off in the browser, the site works as before and
// simply remembers nothing.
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
  page = installPage(data, { storage: "blocked" });
  await import("../site/app.js");
  await page.ready();
});

const buttonNamed = (label) =>
  page.main
    .querySelectorAll("button")
    .find((b) => b.textContent === label && !b.closest("[hidden]"));

test("a deck can be finished, with its summary, when storage is blocked", () => {
  page.go("#/practice/numbers-0-10");
  page.main.querySelector("#practice-shuffle").click();
  while (buttonNamed("Show answer")) {
    buttonNamed("Show answer").click();
    buttonNamed("Again").click();
    if (page.main.querySelectorAll("p.muted").at(-1).textContent.includes("to repeat)")) {
      // Each card comes back once; finish the repeats as Got it.
      while (buttonNamed("Show answer")) {
        buttonNamed("Show answer").click();
        buttonNamed("Got it").click();
      }
    }
  }
  assert.equal(page.main.querySelector(".summary").hidden, false);
});

test("nothing is marked or offered for review when storage is blocked", () => {
  page.go("#/level/A1");
  assert.doesNotMatch(page.main.textContent, /Practised/);
  page.go("#/levels");
  assert.equal(page.main.querySelector('a[href="#/review"]'), null);
  page.go("#/about");
  assert.match(page.main.textContent, /Remembered now: 0 practised lessons, 0 words to review\./);
  assert.equal(buttonNamed("Forget my progress").disabled, true);
});
