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

// Flashcard decks. A deck holds card numbers (not the cards themselves):
// `order` is the play order, `pos` the current place in it, and `missed`
// the cards marked "Again" at least once. Each function returns a new deck.

// The numbers 0..count-1 in random order (Fisher-Yates).
export function shuffled(count, random = Math.random) {
  const list = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function startDeck(count, { shuffle = true, random } = {}) {
  const order = shuffle ? shuffled(count, random) : Array.from({ length: count }, (_, i) => i);
  return { order, pos: 0, missed: [] };
}

// "Got it" (knew = true) moves on. "Again" also puts the card back at the
// end of the deck, unless it is already coming up again.
export function markCard(deck, knew) {
  const card = deck.order[deck.pos];
  const comingUp = deck.order.slice(deck.pos + 1).includes(card);
  return {
    order: knew || comingUp ? deck.order : [...deck.order, card],
    pos: deck.pos + 1,
    missed: knew || deck.missed.includes(card) ? deck.missed : [...deck.missed, card],
  };
}

export function previousCard(deck) {
  return { ...deck, pos: Math.max(0, deck.pos - 1) };
}

export const deckDone = (deck) => deck.pos >= deck.order.length;

// Cards with the same Spanish and English appear once, keeping the first.
// Lessons in a level often repeat a word (el agua, por favor); a level
// deck should not ask it twice.
export function uniqueCards(cards) {
  const seen = new Set();
  return cards.filter((card) => {
    const key = `${card.es}\u0000${card.en}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// A link to the "Correction" issue form on GitHub, already filled in with
// the entry's term and a link back to its page, so a native speaker can
// confirm or correct it in one step.
const REPO_URL = "https://github.com/TMHSDigital/Spanish-Everywhere";
const SITE_URL = "https://tmhsdigital.github.io/Spanish-Everywhere/";

export function correctionUrl(entry) {
  const params = new URLSearchParams({
    template: "correction.yml",
    title: `Correction: ${entry.term}`,
    where: `${entry.term} (${SITE_URL}#/word/${entry.id})`,
  });
  return `${REPO_URL}/issues/new?${params}`;
}

// Does a slang entry belong in the list for this country filter and query?
export function matchesSlang(entry, query, country) {
  if (country && !entry.countries.includes(country)) return false;
  const q = foldText(query.trim());
  if (!q) return true;
  // Search the term, its meaning, and both sides of every example.
  const examples = (entry.examples ?? []).map((ex) => `${ex.es} ${ex.en}`);
  return foldText([entry.term, entry.meaning_en, ...examples].join(" ")).includes(q);
}
