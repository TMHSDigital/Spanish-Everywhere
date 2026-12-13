// Slang source URLs end up as link targets on the site, so only https may
// pass. These cases pin that down for schemes that would run code when
// clicked, so the rule cannot quietly turn into "anything but http".
import assert from "node:assert/strict";
import { test } from "node:test";
import { validateSlang } from "../scripts/lib/content.mjs";

const errorsForUrl = (url) => {
  const errors = [];
  validateSlang(
    {
      id: "x",
      term: "x",
      meaning_en: "X.",
      countries: ["MX"],
      register: "informal",
      examples: [{ es: "x", en: "x" }],
      sources: [{ name: "D", url, checked: "2026-01-31" }],
      review: { native_speaker: false },
    },
    { where: "x", countryCodes: ["MX"] },
    errors,
  );
  return errors.join("\n");
};

test("an https source URL is accepted", () => {
  assert.equal(errorsForUrl("https://dle.rae.es/chido"), "");
});

test("source URLs with a scheme that runs code are rejected", () => {
  for (const url of [
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    " javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
  ]) {
    assert.match(errorsForUrl(url), /url: must start with https:\/\//, url);
  }
});

test("other non-https schemes are rejected too", () => {
  for (const url of ["http://example.org", "ftp://example.org/x", "file:///etc/hosts"]) {
    assert.match(errorsForUrl(url), /url: must start with https:\/\//, url);
  }
});
