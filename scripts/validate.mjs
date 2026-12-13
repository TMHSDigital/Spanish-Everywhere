// npm run validate: check every content file against the rules in lib/content.mjs.
import { fileURLToPath } from "node:url";
import { loadContent } from "./lib/content.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const { errors, lessons, slang } = loadContent(root);

if (errors.length > 0) {
  console.error(`Content check failed with ${errors.length} problem(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(`Content OK: ${lessons.length} lessons, ${slang.length} slang entries.`);
