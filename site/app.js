// Spanish Everywhere: a small hash-routed app over the JSON in data/.
// Every piece of content is set with textContent, never innerHTML, so text
// from a contribution can never run as code.

import {
  cardKey,
  checkAnswer,
  correctionUrl,
  deckDone,
  forgetProgress,
  loadProgress,
  markCard,
  matchesSlang,
  parseRoute,
  previousCard,
  recordRound,
  saveProgress,
  startDeck,
  uniqueCards,
} from "./lib.js";

// The build sets this to "?v=<hash of the data>", so a browser never reuses
// data cached from an older version of the site.
const DATA_VERSION = "";

const main = document.getElementById("main");
const data = {};

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    if (key === "class") el.className = value;
    else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? "" : value);
  }
  // Flatten fully: views pass lists of [separator, link] pairs.
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

const es = (text) => h("span", { lang: "es" }, text);

function speak(text, lang = "es-ES") {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  const voices = window.speechSynthesis.getVoices();
  utterance.voice =
    voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith("es")) ?? null;
  window.speechSynthesis.speak(utterance);
}

function listenButton(text, lang) {
  if (!("speechSynthesis" in window)) return null;
  return h(
    "button",
    {
      type: "button",
      class: "listen",
      "aria-label": `Listen: ${text}`,
      title: "Listen",
      onclick: () => speak(text, lang),
    },
    "Listen",
  );
}

const countryName = (code) => data.countries.find((c) => c.code === code)?.name ?? code;
const countryLang = (code) => data.countries.find((c) => c.code === code)?.speech_lang ?? "es-ES";

function pairTable(pairs, { lang } = {}) {
  return h(
    "table",
    { class: "pairs" },
    h(
      "thead",
      {},
      h("tr", {}, h("th", { scope: "col" }, "Spanish"), h("th", { scope: "col" }, "English")),
    ),
    h(
      "tbody",
      {},
      pairs.map((p) =>
        h(
          "tr",
          {},
          h("td", {}, es(p.es), " ", listenButton(p.es, lang)),
          h("td", {}, p.en, p.note ? h("div", { class: "note" }, p.note) : null),
        ),
      ),
    ),
  );
}

// A lesson table such as a conjugation. Cells are Spanish unless their column
// is listed in english_columns; the first column labels each row.
function formTable(table) {
  const english = new Set(table.english_columns ?? []);
  const cellLang = (i) => (english.has(i) ? "en" : "es");
  return h(
    "table",
    { class: "pairs forms" },
    table.caption ? h("caption", { lang: "es" }, table.caption) : null,
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        table.headers.map((text) => h("th", { scope: "col", lang: "es" }, text || null)),
      ),
    ),
    h(
      "tbody",
      {},
      table.rows.map((row) =>
        h(
          "tr",
          {},
          row.map((text, i) =>
            i === 0
              ? h("th", { scope: "row", lang: cellLang(i) }, text)
              : h("td", { lang: cellLang(i) }, text),
          ),
        ),
      ),
    ),
  );
}

// One practice question. The learner answers, presses Check, and gets
// feedback in a live region; they can change the answer and check again.
function exercise(ex, id) {
  const feedback = h("p", { class: "feedback", "aria-live": "polite" });
  const right = ex.type === "choice" ? ex.options[ex.answer] : ex.answers[0];

  function show(result) {
    const messages = {
      right: "Correct.",
      accents: `Almost: check the accents. The answer is ${right}.`,
      wrong: `Not quite. The answer is ${right}.`,
    };
    feedback.className = `feedback ${result}`;
    feedback.replaceChildren(messages[result], ex.explanation ? ` ${ex.explanation}` : "");
  }

  let field;
  let read;
  if (ex.type === "choice") {
    const inputs = ex.options.map((_, i) =>
      h("input", { type: "radio", name: id, id: `${id}-${i}`, value: String(i) }),
    );
    field = h(
      "div",
      { class: "options" },
      ex.options.map((option, i) => h("label", { for: `${id}-${i}` }, inputs[i], " ", es(option))),
    );
    read = () => {
      const picked = inputs.findIndex((input) => input.checked);
      if (picked < 0) return null;
      return picked === ex.answer ? "right" : "wrong";
    };
  } else {
    const input = h("input", {
      type: "text",
      id: `${id}-answer`,
      lang: "es",
      autocomplete: "off",
      autocapitalize: "off",
      spellcheck: "false",
      "aria-labelledby": `${id}-prompt`,
    });
    field = h("div", { class: "options" }, input);
    read = () => (input.value.trim() ? checkAnswer(input.value, ex.answers) : null);
  }

  const form = h(
    "form",
    { class: "exercise", novalidate: true },
    h(
      "fieldset",
      {},
      h("legend", { class: "prompt", id: `${id}-prompt` }, ex.prompt),
      field,
      h("button", { type: "submit", class: "button secondary" }, "Check"),
    ),
    feedback,
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = read();
    if (result === null) {
      feedback.className = "feedback";
      feedback.textContent =
        ex.type === "choice" ? "Pick an answer first." : "Type an answer first.";
      return;
    }
    show(result);
  });
  return h("li", {}, form);
}

