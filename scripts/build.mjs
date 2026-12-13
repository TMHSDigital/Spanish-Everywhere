// npm run build: validate content, then write the static site to _site/.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
const dataHash = createHash("sha256");
for (const [name, value] of Object.entries(data)) {
  const json = `${JSON.stringify(value)}\n`;
  dataHash.update(json);
  writeFileSync(join(out, "data", `${name}.json`), json);
}

// Version every URL the pages load with a hash of what it points at. GitHub
// Pages lets browsers cache files for a few minutes, so without this a
// visitor could get a new app.js together with an old lib.js or old data.
const hashOf = (text) => createHash("sha256").update(text).digest("hex").slice(0, 10);
function stamp(file, find, replace) {
  const path = join(out, file);
  const text = readFileSync(path, "utf8");
  if (!text.includes(find)) {
    console.error(`Build stopped: expected ${find} in site/${file}.`);
    process.exit(1);
  }
  writeFileSync(path, text.replace(find, replace));
}
const version = (file) => hashOf(readFileSync(join(out, file)));
stamp("app.js", 'from "./lib.js"', `from "./lib.js?v=${version("lib.js")}"`);
stamp(
  "app.js",
  'const DATA_VERSION = "";',
  `const DATA_VERSION = "?v=${dataHash.digest("hex").slice(0, 10)}";`,
);
stamp("index.html", 'src="app.js"', `src="app.js?v=${version("app.js")}"`);
stamp("index.html", 'href="styles.css"', `href="styles.css?v=${version("styles.css")}"`);

// Pages serves files as they are; no Jekyll processing.
writeFileSync(join(out, ".nojekyll"), "");
console.log(
  `Built _site/ with ${data.lessons.length} lessons and ${data.slang.length} slang entries.`,
);
