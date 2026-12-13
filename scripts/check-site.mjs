// npm run check:site: after a build, make sure every local file the pages
// point at (href, src, fetch("data/...") and module imports) exists in _site/.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../_site", import.meta.url));
if (!existsSync(out)) {
  console.error("No _site/ folder. Run npm run build first.");
  process.exit(1);
}

const missing = [];
for (const name of readdirSync(out)) {
  if (!/\.(html|js|css)$/.test(name)) continue;
  const text = readFileSync(join(out, name), "utf8");
  const refs = [
    ...text.matchAll(/(?:href|src)="([^"#]+)"/g),
    ...text.matchAll(/["'`](data\/[a-z-]+\.json)["'`]/g),
    ...text.matchAll(/\bfrom\s+["'](\.\/[^"']+)["']/g),
  ].map((m) => m[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|data:)/.test(ref)) continue;
    const path = ref.split("?")[0].replace(/^\.\//, "");
    if (!existsSync(join(out, path))) missing.push(`${name} -> ${ref}`);
  }
}

for (const name of ["levels", "countries", "lessons", "slang"]) {
  if (!existsSync(join(out, "data", `${name}.json`)))
    missing.push(`data/${name}.json was not built`);
}

if (missing.length > 0) {
  console.error("Broken local links in the built site:");
  for (const m of missing) console.error(`  - ${m}`);
  process.exit(1);
}
console.log("Site links OK.");