// Views

function home() {
  return [
    h("h1", {}, "Learn Spanish, everywhere it is spoken"),
    h(
      "p",
      { class: "lede" },
      "Lessons for every level, plus the everyday words that change from country to country.",
    ),
    h(
      "div",
      { class: "cards" },
      h(
        "a",
        { class: "card", href: "#/levels" },
        h("h2", {}, "Lessons by level"),
        h("p", {}, `${data.lessons.length} lessons so far, from A1 to C2.`),
      ),
      h(
        "a",
        { class: "card", href: "#/slang" },
        h("h2", {}, "Slang by country"),
        h(
          "p",
          {},
          `${data.slang.length} entries across ${new Set(data.slang.flatMap((s) => s.countries)).size} countries, each with a source.`,
        ),
      ),
    ),
    h(
      "p",
      { class: "notice" },
      "Slang changes fast and varies even inside a country. Every entry cites a published source and shows whether a native speaker has reviewed it yet.",
    ),
  ];
}

function levels() {
  const toReview = reviewCards().length;
  return [
    h("h1", {}, "Lessons by level"),
    h(
      "p",
      { class: "muted" },
      "Levels follow the Common European Framework of Reference (CEFR), from A1 to C2.",
    ),
    toReview > 0
      ? h("p", {}, h("a", { class: "button", href: "#/review" }, `Words to review (${toReview})`))
      : null,
    h(
      "ul",
      { class: "levels" },
      data.levels.map((level) => {
        const count = data.lessons.filter((l) => l.level === level.id).length;
        return h(
          "li",
          {},
          h(
            "a",
            { href: `#/level/${level.id}` },
            h("strong", {}, `${level.id} ${level.name}`),
            h("span", { class: "muted" }, count === 1 ? "1 lesson" : `${count} lessons`),
          ),
          h("p", {}, level.summary),
        );
      }),
    ),
  ];
}

function level(id) {
  const lvl = data.levels.find((l) => l.id === id);
  if (!lvl) return notFound();
  const lessons = data.lessons.filter((l) => l.level === id);
  const done = new Set(loadProgress(store()).done);
  return [
    h("p", { class: "crumbs" }, h("a", { href: "#/levels" }, "Lessons"), " / ", lvl.id),
    h("h1", {}, `${lvl.id} ${lvl.name}`),
    h("p", {}, lvl.summary),
    levelCards(lvl.id).length > 0
      ? h(
          "p",
          {},
          h(
            "a",
            { class: "button", href: `#/practice-level/${lvl.id}` },
            `Practise all ${lvl.id} words (${levelCards(lvl.id).length})`,
          ),
        )
      : null,
    lessons.length === 0
      ? h(
          "p",
          { class: "notice" },
          "No lessons at this level yet. ",
          h(
            "a",
            { href: "https://github.com/TMHSDigital/Spanish-Everywhere/blob/main/CONTRIBUTING.md" },
            "Help write one",
          ),
          ".",
        )
      : h(
          "ol",
          { class: "lessons" },
          lessons.map((l) =>
            h(
              "li",
              {},
              h("a", { href: `#/lesson/${l.id}` }, l.title),
              done.has(l.id) ? h("span", { class: "tag reviewed" }, "Practised") : null,
              l.title_es ? h("span", { class: "muted" }, " ", es(l.title_es)) : null,
              h("p", {}, l.summary),
            ),
          ),
        ),
  ];
}

function lessonVocab(lesson) {
  return lesson.sections.flatMap((s) => [...(s.vocab ?? []), ...(s.examples ?? [])]);
}

