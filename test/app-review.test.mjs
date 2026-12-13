// A reviewed slang entry asks for mistakes instead of a review. The real
// content has no reviewed entries yet, so this marks one as reviewed.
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
  const chido = data.slang.find((s) => s.id === "chido");
  chido.review = { native_speaker: true, notes: "Checked." };
  page = installPage(data);
  await import("../site/app.js");
  await page.ready();
});

test("a reviewed entry invites corrections rather than a review", () => {
  page.go("#/word/chido");
  assert.equal(
    page.main.querySelector("p.review-link a").textContent,
    "Spotted a mistake? Tell us",
  );
  assert.match(page.main.textContent, /Reviewed by a native speaker/);
});

test("an unreviewed entry still asks whether it is right", () => {
  page.go("#/word/fome");
  assert.equal(
    page.main.querySelector("p.review-link a").textContent,
    "Is this right where you're from? Tell us",
  );
});
