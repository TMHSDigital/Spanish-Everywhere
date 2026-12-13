import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_PORT, portFromEnv } from "../scripts/lib/port.mjs";

test("no PORT, or a blank one, means the default port", () => {
  assert.equal(DEFAULT_PORT, 8080);
  assert.equal(portFromEnv(undefined), 8080);
  assert.equal(portFromEnv(""), 8080);
  assert.equal(portFromEnv("  "), 8080);
});

test("PORT=0 asks for any free port", () => {
  assert.equal(portFromEnv("0"), 0);
});

test("a whole number from 1 to 65535 is used as given", () => {
  assert.equal(portFromEnv("3000"), 3000);
  assert.equal(portFromEnv("1"), 1);
  assert.equal(portFromEnv("65535"), 65535);
});

test("anything else falls back to the default port", () => {
  for (const value of ["abc", "-1", "65536", "1.5", "3000abc", "0x10", "1e3", "+80"]) {
    assert.equal(portFromEnv(value), 8080, value);
  }
});

test("spaces around a valid port are ignored", () => {
  assert.equal(portFromEnv(" 3000 "), 3000);
});
