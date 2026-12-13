import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkAnswer,
  correctionUrl,
  deckDone,
  foldText,
  markCard,
  matchesSlang,
  parseRoute,
  previousCard,
  shuffled,
  startDeck,
  uniqueCards,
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
};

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

test("matchesSlang also searches both sides of the examples", () => {
  const entry = {
    term: "chido, chida",
    meaning_en: "Cool.",
    countries: ["MX"],
    examples: [{ es: "El concierto estuvo muy chido.", en: "The concert was really great." }],
  };
  assert.equal(matchesSlang(entry, "concierto", undefined), true);
  assert.equal(matchesSlang(entry, "concert", undefined), true);
  assert.equal(matchesSlang(entry, "CONCIÉRTO", "MX"), true);
  assert.equal(matchesSlang(entry, "concierto", "ES"), false);
  assert.equal(matchesSlang(entry, "playa", undefined), false);
});

test("correctionUrl opens the correction form, filled in with the entry", () => {
  const url = new URL(correctionUrl({ id: "guagua-bus", term: "guagua" }));
  assert.equal(
    url.origin + url.pathname,
    "https://github.com/TMHSDigital/Spanish-Everywhere/issues/new",
  );
  assert.equal(url.searchParams.get("template"), "correction.yml");
  assert.equal(url.searchParams.get("title"), "Correction: guagua");
  assert.equal(
    url.searchParams.get("where"),
    "guagua (https://tmhsdigital.github.io/Spanish-Everywhere/#/word/guagua-bus)",
  );
});

test("correctionUrl keeps accents, commas and spaces in the term intact", () => {
  const url = new URL(correctionUrl({ id: "tinto-de-verano", term: "tinto de verano, ñoño" }));
  assert.equal(url.searchParams.get("title"), "Correction: tinto de verano, ñoño");
  assert.match(url.searchParams.get("where"), /^tinto de verano, ñoño \(/);
});

test("uniqueCards drops exact repeats and keeps the first", () => {
  const cards = [
    { es: "el agua", en: "water" },
    { es: "hola", en: "hello" },
    { es: "el agua", en: "water", note: "repeated" },
    { es: "el agua", en: "the water" },
  ];
  assert.deepEqual(uniqueCards(cards), [cards[0], cards[1], cards[3]]);
  assert.deepEqual(uniqueCards([]), []);
});
