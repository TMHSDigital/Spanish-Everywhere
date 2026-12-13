// Pure helpers used by app.js. Nothing here touches the DOM, so the unit
// tests in test/ can import this file directly in Node.

// "#/lesson/greetings#part" -> { page: "lesson", arg: "greetings", anchor: "part" }
// Routes start with "#/". Any other hash, such as the skip link's "#main",
// is an in-page target: { inPage: true, anchor: "main" }.
export function parseRoute(hash) {
  if (hash.length > 1 && !hash.startsWith("#/")) return { inPage: true, anchor: hash.slice(1) };
  const [path = "", anchor] = hash.replace(/^#/, "").split("#");
  let parts;
  try {
    parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    // A malformed escape such as "%E0": no page can match null.
    return { page: null, arg: undefined, anchor };
  }
  const [page, arg] = parts;
  return { page, arg, anchor };
}

// Lowercase and drop accents, so "chevere" finds "chévere". The tilde on ñ
// is dropped too, which lets people without a Spanish keyboard type "ano"
// to find "año".
export function foldText(text) {
  return text.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "");
}

// Compare a typed answer with the accepted ones. Case, extra spaces and
// punctuation at either end do not matter. Returns "right", "accents" (right
// apart from accents or ñ, which a learner should still fix) or "wrong".
export function checkAnswer(input, answers) {
  const tidy = (t) =>
    t
      .trim()
      .replace(/^[\s¡¿.,;:!?"'«»]+|[\s.,;:!?"'«»]+$/gu, "")
      .replace(/\s+/g, " ")
      .toLocaleLowerCase("es")
      .normalize("NFC");
  const given = tidy(input);
  if (!given) return "wrong";
  if (answers.some((a) => tidy(a) === given)) return "right";
  if (answers.some((a) => foldText(tidy(a)) === foldText(given))) return "accents";
  return "wrong";
}

// Does a slang entry belong in the list for this country filter and query?
export function matchesSlang(entry, query, country) {
  if (country && !entry.countries.includes(country)) return false;
  const q = foldText(query.trim());
  return !q || foldText(`${entry.term} ${entry.meaning_en}`).includes(q);
}
