// Resuming an unfinished deck: the sessionStorage helpers in site/lib.js,
// and the time estimate shown before a deck starts.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clearDeckState,
  DECK_KEY,
  deckMinutes,
  loadDeckState,
  markCard,
  saveDeckState,
  startDeck,
} from "../site/lib.js";
import { MemoryStorage } from "./helpers/fake-dom.mjs";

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

// A five-card deck, in order, two cards in: the first right, the second missed.
function midDeck() {
  let deck = startDeck(5, { shuffle: false });
  deck = markCard(deck, true);
  deck = markCard(deck, false);
  return { cardCount: 5, pool: [0, 1, 2, 3, 4], deck };
}

test("a saved deck comes back as it was", () => {
  const storage = new MemoryStorage();
  const state = midDeck();
  assert.equal(saveDeckState(storage, "practice/greetings", state), true);
  assert.deepEqual(loadDeckState(storage, "practice/greetings", 5), {
    pool: state.pool,
    deck: state.deck,
  });
});

test("a saved deck is only resumed for the same deck with the same cards", () => {
  const storage = new MemoryStorage();
  saveDeckState(storage, "practice/greetings", midDeck());
  assert.equal(loadDeckState(storage, "practice/numbers-0-10", 5), null);
  assert.equal(loadDeckState(storage, "practice/greetings", 6), null);
});

test("a deck still on its first card, or already finished, is not resumed", () => {
  const storage = new MemoryStorage();
  saveDeckState(storage, "review", { cardCount: 3, pool: [0, 1, 2], deck: startDeck(3) });
  assert.equal(loadDeckState(storage, "review", 3), null);
  const finished = { order: [0, 1, 2], pos: 3, missed: [] };
  saveDeckState(storage, "review", { cardCount: 3, pool: [0, 1, 2], deck: finished });
  assert.equal(loadDeckState(storage, "review", 3), null);
});

test("damaged or tampered state is ignored", () => {
  const storage = new MemoryStorage();
  for (const value of [
    "not json",
    "null",
    "[]",
    JSON.stringify({ id: "review", cardCount: 3, pool: [0, 9], deck: { order: [0, 1], pos: 1 } }),
    JSON.stringify({
      id: "review",
      cardCount: 3,
      pool: [0, 1],
      deck: { order: [0, 5], pos: 1, missed: [] },
    }),
    JSON.stringify({
      id: "review",
      cardCount: 3,
      pool: [0, 1],
      deck: { order: [0, 1], pos: 1.5, missed: [] },
    }),
    JSON.stringify({
      id: "review",
      cardCount: 3,
      pool: [],
      deck: { order: [], pos: 1, missed: [] },
    }),
  ]) {
    storage.setItem(DECK_KEY, value);
    assert.equal(loadDeckState(storage, "review", 3), null, value);
  }
});

test("clearing forgets the deck, and blocked storage never throws", () => {
  const storage = new MemoryStorage();
  saveDeckState(storage, "review", midDeck());
  clearDeckState(storage);
  assert.equal(loadDeckState(storage, "review", 5), null);

  assert.equal(saveDeckState(throwing, "review", midDeck()), false);
  assert.equal(loadDeckState(throwing, "review", 5), null);
  assert.doesNotThrow(() => clearDeckState(throwing));
  assert.equal(loadDeckState(null, "review", 5), null);
});

test("deck time is about five cards a minute, never less than one", () => {
  assert.equal(deckMinutes(1), 1);
  assert.equal(deckMinutes(4), 1);
  assert.equal(deckMinutes(18), 4);
  assert.equal(deckMinutes(102), 20);
});
