// npm run build: validate content, then write the static site to _site/.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadContent } from "./lib/content.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, "_site");
const { errors, ...data } = loadContent(root);

if (errors.length > 0) {
  console.error("Build stopped: content has problems. Run npm run validate for the list.");
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
cpSync(join(root, "site"), out, { recursive: true });
mkdirSync(join(out, "data"), { recursive: true });
for (const [name, value] of Object.entries(data)) {
  writeFileSync(join(out, "data", `${name}.json`), `${JSON.stringify(value)}\n`);
}
// Pages serves files as they are; no Jekyll processing.
writeFileSync(join(out, ".nojekyll"), "");
console.log(
  `Built _site/ with ${data.lessons.length} lessons and ${data.slang.length} slang entries.`,
);
