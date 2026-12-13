// Runs the real build and the site link check, as CI does, so a change that
// breaks either one fails npm test as well.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = (script) =>
  spawnSync(process.execPath, [join(root, "scripts", script)], { cwd: root, encoding: "utf8" });

test("the build writes every data file and the site check passes", () => {
  const build = run("build.mjs");
  assert.equal(build.status, 0, build.stderr);
  for (const name of ["levels", "countries", "lessons", "slang"]) {
    const value = JSON.parse(readFileSync(join(root, "_site", "data", `${name}.json`), "utf8"));
    assert.ok(Array.isArray(value) && value.length > 0, `${name}.json should be a non-empty list`);
  }
  readFileSync(join(root, "_site", "lib.js"), "utf8");
  // Asset URLs carry a content hash so a browser never mixes old and new files.
  const app = readFileSync(join(root, "_site", "app.js"), "utf8");
  assert.match(app, /from "\.\/lib\.js\?v=[0-9a-f]{10}"/);
  assert.match(app, /const DATA_VERSION = "\?v=[0-9a-f]{10}";/);
  const html = readFileSync(join(root, "_site", "index.html"), "utf8");
  assert.match(html, /src="app\.js\?v=[0-9a-f]{10}"/);
  assert.match(html, /href="styles\.css\?v=[0-9a-f]{10}"/);
  const check = run("check-site.mjs");
  assert.equal(check.status, 0, check.stderr);
});
