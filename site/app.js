// Spanish Everywhere: a small hash-routed app over the JSON in data/.
// Every piece of content is set with textContent, never innerHTML, so text
// from a contribution can never run as code.

import {
  cardKey,
  checkAnswer,
  clearDeckState,
  correctionUrl,
  deckDone,
  deckMinutes,
  forgetProgress,
  loadDeckState,
  loadProgress,
  markCard,
  matchesSlang,
  parseRoute,
  previousCard,
  recordRound,
  saveDeckState,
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

// The accent lessons and decks are read in: the learner's choice, kept in
// this browser, or Spain's by default. Slang is always read in the voice of
// its first country.
const VOICE_KEY = "spanish-everywhere:voice";
const ACCENTS = [
  ["es-ES", "Spain"],
  ["es-MX", "Mexico"],
  ["es-US", "the United States"],
  ["es-AR", "Argentina"],
  ["es-CO", "Colombia"],
];

function lessonLang() {
  try {
    const saved = store()?.getItem(VOICE_KEY);
    return ACCENTS.some(([code]) => code === saved) ? saved : "es-ES";
  } catch {
    return "es-ES";
  }
}

function accentPicker() {
  if (!("speechSynthesis" in window)) return null;
  const current = lessonLang();
  const select = h(
    "select",
    { id: "voice-accent" },
    ACCENTS.map(([code, name]) => h("option", { value: code, selected: code === current }, name)),
  );
  select.value = current;
  select.addEventListener("change", () => {
    try {
      store()?.setItem(VOICE_KEY, select.value);
    } catch {
      // Storage blocked: the choice lasts only for this page.
    }
    chosenLang = select.value;
  });
  return h(
    "p",
    { class: "accent" },
    h("label", { for: "voice-accent" }, "Listen with an accent from "),
    select,
    h("span", { class: "note" }, " Your browser reads it with the closest voice it has."),
  );
}

// Set when the picker changes, so a blocked storage still honours it.
let chosenLang = null;

function speak(text, lang = chosenLang ?? lessonLang()) {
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
function exercise(ex, id, onResult) {
  const feedback = h("p", { class: "feedback", "aria-live": "polite" });
  const right = ex.type === "choice" ? ex.options[ex.answer] : ex.answers[0];

  function show(result) {
    // End the sentence once: an answer may already end in . ? or !
    const answer = /[.?!]$/.test(right) ? right : `${right}.`;
    const messages = {
      right: "Correct.",
      accents: `Almost: check the accents. The answer is ${answer}`,
      wrong: `Not quite. The answer is ${answer}`,
    };
    feedback.className = `feedback ${result}`;
    feedback.replaceChildren(messages[result], ex.explanation ? ` ${ex.explanation}` : "");
    onResult?.(result);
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

// Lines and stops. Each level is a line with its own colour (the
// line-a1 ... line-c2 classes in styles.css); each lesson is a stop on it.

const lineClass = (levelId) => `line-${levelId.toLowerCase()}`;
const lessonsIn = (levelId) => data.lessons.filter((l) => l.level === levelId);
const practised = () => new Set(loadProgress(store()).done);
// The first lesson, in level order, not yet practised.
const nextLesson = (done) => data.lessons.find((l) => !done.has(l.id));
const lessonAfter = (id) => data.lessons[data.lessons.findIndex((l) => l.id === id) + 1];
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function badge(levelId, { big = false, link = false } = {}) {
  return h(
    link ? "a" : "span",
    {
      class: `badge ${lineClass(levelId)}${big ? " big" : ""}`,
      href: link ? `#/level/${levelId}` : undefined,
      "aria-label": link ? `Level ${levelId}` : undefined,
    },
    levelId,
  );
}

// One lesson's stop on a strip: filled once practised, ringed when current.
function stop(l, { done, current }) {
  return h(
    "a",
    {
      href: `#/lesson/${l.id}`,
      class: done.has(l.id) ? "stop done" : "stop",
      "aria-current": l.id === current ? "step" : undefined,
      title: l.title,
    },
    h(
      "span",
      { class: "sr" },
      l.title,
      done.has(l.id) ? " (practised)" : "",
      l.id === current ? " (you are here)" : "",
    ),
  );
}

// A level's lessons as a horizontal line of stops.
function lineStrip(levelId, { done, current, labels = false }) {
  return h(
    "ol",
    { class: `strip ${lineClass(levelId)}`, "aria-label": `${levelId} line` },
    lessonsIn(levelId).map((l) =>
      h(
        "li",
        {},
        stop(l, { done, current }),
        labels ? h("span", { class: "stop-label", "aria-hidden": "true" }, shortTitle(l)) : null,
      ),
    ),
  );
}

// A lesson's title up to any colon: "Por or para?", "Yesterday".
const shortTitle = (l) => l.title.split(":")[0].trim();

// A level's lessons as a vertical route, as on the map inside a train.
function routeMap(lessons, done, { detail = false } = {}) {
  return h(
    "ol",
    { class: detail ? "route lessons" : "route" },
    lessons.map((l) => {
      const words = lessonVocab(l).length;
      return h(
        "li",
        {},
        h("span", { class: done.has(l.id) ? "stop done" : "stop", "aria-hidden": "true" }),
        h(
          "p",
          { class: "title" },
          h("a", { href: `#/lesson/${l.id}` }, l.title),
          done.has(l.id) ? h("span", { class: "tag practised" }, "Practised") : null,
        ),
        l.title_es ? h("p", { class: "title-es" }, es(l.title_es)) : null,
        detail ? h("p", {}, l.summary) : null,
        detail && words
          ? h(
              "p",
              { class: "len" },
              `${plural(words, "word", "words")} to practise, about ${deckMinutes(words)} min`,
            )
          : null,
      );
    }),
  );
}

// Countries grouped by region, each a link to its words.
const REGIONS = [
  ["Mexico and Central America", ["North America", "Central America"]],
  ["Caribbean", ["Caribbean"]],
  ["Andes", ["Andes"]],
  ["Southern Cone", ["Southern Cone"]],
  ["Spain", ["Europe"]],
  ["Africa", ["Africa"]],
];

function countryStations(selected) {
  const count = (code) => data.slang.filter((s) => s.countries.includes(code)).length;
  const placed = new Set(REGIONS.flatMap(([, groups]) => groups));
  const regions = [
    ...REGIONS.map(([label, groups]) => [
      label,
      data.countries.filter((c) => groups.includes(c.group)),
    ]),
    ["Elsewhere", data.countries.filter((c) => !placed.has(c.group))],
  ].filter(([, list]) => list.length > 0);
  return h(
    "div",
    { class: "regions" },
    regions.map(([label, list]) =>
      h(
        "div",
        { class: "region" },
        h("h3", {}, label),
        h(
          "ul",
          { class: "stations" },
          list.map((c) => {
            const n = count(c.code);
            return h(
              "li",
              {},
              h(
                "a",
                {
                  class: n ? "stn" : "stn empty",
                  href: `#/slang/${c.code}`,
                  "aria-current": c.code === selected ? "page" : undefined,
                  "aria-label": `${c.name}: ${plural(n, "word", "words")}`,
                  title: c.name,
                },
                h("span", { class: "code", "aria-hidden": "true" }, c.code),
                h("span", { class: "name", "aria-hidden": "true" }, c.name),
                h("span", { class: "n", "aria-hidden": "true" }, String(n)),
              ),
            );
          }),
        ),
      ),
    ),
  );
}

// Views

function home() {
  const done = practised();
  const next = nextLesson(done);
  const toReview = reviewCards().length;
  const countries = new Set(data.slang.flatMap((s) => s.countries)).size;
  return h(
    "div",
    { class: "home" },
    h(
      "div",
      { class: "intro" },
      h("h1", {}, "Learn Spanish, everywhere it is spoken"),
      h(
        "p",
        { class: "lede" },
        "Six levels, A1 to C2, drawn as lines: each stop is a lesson. Plus the everyday words that change from country to country.",
      ),
    ),
    // Next stop comes first in reading order, so on a phone it is on the
    // first screen; on a wide screen it sits beside the network.
    h(
      "aside",
      { class: "trip" },
      h("section", { class: "next-panel" }, nextStop(done, next)),
      h(
        "section",
        { class: "so-far" },
        h("h2", {}, "Your trip so far"),
        h(
          "dl",
          { class: "stats" },
          h(
            "div",
            {},
            h("dt", {}, "Stops visited"),
            h("dd", {}, `${done.size} of ${data.lessons.length}`),
          ),
          h(
            "div",
            {},
            h("dt", {}, "Words to review"),
            h(
              "dd",
              {},
              toReview ? h("a", { href: "#/review" }, `Words to review (${toReview})`) : "None yet",
            ),
          ),
          h(
            "div",
            {},
            h("dt", {}, "Words by country"),
            h(
              "dd",
              {},
              h(
                "a",
                { href: "#/slang" },
                `${data.slang.length} in ${plural(countries, "country", "countries")}`,
              ),
            ),
          ),
        ),
      ),
    ),
    h(
      "section",
      { class: "network-wrap", "aria-labelledby": "network-heading" },
      h("h2", { id: "network-heading", class: "sr" }, "Lessons by level"),
      h(
        "ul",
        { class: "network" },
        data.levels.map((lv) => {
          const n = lessonsIn(lv.id).length;
          const current = next?.level === lv.id;
          return h(
            "li",
            { class: `net-row ${lineClass(lv.id)}${current ? " current" : ""}` },
            badge(lv.id, { link: true }),
            h(
              "div",
              { class: "net-name" },
              h("a", { href: `#/level/${lv.id}` }, lv.name),
              h("span", { class: "muted" }, plural(n, "lesson", "lessons")),
            ),
            n
              ? lineStrip(lv.id, { done, current: next?.id, labels: current })
              : h("span", { class: "empty-line" }, "No lessons yet"),
            current
              ? h(
                  "p",
                  { class: "here-label", "aria-hidden": "true" },
                  `Next stop: ${shortTitle(next)}`,
                )
              : null,
          );
        }),
      ),
      h(
        "p",
        { class: "network-note" },
        `${data.lessons.length} lessons so far. Filled stops are lessons you have practised; the ringed stop is your next one.`,
      ),
    ),
    h(
      "section",
      { class: "band", "aria-labelledby": "countries-heading" },
      h("h2", { id: "countries-heading" }, h("a", { href: "#/slang" }, "Words by country")),
      h(
        "p",
        { class: "note" },
        `${plural(data.slang.length, "word", "words")} across ${plural(countries, "country", "countries")}, each with a published source.`,
      ),
      countryStations(),
    ),
  );
}

function nextStop(done, next) {
  if (!next) {
    return [
      h("h2", {}, "Every stop visited"),
      h(
        "p",
        {},
        "You have practised every lesson so far. Go over the words you missed, or explore words by country.",
      ),
    ];
  }
  const words = lessonVocab(next).length;
  return h(
    "div",
    { class: `next ${lineClass(next.level)}` },
    h("h2", {}, done.size ? "Next stop" : "Start here"),
    badge(next.level),
    h("p", { class: "next-title" }, h("a", { href: `#/lesson/${next.id}` }, next.title)),
    next.title_es ? h("p", { class: "next-es" }, es(next.title_es)) : null,
    words
      ? h(
          "p",
          { class: "len" },
          `${plural(words, "word", "words")}, about ${deckMinutes(words)} min of practice`,
        )
      : null,
    h(
      "a",
      { class: "button on-line", href: `#/lesson/${next.id}` },
      done.size ? "Continue" : "Start the first lesson",
    ),
  );
}

function levels() {
  const done = practised();
  const toReview = reviewCards().length;
  return [
    h("h1", {}, "Lessons by level"),
    h(
      "p",
      { class: "lede" },
      "Six lines, following the Common European Framework of Reference (CEFR) from A1 to C2. Each stop is a lesson.",
    ),
    toReview > 0
      ? h("p", {}, h("a", { class: "button", href: "#/review" }, `Words to review (${toReview})`))
      : null,
    data.levels.map((lv) => {
      const lessons = lessonsIn(lv.id);
      return h(
        "section",
        { class: `level-block ${lineClass(lv.id)}` },
        h(
          "div",
          { class: "level-head" },
          badge(lv.id),
          h("h2", {}, h("a", { href: `#/level/${lv.id}` }, lv.name)),
        ),
        h(
          "p",
          {},
          lv.summary,
          " ",
          h(
            "span",
            { class: "len" },
            `${plural(lessons.length, "lesson", "lessons")}, ${plural(levelCards(lv.id).length, "word", "words")}`,
          ),
        ),
        lessons.length
          ? routeMap(lessons, done)
          : h("p", { class: "note" }, "No lessons at this level yet."),
      );
    }),
  ];
}

function level(id) {
  const lvl = data.levels.find((l) => l.id === id);
  if (!lvl) return notFound();
  const lessons = lessonsIn(id);
  const done = practised();
  const words = levelCards(id).length;
  const next = lessons.find((l) => !done.has(l.id));
  const started = lessons.some((l) => done.has(l.id));
  return h(
    "div",
    { class: lineClass(id) },
    h("p", { class: "crumbs" }, h("a", { href: "#/levels" }, "Lessons"), " / ", lvl.id),
    h(
      "div",
      { class: "level-head" },
      badge(id, { big: true }),
      h("h1", {}, h("span", { class: "sr" }, `${lvl.id} `), lvl.name),
    ),
    h("p", { class: "lede" }, lvl.summary),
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
      : [
          h(
            "p",
            { class: "len" },
            `${plural(lessons.length, "lesson", "lessons")}, ${plural(words, "word", "words")}`,
          ),
          h(
            "div",
            { class: "actions" },
            next
              ? h(
                  "a",
                  { class: "button on-line", href: `#/lesson/${next.id}` },
                  `${started ? "Continue" : "Start"}: ${next.title}`,
                )
              : null,
            words
              ? h(
                  "a",
                  { class: "button secondary", href: `#/practice-level/${id}` },
                  `Practise all ${id} words (${words})`,
                )
              : null,
          ),
          routeMap(lessons, done, { detail: true }),
        ],
  );
}

function lessonVocab(lesson) {
  return lesson.sections.flatMap((s) => [...(s.vocab ?? []), ...(s.examples ?? [])]);
}

// A section's exercises, with a running count of the ones answered right.
function exerciseList(exercises, si) {
  const results = new Map();
  const tally = h("p", { class: "tally" });
  const record = (ei, result) => {
    results.set(ei, result === "right");
    const right = [...results.values()].filter(Boolean).length;
    tally.textContent = `${right} of ${exercises.length} right so far.`;
  };
  return [
    h(
      "ol",
      { class: "exercises" },
      exercises.map((ex, ei) => exercise(ex, `ex-${si}-${ei}`, (result) => record(ei, result))),
    ),
    tally,
  ];
}

function lesson(id) {
  const l = data.lessons.find((x) => x.id === id);
  if (!l) return notFound();
  const done = practised();
  const stops = lessonsIn(l.level);
  const cards = lessonVocab(l).length;
  const after = lessonAfter(l.id);
  const practiseLink = () =>
    cards
      ? h(
          "a",
          { class: "button on-line", href: `#/practice/${l.id}` },
          `Practise this lesson (${cards} cards)`,
        )
      : null;
  return h(
    "article",
    { class: `lesson ${lineClass(l.level)}` },
    h(
      "p",
      { class: "crumbs" },
      h("a", { href: "#/levels" }, "Lessons"),
      " / ",
      h("a", { href: `#/level/${l.level}` }, l.level),
    ),
    h(
      "div",
      { class: "lesson-head" },
      badge(l.level),
      lineStrip(l.level, { done, current: l.id }),
      h("p", { class: "where-on-line" }, `Stop ${stops.indexOf(l) + 1} of ${stops.length}`),
    ),
    h("h1", {}, l.title),
    l.title_es ? h("p", { class: "subtitle" }, es(l.title_es)) : null,
    h("p", { class: "lede" }, l.summary),
    cards
      ? h(
          "div",
          { class: "actions" },
          practiseLink(),
          h("span", { class: "len" }, `about ${deckMinutes(cards)} min`),
        )
      : null,
    accentPicker(),
    l.sections.map((s, si) =>
      h(
        "section",
        {},
        h("h2", {}, s.heading),
        (s.body ?? []).map((p) => h("p", {}, p)),
        s.table ? formTable(s.table) : null,
        s.exercises ? exerciseList(s.exercises, si) : null,
        s.vocab ? pairTable(s.vocab) : null,
        s.examples ? pairTable(s.examples) : null,
      ),
    ),
    h(
      "div",
      { class: "actions" },
      practiseLink(),
      after
        ? h(
            "a",
            { class: "button secondary", href: `#/lesson/${after.id}` },
            `Next stop: ${after.title}`,
          )
        : null,
    ),
  );
}

function practice(id) {
  const l = data.lessons.find((x) => x.id === id);
  if (!l) return notFound();
  return practiceDeck(lessonVocab(l), {
    crumbs: [h("a", { href: `#/lesson/${l.id}` }, l.title), " / Practice"],
    heading: `Practice: ${l.title}`,
    backLink: h("a", { href: `#/lesson/${l.id}` }, "Back to the lesson"),
    empty: "This lesson has no words to practise yet. ",
    lessonId: l.id,
    deckId: `practice/${l.id}`,
    line: l.level,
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
    deckId: "review",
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
    deckId: `practice-level/${lvl.id}`,
    line: lvl.id,
  });
}

const levelCards = (levelId) => uniqueCards(lessonsIn(levelId).flatMap(lessonVocab));

// Decks up to this size show one dot per card; longer ones a filling bar.
const MAX_DOTS = 30;

// The flashcard deck for a list of cards, shared by lessons and levels.
function practiceDeck(cards, { crumbs, heading, backLink, empty, lessonId, deckId, line }) {
  const wrap = (...children) =>
    h("div", { class: line ? `deck ${lineClass(line)}` : "deck" }, children);
  if (cards.length === 0) {
    return wrap(h("h1", {}, heading), h("p", { class: "notice" }, empty, backLink, "."));
  }
  // `pool` is the list of card numbers this round uses: every card, or only
  // the ones missed last round. An unfinished deck from earlier in this tab
  // carries on where it stopped.
  const saved = loadDeckState(session(), deckId, cards.length);
  let pool = saved?.pool ?? cards.map((_, i) => i);
  let deck = saved?.deck;
  let revealed = false;

  const shuffleBox = h("input", { type: "checkbox", id: "practice-shuffle", checked: true });
  const englishBox = h("input", { type: "checkbox", id: "practice-english" });
  const front = h("p", { class: "flash-front" });
  const back = h("p", { class: "flash-back" });
  const counter = h("p", { class: "muted" });
  const status = h("p", { class: "sr", "aria-live": "polite" });
  const track = h("div", { class: "deck-track", "aria-hidden": "true" });
  const card = h("div", { class: "flash" }, front, back);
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
  const resumed = saved
    ? h(
        "p",
        { class: "note" },
        "Picked up where you left off. ",
        btn("Start over", "button secondary", () => {
          resumed.hidden = true;
          restart(cards.map((_, i) => i));
        }),
      )
    : null;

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

  function drawTrack() {
    const total = deck.order.length;
    if (total <= MAX_DOTS) {
      track.className = "deck-track stops";
      track.replaceChildren(
        ...deck.order.map((_, i) =>
          h("span", { class: i < deck.pos ? "dot done" : i === deck.pos ? "dot here" : "dot" }),
        ),
      );
    } else {
      track.className = "deck-track";
      track.replaceChildren(
        h("span", { class: "fill", style: `width: ${((deck.pos / total) * 100).toFixed(1)}%` }),
      );
    }
  }

  function render() {
    const done = deckDone(deck);
    card.hidden = done;
    counter.hidden = done;
    track.hidden = done;
    summary.hidden = !done;
    if (done) {
      clearDeckState(session());
      actions.replaceChildren();
      status.textContent = "";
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
      const after = lessonId ? lessonAfter(lessonId) : undefined;
      summary.replaceChildren(
        h("h2", {}, "Deck finished"),
        h(
          "p",
          { class: "score" },
          h("strong", {}, `${pool.length - missed.length} of ${pool.length}`),
          " right the first time.",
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
          after
            ? h(
                "a",
                {
                  class: `button ${missed.length ? "secondary" : "on-line"}`,
                  href: `#/lesson/${after.id}`,
                },
                `Next stop: ${after.title}`,
              )
            : null,
          btn("Start over with all cards", "button secondary", () =>
            restart(cards.map((_, i) => i)),
          ),
        ),
      );
      return;
    }
    saveDeckState(session(), deckId, { cardCount: cards.length, pool, deck });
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
    drawTrack();
    const repeats = deck.order.length - pool.length;
    counter.textContent = `Card ${deck.pos + 1} of ${deck.order.length}${
      repeats ? ` (${repeats} to repeat)` : ""
    }`;
    status.textContent = revealed
      ? back.textContent
      : `Card ${deck.pos + 1} of ${deck.order.length}: ${front.textContent}`;
  }

  // Keys while this deck is on screen: Space shows the answer, 1 and 2
  // answer Got it and Again, the left arrow goes back one card.
  keyHandler = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || deckDone(deck)) return;
    const tag = event.target?.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    const press = {
      " ": !revealed && tag !== "BUTTON" && tag !== "A" ? revealBtn : null,
      1: revealed ? gotBtn : null,
      2: revealed ? againBtn : null,
      ArrowLeft: deck.pos > 0 ? prevBtn : null,
    }[event.key];
    if (press) {
      event.preventDefault?.();
      press.click();
    }
  };

  shuffleBox.addEventListener("change", () => restart(pool));
  englishBox.addEventListener("change", () => {
    revealed = false;
    render();
  });
  if (deck) render();
  else restart(pool);

  return wrap(
    h("p", { class: "crumbs" }, crumbs),
    h("h1", {}, heading),
    h(
      "p",
      { class: "len" },
      `${plural(cards.length, "card", "cards")}, about ${deckMinutes(cards.length)} min`,
    ),
    h(
      "p",
      {},
      "Say what each card means, then show the answer. Cards you mark Again come back before the end.",
    ),
    h(
      "div",
      { class: "filters" },
      h("label", { for: "practice-shuffle" }, shuffleBox, " Shuffle"),
      h("label", { for: "practice-english" }, englishBox, " Show English first"),
    ),
    accentPicker(),
    resumed,
    track,
    card,
    actions,
    h(
      "p",
      { class: "hint" },
      "Keys: ",
      h("kbd", {}, "Space"),
      " show answer, ",
      h("kbd", {}, "1"),
      " got it, ",
      h("kbd", {}, "2"),
      " again, ",
      h("kbd", {}, "←"),
      " previous.",
    ),
    status,
    counter,
    summary,
  );
}

// A short tag once a native speaker has checked the entry. Entries not yet
// checked carry no mark; the note at the top of the list says so.
function reviewDot(entry) {
  return entry.review.native_speaker
    ? h("span", { class: "tag reviewed" }, "Checked by a native speaker")
    : null;
}

// One slang entry in a list: the term, its meaning and where it is used.
// The full entry, with examples and sources, is on its own page.
function slangCard(entry) {
  const lang = countryLang(entry.countries[0]);
  return h(
    "article",
    { class: "slang", id: `slang-${entry.id}` },
    h(
      "h2",
      {},
      h("a", { href: `#/word/${entry.id}` }, es(entry.term)),
      listenButton(entry.term.split(",")[0], lang),
      reviewDot(entry),
    ),
    h(
      "p",
      { class: "meaning" },
      entry.meaning_en,
      entry.caution
        ? [" ", h("span", { class: "tag caution" }, "Vulgar meaning somewhere: see the entry")]
        : null,
    ),
    h(
      "p",
      { class: "where" },
      h("span", { class: "sr" }, "Used in: "),
      entry.countries.map((code) =>
        h("a", { href: `#/slang/${code}`, title: countryName(code) }, h("abbr", {}, code)),
      ),
    ),
  );
}

// One slang entry on its own page: #/word/<id>.
function slangEntry(entry) {
  const lang = countryLang(entry.countries[0]);
  return h(
    "article",
    { class: "slang word-page", id: `slang-${entry.id}` },
    h("h1", { class: "term" }, es(entry.term), " ", listenButton(entry.term.split(",")[0], lang)),
    h(
      "p",
      { class: "tags" },
      entry.part_of_speech ? h("span", { class: "tag" }, entry.part_of_speech) : null,
      h("span", { class: `tag register-${entry.register}` }, entry.register),
      entry.review.native_speaker
        ? h("span", { class: "tag reviewed" }, "Reviewed by a native speaker")
        : h("span", { class: "tag unreviewed" }, "Awaiting native speaker review"),
    ),
    h("p", { class: "meaning" }, entry.meaning_en),
    entry.caution
      ? h("p", { class: "caution" }, h("strong", {}, "Take care: "), entry.caution)
      : null,
    h(
      "p",
      { class: "where" },
      "Used in: ",
      entry.countries.map((code, i) => [
        i > 0 ? ", " : null,
        h("a", { href: `#/slang/${code}` }, countryName(code)),
      ]),
    ),
    h("h2", {}, "Examples"),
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

  const reviewed = data.slang.filter((s) => s.review.native_speaker).length;
  const list = h("div", { class: "slang-list" });
  const search = h("input", {
    type: "search",
    id: "slang-search",
    placeholder: "Search words, meanings and examples",
    autocomplete: "off",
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
              search.value.trim()
                ? "No word matches that search. Try fewer letters, or another country."
                : "Nothing here yet. Know a word that belongs? See the contributing guide on GitHub.",
            ),
          ]),
    );
  }
  search.addEventListener("input", render);
  render();

  return [
    h("h1", {}, country ? `Words from ${country.name}` : "Words by country"),
    h(
      "p",
      { class: "lede" },
      "Slang, and everyday words that change from country to country. Each names where it is used and cites a published source.",
    ),
    h(
      "p",
      { class: "notice" },
      "Slang changes fast and varies even inside a country. ",
      reviewed === 0
        ? "No word here has been checked by a native speaker yet: if one is wrong where you are from, tell us on its page."
        : `${reviewed} of ${data.slang.length} words have been checked by a native speaker and are marked as such; the others rely on their published source alone.`,
    ),
    h("h2", {}, "Pick a country"),
    country ? h("p", {}, h("a", { href: "#/slang" }, "Show every country")) : null,
    countryStations(code),
    h("div", { class: "word-tools" }, h("label", { for: "slang-search" }, "Search"), search),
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
      h("a", { href: "#/slang" }, "Words by country"),
      " / ",
      entry.countries.map((code, i) => [
        i > 0 ? ", " : null,
        h("a", { href: `#/slang/${code}` }, countryName(code)),
      ]),
    ),
    slangEntry(entry),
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
      "To show which lessons you have practised and which words to review, the site remembers two things: the lessons whose practice deck you finished, and the words you marked Again and have not got right since. They are kept only in this browser and are never sent anywhere. There are no accounts, cookies or analytics. If you pick an accent for Listen, that choice is kept here too. A practice deck you leave half way is also kept, so you can pick it up again, but only until you close the tab.",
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

// sessionStorage (this tab only), or null where the browser blocks it.
function session() {
  try {
    return globalThis.sessionStorage ?? null;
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
// Keyboard shortcuts for the view on screen (only the practice deck has
// any); every route change clears them.
let keyHandler = null;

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
  keyHandler = null;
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
  window.addEventListener("keydown", (event) => keyHandler?.(event));
  route();
}

start();