function lesson(id) {
  const l = data.lessons.find((x) => x.id === id);
  if (!l) return notFound();
  const hasCards = lessonVocab(l).length > 0;
  return [
    h(
      "p",
      { class: "crumbs" },
      h("a", { href: "#/levels" }, "Lessons"),
      " / ",
      h("a", { href: `#/level/${l.level}` }, l.level),
    ),
    h("h1", {}, l.title),
    l.title_es ? h("p", { class: "subtitle" }, es(l.title_es)) : null,
    h("p", { class: "lede" }, l.summary),
    l.sections.map((s, si) =>
      h(
        "section",
        {},
        h("h2", {}, s.heading),
        (s.body ?? []).map((p) => h("p", {}, p)),
        s.table ? formTable(s.table) : null,
        s.exercises
          ? h(
              "ol",
              { class: "exercises" },
              s.exercises.map((ex, ei) => exercise(ex, `ex-${si}-${ei}`)),
            )
          : null,
        s.vocab ? pairTable(s.vocab) : null,
        s.examples ? pairTable(s.examples) : null,
      ),
    ),
    hasCards
      ? h("p", {}, h("a", { class: "button", href: `#/practice/${l.id}` }, "Practice this lesson"))
      : null,
  ];
}

function practice(id) {
  const l = data.lessons.find((x) => x.id === id);
  if (!l) return notFound();
  return practiceDeck(lessonVocab(l), {
    crumbs: [h("a", { href: `#/lesson/${l.id}` }, l.title), " / Practice"],
    heading: "Practice",
    backLink: h("a", { href: `#/lesson/${l.id}` }, "Back to the lesson"),
    empty: "This lesson has no words to practise yet. ",
    lessonId: l.id,
  });
}

// The cards marked Again and not yet got right, from every lesson: #/review.
function reviewCards() {
  const missed = new Set(loadProgress(store()).missed);
  return uniqueCards(data.lessons.flatMap(lessonVocab)).filter((c) => missed.has(cardKey(c)));
}

function review() {
  return practiceDeck(reviewCards(), {
    crumbs: [h("a", { href: "#/levels" }, "Lessons"), " / Words to review"],
    heading: "Words to review",
    backLink: h("a", { href: "#/levels" }, "Back to the lessons"),
    empty: "Nothing to review yet: words you mark Again in practice will appear here. ",
  });
}

// Every word from one level's lessons in a single deck: #/practice-level/A1.
function practiceLevel(id) {
  const lvl = data.levels.find((l) => l.id === id);
  if (!lvl) return notFound();
  return practiceDeck(levelCards(lvl.id), {
    crumbs: [
      h("a", { href: "#/levels" }, "Lessons"),
      " / ",
      h("a", { href: `#/level/${lvl.id}` }, lvl.id),
      " / Practice",
    ],
    heading: `Practice: all ${lvl.id} words`,
    backLink: h("a", { href: `#/level/${lvl.id}` }, `Back to ${lvl.id}`),
    empty: "This level has no words to practise yet. ",
  });
}

const levelCards = (levelId) =>
  uniqueCards(data.lessons.filter((l) => l.level === levelId).flatMap(lessonVocab));

