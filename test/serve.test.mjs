// Starts the real preview server and checks how it answers odd request
// paths. None of these depend on what is in _site/, so this test does not
// race the build test, which rewrites _site/.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
// A folder next to _site/ whose name starts with "_site".
const sibling = join(root, "_site-serve-test");
let base;
let server;

// Ask the operating system for a port nobody is using, then release it for
// the server. serve.mjs reads PORT=0 as "use 8080", so it cannot pick a free
// port itself.
async function freePort() {
  const probe = createServer();
  await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
  const { port } = probe.address();
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

before(async () => {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  mkdirSync(sibling, { recursive: true });
  writeFileSync(join(sibling, "x.txt"), "outside");
  server = spawn(process.execPath, [join(root, "scripts", "serve.mjs")], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise((resolve, reject) => {
    server.stdout.on("data", (chunk) => {
      if (String(chunk).includes("Serving")) resolve();
    });
    server.once("exit", (code) => reject(new Error(`server exited early (${code})`)));
  });
});

after(() => {
  server?.kill();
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
