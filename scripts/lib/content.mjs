// Loads and validates everything under content/. No dependencies: the rules
// are plain checks, so a failing entry gets a message a contributor can act on.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative } from "node:path";

export const REGISTERS = ["neutral", "informal", "vulgar"];
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function readJson(file, errors, root) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    errors.push(`${relative(root, file)}: not valid JSON (${err.message})`);
    return undefined;
  }
}

function listJson(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listJson(full));
    else if (name.endsWith(".json")) out.push(full);
  }
  return out;
}

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isText = (v) => typeof v === "string" && v.trim().length > 0;

function checkKeys(where, obj, required, optional, errors) {
  if (!isObject(obj)) {
    errors.push(`${where}: must be an object`);
    return false;
  }
  for (const key of required) {
    if (!(key in obj)) errors.push(`${where}: missing "${key}"`);
  }
  for (const key of Object.keys(obj)) {
    if (!required.includes(key) && !optional.includes(key)) {
      errors.push(`${where}: unknown field "${key}"`);
    }
  }
  return true;
}

function checkPairs(where, list, errors, { min = 1 } = {}) {
  if (!Array.isArray(list) || list.length < min) {
    errors.push(`${where}: needs at least ${min} item(s)`);
    return;
  }
  list.forEach((pair, i) => {
    const at = `${where}[${i}]`;
    if (!checkKeys(at, pair, ["es", "en"], ["note"], errors)) return;
    if (!isText(pair.es)) errors.push(`${at}.es: must be non-empty text`);
    if (!isText(pair.en)) errors.push(`${at}.en: must be non-empty text`);
    if ("note" in pair && !isText(pair.note)) errors.push(`${at}.note: must be non-empty text`);
  });
}

// A table of Spanish forms, such as a conjugation. The first header may be
// empty (the corner above the row labels). english_columns lists the
// columns, counted from 0, whose cells are English rather than Spanish.
function checkTable(where, table, errors) {
  if (!checkKeys(where, table, ["headers", "rows"], ["caption", "english_columns"], errors)) {
    return;
  }
  if ("caption" in table && !isText(table.caption)) {
    errors.push(`${where}.caption: must be non-empty text`);
  }
  const { headers, rows } = table;
  const width = Array.isArray(headers) ? headers.length : 0;
  if (width < 2 || !headers.every((x, i) => (i === 0 ? typeof x === "string" : isText(x)))) {
    errors.push(`${where}.headers: needs at least 2 column names (only the first may be empty)`);
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    errors.push(`${where}.rows: needs at least one row`);
  } else {
    rows.forEach((row, r) => {
      if (!Array.isArray(row) || row.length !== width) {
        errors.push(`${where}.rows[${r}]: must have ${width} cells, one per header`);
      } else if (!row.every(isText)) {
        errors.push(`${where}.rows[${r}]: every cell must be non-empty text`);
      }
    });
  }
  if ("english_columns" in table) {
    const cols = table.english_columns;
    if (
      !Array.isArray(cols) ||
      !cols.every((c) => Number.isInteger(c) && c >= 0 && c < width) ||
      new Set(cols).size !== cols.length
    ) {
      errors.push(`${where}.english_columns: must list column numbers from 0 to ${width - 1}`);
    }
  }
}

// Practice questions at the end of a section. A "choice" exercise has
// options and the index of the right one (counted from 0); a "text" one has
// the answers to accept.
function checkExercises(where, list, errors) {
  if (!Array.isArray(list) || list.length === 0) {
    errors.push(`${where}: needs at least one exercise`);
    return;
  }
  list.forEach((ex, i) => {
    const at = `${where}[${i}]`;
    if (!isObject(ex) || !["choice", "text"].includes(ex.type)) {
      errors.push(`${at}.type: must be "choice" or "text"`);
      return;
    }
    const fields = ex.type === "choice" ? ["options", "answer"] : ["answers"];
    if (!checkKeys(at, ex, ["type", "prompt", ...fields], ["explanation"], errors)) return;
    if (!isText(ex.prompt)) errors.push(`${at}.prompt: must be non-empty text`);
    if ("explanation" in ex && !isText(ex.explanation)) {
      errors.push(`${at}.explanation: must be non-empty text`);
    }
    if (ex.type === "choice") {
      const { options, answer } = ex;
      if (
        !Array.isArray(options) ||
        options.length < 2 ||
        !options.every(isText) ||
        new Set(options).size !== options.length
      ) {
        errors.push(`${at}.options: needs at least 2 different options`);
      } else if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) {
        errors.push(`${at}.answer: must be the number of the right option, from 0`);
      }
    } else if (!Array.isArray(ex.answers) || ex.answers.length === 0 || !ex.answers.every(isText)) {
      errors.push(`${at}.answers: needs at least one accepted answer`);
    }
  });
}

