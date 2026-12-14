// Lessons and slang come from outside contributors, and app.js promises to
// show every piece of it as text, never as markup. This runs the real app
// with content that looks like HTML and checks it arrives as plain text.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadContent } from "../scripts/lib/content.mjs";
import { installPage, Text } from "./helpers/fake-dom.mjs";

const MARKUP = `<img src=x onerror="alert(1)">`;
const root = fileURLToPath(new URL("..", import.meta.url));
const { errors, ...data } = loadContent(root);
let page;

before(async () => {
  assert.deepEqual(errors, []);
  data.slang = [
    {
      id: "markup",
      term: `${MARKUP}, b`,
      part_of_speech: MARKUP,
      meaning_en: MARKUP,
      countries: ["MX"],
      register: "informal",
      examples: [{ es: MARKUP, en: MARKUP }],
      sources: [{ name: MARKUP, url: "https://example.org/x", checked: "2026-01-31" }],
      review: { native_speaker: false },
    },
    ...data.slang,
  ];
  data.lessons = [
    {
      id: "markup-lesson",
      level: "A1",
      order: 99,
      title: MARKUP,
      title_es: MARKUP,
      summary: MARKUP,
      sections: [
        {
          heading: MARKUP,
          body: [MARKUP],
          vocab: [{ es: MARKUP, en: MARKUP, note: MARKUP }],
          table: { caption: MARKUP, headers: ["", MARKUP], rows: [[MARKUP, MARKUP]] },
          exercises: [
            {
              type: "choice",
              prompt: MARKUP,
              options: [MARKUP, "b"],
              answer: 0,
              explanation: MARKUP,
            },
          ],
        },
      ],
    },
    ...data.lessons,
  ];
  page = installPage(data);
  await import("../site/app.js");
  await page.ready();
});

// Every text node under `el` whose text contains the markup.
function textNodesWithMarkup(el, found = []) {
  for (const node of el.childNodes) {
    if (node instanceof Text) {
      if (node.data.includes(MARKUP)) found.push(node);
    } else {
      textNodesWithMarkup(node, found);
    }
  }
  return found;
}

function assertShownAsText(hash, expectedCount) {
  page.go(hash);
  const main = page.main;
  assert.equal(
    main.querySelectorAll("img").length,
    0,
    `${hash}: no element was made from the markup`,
  );
  assert.equal(main.querySelectorAll("[onerror]").length, 0, `${hash}: no onerror attribute`);
  const nodes = textNodesWithMarkup(main);
  assert.ok(
    nodes.length >= expectedCount,
    `${hash}: expected the markup as text at least ${expectedCount} times, found ${nodes.length}`,
  );
}

test("slang that looks like HTML is shown as text on the entry page", () => {
  // term, part of speech, meaning, example es and en, source name
  assertShownAsText("#/word/markup", 6);
});

test("slang that looks like HTML is shown as text in the list", () => {
  // The list shows the term and meaning; the rest is on the entry's page.
  assertShownAsText("#/slang", 2);
});

test("a lesson that looks like HTML is shown as text", () => {
  // title, title_es, summary, heading, body, vocab es/en/note, table caption,
  // header and cells, exercise prompt and option
  assertShownAsText("#/lesson/markup-lesson", 12);
});

test("an exercise explanation that looks like HTML is shown as text", () => {
  page.go("#/lesson/markup-lesson");
  const form = page.main.querySelector("form.exercise");
  form.querySelector("input[value=0]").click();
  form.requestSubmit();
  const feedback = form.querySelector(".feedback");
  assert.equal(feedback.textContent, `Correct. ${MARKUP}`);
  assert.equal(feedback.querySelectorAll("img").length, 0);
});

test("flashcards made from text that looks like HTML show it as text", () => {
  page.go("#/practice/markup-lesson");
  assert.equal(page.main.querySelector(".flash-front").textContent, MARKUP);
  assert.equal(page.main.querySelectorAll("img").length, 0);
});

test("the level list shows a lesson title that looks like HTML as text", () => {
  assertShownAsText("#/level/A1", 2);
});
