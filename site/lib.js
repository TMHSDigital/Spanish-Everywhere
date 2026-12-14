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

// About how many minutes a deck of `count` cards takes, at roughly five
// cards a minute. Shown before a deck starts, so a learner knows if it fits.
export const deckMinutes = (count) => Math.max(1, Math.round(count / 5));

// An unfinished deck, kept in sessionStorage so a learner who switches apps
// or reloads picks up where they left off. Only one deck is kept, for this
// tab only. `id` names the deck (such as "practice/greetings") and
// `cardCount` is how many cards it has: a saved state for another deck, or
// for a deck whose cards have changed since, is ignored.
export const DECK_KEY = "spanish-everywhere:deck";

export function saveDeckState(storage, id, { cardCount, pool, deck }) {
  try {
    storage?.setItem(DECK_KEY, JSON.stringify({ id, cardCount, pool, deck }));
    return true;
  } catch {
    return false;
  }
}

export function clearDeckState(storage) {
  try {
    storage?.removeItem(DECK_KEY);
  } catch {
    // Nothing kept, nothing to clear.
  }
}

// The saved { pool, deck } for this deck, or null when there is nothing
// valid to resume (including a deck that has not got past its first card).
export function loadDeckState(storage, id, cardCount) {
  let saved;
  try {
    saved = JSON.parse(storage?.getItem(DECK_KEY) ?? "null");
  } catch {
    return null;
  }
  if (!saved || typeof saved !== "object" || saved.id !== id || saved.cardCount !== cardCount)
    return null;
  const { pool, deck } = saved;
  const indexes = (list, max) =>
    Array.isArray(list) && list.every((n) => Number.isInteger(n) && n >= 0 && n < max);
  if (!indexes(pool, cardCount) || pool.length === 0) return null;
  if (!deck || typeof deck !== "object") return null;
  if (!indexes(deck.order, pool.length) || !indexes(deck.missed, pool.length)) return null;
  if (!Number.isInteger(deck.pos) || deck.pos < 1 || deck.pos >= deck.order.length) return null;
  return { pool, deck: { order: deck.order, pos: deck.pos, missed: deck.missed } };
}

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

// Progress kept in the browser (localStorage), never sent anywhere: the
// lessons whose practice deck was finished, and the cards marked Again and
// not yet got right. `storage` is passed in so tests can use a fake; any
// storage error (disabled, full, unreadable) means "remember nothing".
export const PROGRESS_KEY = "spanish-everywhere:progress";
const EMPTY_PROGRESS = { done: [], missed: [] };

export const cardKey = (card) => `${card.es}\u0000${card.en}`;

export function loadProgress(storage) {
  try {
    const saved = JSON.parse(storage?.getItem(PROGRESS_KEY) ?? "null");
    const list = (value) =>
      Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
    return saved && typeof saved === "object"
      ? { done: list(saved.done), missed: list(saved.missed) }
      : { ...EMPTY_PROGRESS };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function saveProgress(storage, progress) {
  try {
    storage?.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function forgetProgress(storage) {
  try {
    storage?.removeItem(PROGRESS_KEY);
    return true;
  } catch {
    return false;
  }
}

// After a finished round: mark the lesson (if any) as done, add the cards
// missed this round, and drop cards answered right the first time.
export function recordRound(progress, { lessonId, cards, missed }) {
  const missedKeys = new Set(missed.map(cardKey));
  const stillMissed = new Set(progress.missed);
  for (const card of cards) {
    const key = cardKey(card);
    if (missedKeys.has(key)) stillMissed.add(key);
    else stillMissed.delete(key);
  }
  const done =
    lessonId && !progress.done.includes(lessonId) ? [...progress.done, lessonId] : progress.done;
  return { done, missed: [...stillMissed] };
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