export function validateLesson(lesson, { where, levelIds, folderLevel, fileId }, errors) {
  const ok = checkKeys(
    where,
    lesson,
    ["id", "level", "order", "title", "summary", "sections"],
    ["title_es"],
    errors,
  );
  if (!ok) return;
  if (!ID.test(lesson.id ?? "")) errors.push(`${where}: id must be lowercase-with-dashes`);
  if (fileId !== undefined && lesson.id !== fileId) {
    errors.push(`${where}: id "${lesson.id}" must match the file name "${fileId}"`);
  }
  if (!levelIds.includes(lesson.level)) {
    errors.push(`${where}: level "${lesson.level}" is not one of ${levelIds.join(", ")}`);
  }
  if (folderLevel !== undefined && lesson.level !== folderLevel) {
    errors.push(`${where}: level "${lesson.level}" must match its folder "${folderLevel}"`);
  }
  if (!Number.isInteger(lesson.order) || lesson.order < 1) {
    errors.push(`${where}: order must be a whole number from 1`);
  }
  for (const key of ["title", "summary"]) {
    if (!isText(lesson[key])) errors.push(`${where}.${key}: must be non-empty text`);
  }
  if ("title_es" in lesson && !isText(lesson.title_es)) {
    errors.push(`${where}.title_es: must be non-empty text`);
  }
  if (!Array.isArray(lesson.sections) || lesson.sections.length === 0) {
    errors.push(`${where}.sections: needs at least one section`);
    return;
  }
  lesson.sections.forEach((section, i) => {
    const at = `${where}.sections[${i}]`;
    const parts = ["body", "vocab", "examples", "table", "exercises"];
    if (!checkKeys(at, section, ["heading"], parts, errors)) return;
    if (!isText(section.heading)) errors.push(`${at}.heading: must be non-empty text`);
    if (!parts.some((part) => part in section)) {
      errors.push(`${at}: needs body, vocab, examples, table or exercises`);
    }
    if ("table" in section) checkTable(`${at}.table`, section.table, errors);
    if ("exercises" in section) checkExercises(`${at}.exercises`, section.exercises, errors);
    if ("body" in section) {
      if (
        !Array.isArray(section.body) ||
        section.body.length === 0 ||
        !section.body.every(isText)
      ) {
        errors.push(`${at}.body: must be a list of paragraphs`);
      }
    }
    if ("vocab" in section) checkPairs(`${at}.vocab`, section.vocab, errors);
    if ("examples" in section) checkPairs(`${at}.examples`, section.examples, errors);
  });
}

export function validateSlang(entry, { where, countryCodes, fileId }, errors) {
  const ok = checkKeys(
    where,
    entry,
    ["id", "term", "meaning_en", "countries", "register", "examples", "sources", "review"],
    ["part_of_speech", "see_also", "caution"],
    errors,
  );
  if (!ok) return;
  if (!ID.test(entry.id ?? "")) errors.push(`${where}: id must be lowercase-with-dashes`);
  if (fileId !== undefined && entry.id !== fileId) {
    errors.push(`${where}: id "${entry.id}" must match the file name "${fileId}"`);
  }
  for (const key of ["term", "meaning_en"]) {
    if (!isText(entry[key])) errors.push(`${where}.${key}: must be non-empty text`);
  }
  if ("part_of_speech" in entry && !isText(entry.part_of_speech)) {
    errors.push(`${where}.part_of_speech: must be non-empty text`);
  }
  if ("caution" in entry && !isText(entry.caution)) {
    errors.push(`${where}.caution: must be non-empty text`);
  }
  if (!Array.isArray(entry.countries) || entry.countries.length === 0) {
    errors.push(`${where}.countries: needs at least one country code`);
  } else {
    for (const code of entry.countries) {
      if (!countryCodes.includes(code)) {
        errors.push(`${where}.countries: "${code}" is not in content/countries.json`);
      }
    }
    if (new Set(entry.countries).size !== entry.countries.length) {
      errors.push(`${where}.countries: lists a country twice`);
    }
  }
  if (!REGISTERS.includes(entry.register)) {
    errors.push(`${where}.register: must be one of ${REGISTERS.join(", ")}`);
  }
  checkPairs(`${where}.examples`, entry.examples, errors);
  if (!Array.isArray(entry.sources) || entry.sources.length === 0) {
    errors.push(`${where}.sources: every slang entry needs at least one published source`);
  } else {
    entry.sources.forEach((source, i) => {
      const at = `${where}.sources[${i}]`;
      if (!checkKeys(at, source, ["name", "url", "checked"], [], errors)) return;
      if (!isText(source.name)) errors.push(`${at}.name: must be non-empty text`);
      let url;
      try {
        url = new URL(source.url);
      } catch {
        errors.push(`${at}.url: must be a full URL`);
      }
      if (url && url.protocol !== "https:") errors.push(`${at}.url: must start with https://`);
      if (!DATE.test(source.checked ?? ""))
        errors.push(`${at}.checked: must be a date like 2026-01-31`);
    });
  }
  if (checkKeys(`${where}.review`, entry.review, ["native_speaker"], ["notes"], errors)) {
    if (typeof entry.review.native_speaker !== "boolean") {
      errors.push(`${where}.review.native_speaker: must be true or false`);
    }
    if ("notes" in entry.review && !isText(entry.review.notes)) {
      errors.push(`${where}.review.notes: must be non-empty text`);
    }
  }
  if ("see_also" in entry) {
    if (!Array.isArray(entry.see_also) || !entry.see_also.every((id) => ID.test(id))) {
      errors.push(`${where}.see_also: must be a list of slang ids`);
    }
  }
}

