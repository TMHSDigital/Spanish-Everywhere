// Remembering progress: the storage functions in site/lib.js, with a fake
// localStorage that can be empty, broken, or refuse to work.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardKey,
  forgetProgress,
  loadProgress,
  PROGRESS_KEY,
  recordRound,
  saveProgress,
} from "../site/lib.js";
import { MemoryStorage } from "./helpers/fake-dom.mjs";

const hola = { es: "hola", en: "hello" };
const adios = { es: "adiós", en: "goodbye" };
const throwing = {
  getItem() {
    throw new Error("disabled");
  },
  setItem() {
    throw new Error("QuotaExceededError");
  },
  removeItem() {
    throw new Error("disabled");
  },
};

test("nothing stored means no progress", () => {
  assert.deepEqual(loadProgress(new MemoryStorage()), { done: [], missed: [] });
  assert.deepEqual(loadProgress(null), { done: [], missed: [] });
});

test("saved progress loads back", () => {
  const storage = new MemoryStorage();
  assert.equal(saveProgress(storage, { done: ["greetings"], missed: [cardKey(hola)] }), true);
  assert.deepEqual(loadProgress(storage), { done: ["greetings"], missed: [cardKey(hola)] });
});

test("unreadable or wrongly shaped data is ignored, not trusted", () => {
  const storage = new MemoryStorage();
  for (const bad of ["{not json", "42", '"text"', "[]", '{"done":"x","missed":[1,null]}']) {
    storage.setItem(PROGRESS_KEY, bad);
    assert.deepEqual(loadProgress(storage), { done: [], missed: [] }, bad);
  }
  storage.setItem(PROGRESS_KEY, '{"done":["a",3],"missed":["k"],"extra":true}');
  assert.deepEqual(loadProgress(storage), { done: ["a"], missed: ["k"] });
});

test("storage that throws means remembering nothing, without an error", () => {
  assert.deepEqual(loadProgress(throwing), { done: [], missed: [] });
  assert.equal(saveProgress(throwing, { done: ["x"], missed: [] }), false);
  assert.equal(forgetProgress(throwing), false);
});

test("forgetting removes everything", () => {
  const storage = new MemoryStorage();
  saveProgress(storage, { done: ["greetings"], missed: [cardKey(hola)] });
  assert.equal(forgetProgress(storage), true);
  assert.equal(storage.getItem(PROGRESS_KEY), null);
});

test("a finished round marks the lesson once and remembers the missed cards", () => {
  let progress = { done: [], missed: [] };
  progress = recordRound(progress, { lessonId: "greetings", cards: [hola, adios], missed: [hola] });
  assert.deepEqual(progress, { done: ["greetings"], missed: [cardKey(hola)] });
  progress = recordRound(progress, { lessonId: "greetings", cards: [hola, adios], missed: [hola] });
  assert.deepEqual(progress.done, ["greetings"], "a lesson is listed once");
});

test("a card got right in a later round leaves the review list", () => {
  let progress = { done: [], missed: [cardKey(hola), cardKey(adios)] };
  progress = recordRound(progress, { cards: [hola], missed: [] });
  assert.deepEqual(progress, { done: [], missed: [cardKey(adios)] });
});

test("a round without a lesson (a level or review deck) marks no lesson", () => {
  const progress = recordRound({ done: [], missed: [] }, { cards: [hola], missed: [hola] });
  assert.deepEqual(progress.done, []);
});

test("cards with the same Spanish but different English are kept apart", () => {
  assert.notEqual(cardKey({ es: "la torta", en: "cake" }), cardKey({ es: "la torta", en: "roll" }));
});
