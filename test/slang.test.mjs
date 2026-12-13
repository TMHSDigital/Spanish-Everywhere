// Checks on the slang entries themselves: coverage by country, and that
// each dictionary source points at the entry's own word.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadContent } from "../scripts/lib/content.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const { slang, countries } = loadContent(root);
const countFor = (code) => slang.filter((s) => s.countries.includes(code)).length;

test("every country has at least two slang entries, except Equatorial Guinea", () => {
  // The dictionaries used so far cover Spain and the Americas; Equatorial
  // Guinea needs a source of its own before more entries can be added.
  for (const { code, name } of countries) {
    if (code === "GQ") continue;
    assert.ok(countFor(code) >= 2, `${name} has ${countFor(code)}`);
  }
});

test("Chile and Costa Rica, once the thinnest, now have at least four entries each", () => {
  assert.ok(countFor("CL") >= 4, `Chile has ${countFor("CL")}`);
  assert.ok(countFor("CR") >= 4, `Costa Rica has ${countFor("CR")}`);
});

test("a dictionary source links to the entry's own word", () => {
  let checked = 0;
  for (const entry of slang) {
    const words = entry.term.split(",")[0].trim().split(/\s+/);
    for (const source of entry.sources) {
      const url = new URL(source.url);
      const isDictionary =
        url.hostname === "dle.rae.es" ||
        (url.hostname === "www.asale.org" && url.pathname.startsWith("/damer/"));
      if (!isDictionary) continue;
      const looked = decodeURIComponent(url.pathname.split("/").pop());
      assert.ok(words.includes(looked), `${entry.id}: source looks up "${looked}"`);
      checked++;
    }
  }
  assert.ok(checked >= 20, `only ${checked} dictionary sources checked`);
});
