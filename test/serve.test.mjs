// Starts the real preview server and checks how it answers odd request
// paths. None of these depend on what is in _site/, so this test does not
// race the build test, which rewrites _site/.
import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { startServer } from "./helpers/serve.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
// A folder next to _site/ whose name starts with "_site".
const sibling = join(root, "_site-serve-test");
let base;
let server;

before(async () => {
  mkdirSync(sibling, { recursive: true });
  writeFileSync(join(sibling, "x.txt"), "outside");
  server = await startServer();
  base = server.base;
});

after(() => {
  server?.stop();
  rmSync(sibling, { recursive: true, force: true });
});

const status = async (path) => (await fetch(base + path)).status;

test("paths that leave _site/ are refused, including sibling folders", async () => {
  assert.equal(await status("/..%2f_site-serve-test%2fx.txt"), 403);
  assert.equal(await status("/..%2f..%2fpackage.json"), 403);
  // A backslash separates folders only on Windows. Elsewhere it is part of
  // a file name, so this asks for a file inside _site/ that does not exist.
  const backslash = await status("/..%5c_site-serve-test%5cx.txt");
  assert.equal(backslash, process.platform === "win32" ? 403 : 404);
});

test("a malformed escape gets 400 and the server keeps running", async () => {
  assert.equal(await status("/%E0"), 400);
  assert.ok([200, 404].includes(await status("/")), "server should still answer");
});

test("with PORT=0 the server takes a free port and reports the one it got", async () => {
  assert.ok(server.port > 0 && server.port <= 65535, `reported port ${server.port}`);
  // Free ports come from the system's high range, never the 8080 default.
  assert.notEqual(server.port, 8080, "PORT=0 must not fall back to 8080");
  const response = await fetch(`${base}/`);
  assert.ok([200, 404].includes(response.status), "the reported port answers");
});
