// Pure helpers used by app.js. Nothing here touches the DOM, so the unit
// tests in test/ can import this file directly in Node.

// "#/lesson/greetings#part" -> { page: "lesson", arg: "greetings", anchor: "part" }
export function parseRoute(hash) {
  const [path = "", anchor] = hash.replace(/^#/, "").split("#");
  const [page, arg] = path.split("/").filter(Boolean).map(decodeURIComponent);
  return { page, arg, anchor };
}

// Lowercase and drop accents, so "chevere" finds "chévere". The tilde on ñ
// is dropped too, which lets people without a Spanish keyboard type "ano"
// to find "año".
export function foldText(text) {
  return text.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "");
}

// Does a slang entry belong in the list for this country filter and query?
export function matchesSlang(entry, query, country) {
  if (country && !entry.countries.includes(country)) return false;
  const q = foldText(query.trim());
  return !q || foldText(`${entry.term} ${entry.meaning_en}`).includes(q);
}
