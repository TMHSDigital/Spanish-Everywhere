import assert from "node:assert/strict";
import { test } from "node:test";
import { checkAnswer, foldText, matchesSlang, parseRoute } from "../site/lib.js";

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
