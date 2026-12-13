// More request paths for the preview server: encoded dots, a drive letter
// on Windows, and a NUL byte. Each must be refused or not found, and the
// server must keep answering afterwards.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startServer } from "./helpers/serve.mjs";

let base;
let server;

before(async () => {
  server = await startServer();
  base = server.base;
});

after(() => server?.stop());

const status = async (path) => (await fetch(base + path)).status;
const stillAnswers = async () =>
  assert.ok([200, 404].includes(await status("/")), "server should still answer");

test("encoded dots that climb out of _site/ are refused", async () => {
  assert.equal(await status("/%2e%2e%2fpackage.json"), 403);
  assert.equal(await status("/%2E%2E%2F%2E%2E%2Fpackage.json"), 403);
  assert.equal(await status("/data%2f..%2f..%2fpackage.json"), 403);
  await stillAnswers();
});

test("a path naming another drive is refused on Windows", {
  skip: process.platform !== "win32",
}, async () => {
  assert.equal(await status("/C:%5cWindows%5cwin.ini"), 403);
  assert.equal(await status("/..%2fC:%5cWindows%5cwin.ini"), 403);
  await stillAnswers();
});

test("a NUL byte in the path is not found, and the server keeps running", async () => {
  assert.equal(await status("/%00"), 404);
  assert.equal(await status("/index.html%00.txt"), 404);
  await stillAnswers();
});