// The flashcard deck for a list of cards, shared by lessons and levels.
function practiceDeck(cards, { crumbs, heading, backLink, empty, lessonId }) {
  if (cards.length === 0) {
    return [h("h1", {}, heading), h("p", { class: "notice" }, empty, backLink, ".")];
  }
  // `pool` is the list of card numbers this round uses: every card, or only
  // the ones missed last round.
  let pool = cards.map((_, i) => i);
  let deck;
  let revealed = false;

  const shuffleBox = h("input", { type: "checkbox", id: "practice-shuffle", checked: true });
  const englishBox = h("input", { type: "checkbox", id: "practice-english" });
  const front = h("p", { class: "flash-front" });
  const back = h("p", { class: "flash-back" });
  const counter = h("p", { class: "muted" });
  const card = h("div", { class: "flash", "aria-live": "polite" }, front, back);
  const btn = (label, cls, onclick) => h("button", { type: "button", class: cls, onclick }, label);
  const revealBtn = btn("Show answer", "button", () => {
    revealed = true;
    render();
    gotBtn.focus();
  });
  const gotBtn = btn("Got it", "button", () => answer(true));
  const againBtn = btn("Again", "button secondary", () => answer(false));
  const prevBtn = btn("Previous", "button secondary", () => {
    deck = previousCard(deck);
    revealed = false;
    render();
  });
  const sayBtn =
    "speechSynthesis" in window
      ? btn("Listen", "listen", () => speak(cards[pool[deck.order[deck.pos]]].es))
      : null;
  const actions = h("div", { class: "actions" });
  const summary = h("div", { class: "summary", "aria-live": "polite" });

  function restart(newPool) {
    pool = newPool;
    deck = startDeck(pool.length, { shuffle: shuffleBox.checked });
    revealed = false;
    render();
  }
  function answer(knew) {
    deck = markCard(deck, knew);
    revealed = false;
    render();
    (deckDone(deck) ? summary.querySelector("button") : revealBtn)?.focus();
  }

  function render() {
    const done = deckDone(deck);
    card.hidden = done;
    counter.hidden = done;
    summary.hidden = !done;
    if (done) {
      actions.replaceChildren();
      const missed = deck.missed.map((n) => pool[n]);
      // Remember the round in this browser only (see About).
      saveProgress(
        store(),
        recordRound(loadProgress(store()), {
          lessonId,
          cards: pool.map((n) => cards[n]),
          missed: missed.map((n) => cards[n]),
        }),
      );
      summary.replaceChildren(
        h("h2", {}, "Deck finished"),
        h(
          "p",
          {},
          `${pool.length - missed.length} of ${pool.length} right the first time.`,
          missed.length ? ` Words to go over again: ${missed.length}.` : "",
        ),
        missed.length
          ? h(
              "ul",
              { class: "examples" },
              missed.map((n) =>
                h("li", {}, es(cards[n].es), h("span", { class: "muted" }, ` ${cards[n].en}`)),
              ),
            )
          : "",
        h(
          "div",
          { class: "actions" },
          missed.length ? btn("Practise these again", "button", () => restart(missed)) : null,
          btn("Start over with all cards", "button secondary", () =>
            restart(cards.map((_, i) => i)),
          ),
        ),
      );
      return;
    }
    const current = cards[pool[deck.order[deck.pos]]];
    const englishFirst = englishBox.checked;
    front.textContent = englishFirst ? current.en : current.es;
    front.lang = englishFirst ? "en" : "es";
    back.textContent = revealed ? (englishFirst ? current.es : current.en) : "";
    back.lang = englishFirst ? "es" : "en";
    back.hidden = !revealed;
    prevBtn.disabled = deck.pos === 0;
    if (sayBtn) sayBtn.setAttribute("aria-label", `Listen: ${current.es}`);
    // Listen would give the answer away while the English side is showing.
    const listen = englishFirst && !revealed ? null : sayBtn;
    actions.replaceChildren(
      ...[...(revealed ? [gotBtn, againBtn] : [revealBtn]), prevBtn, listen].filter(Boolean),
    );
    const repeats = deck.order.length - pool.length;
    counter.textContent = `Card ${deck.pos + 1} of ${deck.order.length}${
      repeats ? ` (${repeats} to repeat)` : ""
    }`;
  }

  shuffleBox.addEventListener("change", () => restart(pool));
  englishBox.addEventListener("change", () => {
    revealed = false;
    render();
  });
  restart(pool);

  return [
    h("p", { class: "crumbs" }, crumbs),
    h("h1", {}, heading),
    h(
      "p",
      { class: "muted" },
      "Say what each card means, then check. Cards you mark Again come back before the end.",
    ),
    h(
      "div",
      { class: "filters" },
      h("label", { for: "practice-shuffle" }, shuffleBox, " Shuffle"),
      h("label", { for: "practice-english" }, englishBox, " Show English first"),
    ),
    card,
    actions,
    counter,
    summary,
  ];
}

