import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkAnswer,
  deckDone,
  foldText,
  markCard,
  matchesSlang,
  parseRoute,
  previousCard,
  shuffled,
  startDeck,
} from "../site/lib.js";

test("parseRoute reads the page, its argument and an anchor", () => {
  assert.deepEqual(parseRoute(""), { page: undefined, arg: undefined, anchor: undefined });
  assert.deepEqual(parseRoute("#/"), { page: undefined, arg: undefined, anchor: undefined });
  assert.deepEqual(parseRoute("#/levels"), { page: "levels", arg: undefined, anchor: undefined });
  assert.deepEqual(parseRoute("#/lesson/greetings"), {
    page: "lesson",
    arg: "greetings",
    anchor: undefined,
  });
  assert.deepEqual(parseRoute("#/slang/MX"), { page: "slang", arg: "MX", anchor: undefined });
  assert.deepEqual(parseRoute("#/slang#slang-chido"), {
    page: "slang",
    arg: undefined,
    anchor: "slang-chido",
  });
});

test("parseRoute treats a hash without #/ as an in-page target, not a route", () => {
  assert.deepEqual(parseRoute("#main"), { inPage: true, anchor: "main" });
  assert.equal(parseRoute("#").inPage, undefined);
});

test("parseRoute decodes escaped path parts", () => {
  assert.equal(parseRoute("#/lesson/a%20b").arg, "a b");
});

test("parseRoute does not throw on a malformed escape", () => {
  assert.deepEqual(parseRoute("#/lesson/%E0"), { page: null, arg: undefined, anchor: undefined });
});

test("parseRoute passes inherited property names through as plain page names", () => {
  // app.js looks these up with Object.hasOwn, so they end up at "Page not found".
  assert.equal(parseRoute("#/constructor").page, "constructor");
  assert.equal(parseRoute("#/__proto__").page, "__proto__");
});

test("foldText ignores case and accents", () => {
  assert.equal(foldText("Chévere"), foldText("chevere"));
  assert.equal(foldText("ZAFACÓN"), "zafacon");
  // The tilde is dropped too, so a learner without a Spanish keyboard can search.
  assert.equal(foldText("año"), "ano");
});

const chido = {
  term: "chido, chida",
  meaning_en: "Cool, great, really good.",
  countries: ["MX"],
  examples: [{ es: "El concierto estuvo muy chido.", en: "The concert was really great." }],
};

test("matchesSlang searches examples in both languages with accent and case folding", () => {
  const entry = { ...chido, examples: [{ es: "¡Qué canción!", en: "What a song!" }] };
  assert.equal(matchesSlang(entry, "  QUE CANCION  ", undefined), true);
  assert.equal(matchesSlang(entry, "what a song", "MX"), true);
  assert.equal(matchesSlang(entry, "what a song", "ES"), false);
  assert.equal(matchesSlang({ ...entry, examples: [] }, "song", undefined), false);
});

test("parseRoute reads individual slang permalinks", () => {
  assert.deepEqual(parseRoute("#/word/guagua-bus"), {
    page: "word",
    arg: "guagua-bus",
    anchor: undefined,
  });
});

test("matchesSlang combines the country filter and the query", () => {
  assert.equal(matchesSlang(chido, "", undefined), true);
  assert.equal(matchesSlang(chido, "", "MX"), true);
  assert.equal(matchesSlang(chido, "", "ES"), false);
  assert.equal(matchesSlang(chido, "  CHIDA ", "MX"), true);
  assert.equal(matchesSlang(chido, "great", undefined), true);
  assert.equal(matchesSlang(chido, "great", "AR"), false);
  assert.equal(matchesSlang(chido, "bus", undefined), false);
});

test("checkAnswer accepts case, spacing and end punctuation differences", () => {
  assert.equal(checkAnswer("haga", ["haga"]), "right");
  assert.equal(checkAnswer("  Haga. ", ["haga"]), "right");
  assert.equal(checkAnswer("¿hablé  con Ana?", ["Hablé con Ana"]), "right");
  assert.equal(checkAnswer("tuviera", ["tuviera", "tuviese"]), "right");
  assert.equal(checkAnswer("tuviese", ["tuviera", "tuviese"]), "right");
});

test("checkAnswer flags missing accents separately from wrong answers", () => {
  assert.equal(checkAnswer("hable", ["hablé"]), "accents");
  assert.equal(checkAnswer("ano", ["año"]), "accents");
  assert.equal(checkAnswer("hablo", ["hablé"]), "wrong");
  assert.equal(checkAnswer("", ["haga"]), "wrong");
  assert.equal(checkAnswer(" ? ", ["haga"]), "wrong");
});

test("shuffled returns every card once", () => {
  const order = shuffled(20);
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    Array.from({ length: 20 }, (_, i) => i),
  );
  // A fixed random source gives a fixed order, so the shuffle can be tested.
  assert.deepEqual(
    shuffled(3, () => 0),
    [1, 2, 0],
  );
});

test("a deck in order plays every card, then is done", () => {
  let deck = startDeck(3, { shuffle: false });
  assert.deepEqual(deck.order, [0, 1, 2]);
  deck = markCard(markCard(markCard(deck, true), true), true);
  assert.equal(deckDone(deck), true);
  assert.deepEqual(deck.missed, []);
});

test("Again puts a card back at the end, once", () => {
  let deck = startDeck(2, { shuffle: false });
  deck = markCard(deck, false); // card 0: again
  assert.deepEqual(deck.order, [0, 1, 0]);
  assert.deepEqual(deck.missed, [0]);
  deck = previousCard(deck);
  deck = markCard(deck, false); // card 0 again: already coming up, not added twice
  assert.deepEqual(deck.order, [0, 1, 0]);
  assert.deepEqual(deck.missed, [0]);
  deck = markCard(markCard(deck, true), true); // card 1, then card 0 the second time
  assert.equal(deckDone(deck), true);
  assert.deepEqual(deck.missed, [0]);
});

test("previousCard stops at the first card", () => {
  assert.equal(previousCard(startDeck(3)).pos, 0);
  assert.equal(previousCard(markCard(startDeck(3), true)).pos, 0);
});