export function loadContent(root) {
  const errors = [];
  const contentDir = join(root, "content");
  const rel = (file) => relative(root, file).split("\\").join("/");

  const levels = readJson(join(contentDir, "levels.json"), errors, root) ?? [];
  const countries = readJson(join(contentDir, "countries.json"), errors, root) ?? [];
  const levelIds = levels.map((l) => l.id);
  const countryCodes = countries.map((c) => c.code);

  levels.forEach((level, i) => {
    const at = `content/levels.json[${i}]`;
    if (!checkKeys(at, level, ["id", "name", "summary"], [], errors)) return;
    if (!/^[ABC][12]$/.test(level.id)) errors.push(`${at}.id: must be a CEFR level like A1`);
  });
  countries.forEach((country, i) => {
    const at = `content/countries.json[${i}]`;
    if (!checkKeys(at, country, ["code", "name", "group", "speech_lang"], [], errors)) return;
    if (!/^[A-Z]{2}$/.test(country.code)) errors.push(`${at}.code: must be a two-letter ISO code`);
  });
  if (new Set(countryCodes).size !== countryCodes.length) {
    errors.push("content/countries.json: a country code appears twice");
  }

  const lessons = [];
  for (const file of listJson(join(contentDir, "lessons"))) {
    const lesson = readJson(file, errors, root);
    if (lesson === undefined) continue;
    const folder = basename(join(file, ".."));
    validateLesson(
      lesson,
      {
        where: rel(file),
        levelIds,
        folderLevel: folder.toUpperCase(),
        fileId: basename(file, ".json"),
      },
      errors,
    );
    lessons.push(lesson);
  }

  const slang = [];
  for (const file of listJson(join(contentDir, "slang"))) {
    const entry = readJson(file, errors, root);
    if (entry === undefined) continue;
    validateSlang(
      entry,
      { where: rel(file), countryCodes, fileId: basename(file, ".json") },
      errors,
    );
    slang.push(entry);
  }

  const seenIds = new Set();
  const seenOrders = new Set();
  for (const lesson of lessons) {
    if (seenIds.has(lesson.id)) errors.push(`lesson id "${lesson.id}" is used twice`);
    seenIds.add(lesson.id);
    const slot = `${lesson.level}:${lesson.order}`;
    if (seenOrders.has(slot))
      errors.push(`two ${lesson.level} lessons share order ${lesson.order}`);
    seenOrders.add(slot);
  }
  const slangIds = new Set(slang.map((s) => s.id));
  for (const entry of slang) {
    for (const id of entry.see_also ?? []) {
      if (!slangIds.has(id)) errors.push(`slang "${entry.id}": see_also "${id}" does not exist`);
    }
  }

  lessons.sort(
    (a, b) => levelIds.indexOf(a.level) - levelIds.indexOf(b.level) || a.order - b.order,
  );
  slang.sort((a, b) => a.term.localeCompare(b.term, "es") || a.id.localeCompare(b.id));

  return { errors, levels, countries, lessons, slang };
}
