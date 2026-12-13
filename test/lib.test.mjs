import assert from "node:assert/strict";
import { test } from "node:test";
import { foldText, matchesSlang, parseRoute } from "../site/lib.js";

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
