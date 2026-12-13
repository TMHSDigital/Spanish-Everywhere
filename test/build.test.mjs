// Runs the real build and the site link check, as CI does, so a change that
// breaks either one fails npm test as well.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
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

// check-site always looks at _site/, so these tests break the real build
// output one way at a time, then put it back. They run after the build test
// above, in order, in this file only.
const site = (...parts) => join(root, "_site", ...parts);

function withChange(file, change, check) {
  const path = site(file);
  const original = readFileSync(path, "utf8");
  writeFileSync(path, change(original));
  try {
    check(run("check-site.mjs"));
  } finally {
    writeFileSync(path, original);
  }
}

test("check-site fails when a page loads a file that is missing", () => {
  withChange(
    "index.html",
    (html) => html.replace("</body>", '<script src="missing.js"></script></body>'),
    (result) => {
      assert.equal(result.status, 1);
      assert.match(result.stderr, /index\.html -> missing\.js/);
    },
  );
});

test("check-site fails when a module imports a file that is missing", () => {
  withChange(
    "app.js",
    (js) => `import { x } from "./gone.js";\n${js}`,
    (result) => {
      assert.equal(result.status, 1);
      assert.match(result.stderr, /app\.js -> \.\/gone\.js/);
    },
  );
});

test("check-site fails when a data file was not built", () => {
  const path = site("data", "slang.json");
  const original = readFileSync(path);
  rmSync(path);
  try {
    const result = run("check-site.mjs");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /data\/slang\.json was not built/);
  } finally {
    writeFileSync(path, original);
  }
});

test("check-site fails when there is no build at all", () => {
  const moved = join(root, "_site-check-moved");
  renameSync(site(), moved);
  try {
    const result = run("check-site.mjs");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /No _site\/ folder\. Run npm run build first\./);
  } finally {
    renameSync(moved, site());
  }
});

test("check-site passes again once the build is whole", () => {
  const result = run("check-site.mjs");
  assert.equal(result.status, 0, result.stderr);
});