// One slang entry. In the list its heading links to the entry's own page
// (#/word/<id>); on that page the heading is the page's h1.
function slangCard(entry, { page = false } = {}) {
  const lang = countryLang(entry.countries[0]);
  const term = es(entry.term);
  return h(
    "article",
    { class: "slang", id: `slang-${entry.id}` },
    h(
      page ? "h1" : "h2",
      {},
      page ? term : h("a", { href: `#/word/${entry.id}` }, term),
      " ",
      listenButton(entry.term.split(",")[0], lang),
    ),
    h(
      "p",
      { class: "tags" },
      entry.part_of_speech ? h("span", { class: "tag" }, entry.part_of_speech) : null,
      h("span", { class: `tag register-${entry.register}` }, entry.register),
      entry.review.native_speaker
        ? h("span", { class: "tag reviewed" }, "Reviewed by a native speaker")
        : h("span", { class: "tag unreviewed" }, "Awaiting native speaker review"),
    ),
    h("p", {}, entry.meaning_en),
    h(
      "p",
      { class: "where" },
      "Used in: ",
      entry.countries.map((code, i) => [
        i > 0 ? ", " : null,
        h("a", { href: `#/slang/${code}` }, countryName(code)),
      ]),
    ),
    h(
      "ul",
      { class: "examples" },
      entry.examples.map((ex) =>
        h("li", {}, es(ex.es), h("span", { class: "muted" }, ` ${ex.en}`)),
      ),
    ),
    entry.see_also?.length
      ? h(
          "p",
          { class: "muted" },
          "See also: ",
          entry.see_also.map((id, i) => {
            const other = data.slang.find((s) => s.id === id);
            return [
              i > 0 ? ", " : null,
              h(
                "a",
                { href: `#/word/${id}` },
                other ? `${other.term} (${other.meaning_en.split(".")[0]})` : id,
              ),
            ];
          }),
        )
      : null,
    h(
      "p",
      { class: "sources" },
      "Source: ",
      entry.sources.map((s, i) => [
        i > 0 ? "; " : null,
        h("a", { href: s.url, rel: "noopener noreferrer", target: "_blank" }, s.name),
      ]),
    ),
    h(
      "p",
      { class: "review-link" },
      h(
        "a",
        { href: correctionUrl(entry), rel: "noopener noreferrer", target: "_blank" },
        entry.review.native_speaker
          ? "Spotted a mistake? Tell us"
          : "Is this right where you're from? Tell us",
      ),
    ),
  );
}

function slang(code) {
  const country = code ? data.countries.find((c) => c.code === code) : undefined;
  if (code && !country) return notFound();

  const list = h("div", { class: "slang-list" });
  const search = h("input", {
    type: "search",
    id: "slang-search",
    placeholder: "Search words, meanings and examples",
    autocomplete: "off",
  });
  const select = h(
    "select",
    { id: "slang-country" },
    h("option", { value: "" }, "All countries"),
    data.countries.map((c) => {
      const n = data.slang.filter((s) => s.countries.includes(c.code)).length;
      return h("option", { value: c.code, selected: c.code === code }, `${c.name} (${n})`);
    }),
  );
  select.addEventListener("change", () => {
    location.hash = select.value ? `#/slang/${select.value}` : "#/slang";
  });

  function render() {
    const entries = data.slang.filter((s) => matchesSlang(s, search.value, code));
    list.replaceChildren(
      ...(entries.length
        ? entries.map(slangCard)
        : [
            h(
              "p",
              { class: "notice" },
              "Nothing here yet. Know a word that belongs? See the contributing guide on GitHub.",
            ),
          ]),
    );
  }
  search.addEventListener("input", render);
  render();

  return [
    h("h1", {}, country ? `Slang from ${country.name}` : "Slang by country"),
    h(
      "p",
      { class: "muted" },
      "Every entry names the countries where it is used and cites a published source. Entries marked as awaiting review have not been checked by a native speaker yet.",
    ),
    h(
      "div",
      { class: "filters" },
      h("label", { for: "slang-country" }, "Country"),
      select,
      h("label", { for: "slang-search" }, "Search"),
      search,
    ),
    list,
  ];
}

// The page for one slang entry: #/word/<id>, for sharing and "See also" links.
function word(id) {
  const entry = data.slang.find((s) => s.id === id);
  if (!entry) return notFound();
  return [
    h(
      "p",
      { class: "crumbs" },
      h("a", { href: "#/slang" }, "Slang"),
      " / ",
      entry.countries.map((code, i) => [
        i > 0 ? ", " : null,
        h("a", { href: `#/slang/${code}` }, countryName(code)),
      ]),
    ),
    slangCard(entry, { page: true }),
  ];
}

function about() {
  return [
    h("h1", {}, "About"),
    h(
      "p",
      {},
      "Spanish Everywhere is a free, open-source way to learn Spanish. Lessons are grouped by CEFR level. Slang is grouped by country, because the same word can mean different things in Mexico, Spain or Argentina.",
    ),
    h("h2", {}, "How accuracy works"),
    h(
      "ul",
      {},
      h(
        "li",
        {},
        "Every slang entry must cite at least one published source, such as a dictionary.",
      ),
      h(
        "li",
        {},
        "Native speakers can mark an entry as reviewed, or correct it, through a pull request.",
      ),
      h("li", {}, "Automated checks reject entries with a missing source, country or example."),
    ),
    h(
      "p",
      {},
      "Found a mistake? ",
      h(
        "a",
        { href: "https://github.com/TMHSDigital/Spanish-Everywhere/issues/new/choose" },
        "Open an issue",
      ),
      " or send a pull request.",
    ),
    progressSection(),
  ];
}

// What the site remembers, and a way to forget it.
function progressSection() {
  const saved = loadProgress(store());
  const status = h("p", { "aria-live": "polite" });
  const forget = h(
    "button",
    {
      type: "button",
      class: "button secondary",
      disabled: saved.done.length === 0 && saved.missed.length === 0,
    },
    "Forget my progress",
  );
  forget.addEventListener("click", () => {
    status.textContent = forgetProgress(store())
      ? "Your progress has been forgotten."
      : "This browser does not allow the site to store anything, so there was nothing to forget.";
    forget.disabled = true;
  });
  return [
    h("h2", {}, "Your progress"),
    h(
      "p",
      {},
      "To show which lessons you have practised and which words to review, the site remembers two things: the lessons whose practice deck you finished, and the words you marked Again and have not got right since. They are kept only in this browser and are never sent anywhere. There are no accounts, cookies or analytics.",
    ),
    h(
      "p",
      { class: "muted" },
      `Remembered now: ${saved.done.length} practised ${saved.done.length === 1 ? "lesson" : "lessons"}, ${saved.missed.length} ${saved.missed.length === 1 ? "word" : "words"} to review.`,
    ),
    h("p", {}, forget),
    status,
  ];
}

// localStorage, or null where the browser blocks it.
function store() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function notFound() {
  return [h("h1", {}, "Page not found"), h("p", {}, h("a", { href: "#/" }, "Back to the start"))];
}

// Router

// The hash of the view on screen, so an in-page link can be undone.
let shownHash;
let firstRender = true;

function route() {
  const target = parseRoute(location.hash);
  if (target.inPage && shownHash !== undefined) {
    // An in-page link such as "Skip to content": keep the current view,
    // move focus to the target, and put the view's own hash back.
    const el = document.getElementById(target.anchor);
    if (el) {
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.focus();
    }
    history.replaceState(null, "", shownHash || location.pathname);
    return;
  }
  const { page, arg, anchor } = target.inPage ? {} : target;
  shownHash = target.inPage ? "" : location.hash;
  const views = {
    undefined: home,
    levels,
    level: () => level(arg),
    lesson: () => lesson(arg),
    practice: () => practice(arg),
    "practice-level": () => practiceLevel(arg),
    review,
    slang: () => slang(arg),
    word: () => word(arg),
    about,
  };
  // Own keys only, so "#/constructor" or "#/__proto__" is not a page.
  const view = Object.hasOwn(views, String(page)) ? views[page] : notFound;
  main.replaceChildren(...[view()].flat(Infinity).filter(Boolean));
  for (const link of document.querySelectorAll("[data-nav]")) {
    const active =
      link.dataset.nav === page ||
      (page === "level" ||
      page === "lesson" ||
      page === "practice" ||
      page === "practice-level" ||
      page === "review"
        ? link.dataset.nav === "levels"
        : false) ||
      (page === "word" && link.dataset.nav === "slang");
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  // The heading's text without any button in it (such as Listen).
  const h1 = main.querySelector("h1");
  const title = h1
    ? [...h1.childNodes]
        .filter((node) => node.nodeName !== "BUTTON")
        .map((node) => node.textContent)
        .join("")
        .trim()
    : undefined;
  document.title = title && page ? `${title} | Spanish Everywhere` : "Spanish Everywhere";
  // After navigating, put focus on the new heading so keyboard and screen
  // reader users land on the new page. Not on first load: that would
  // steal focus from the browser.
  const heading = main.querySelector("h1");
  if (!firstRender && heading) {
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }
  firstRender = false;
  if (anchor) document.getElementById(anchor)?.scrollIntoView();
  else window.scrollTo(0, 0);
}

async function start() {
  try {
    const names = ["levels", "countries", "lessons", "slang"];
    const loaded = await Promise.all(
      names.map((name) =>
        fetch(`data/${name}.json${DATA_VERSION}`).then((r) => {
          if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
          return r.json();
        }),
      ),
    );
    names.forEach((name, i) => {
      data[name] = loaded[i];
    });
  } catch (err) {
    main.replaceChildren(
      h("p", { class: "notice" }, `Could not load the lessons (${err.message}).`),
    );
    return;
  }
  window.addEventListener("hashchange", route);
  route();
}

start();
