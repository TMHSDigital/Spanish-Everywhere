// A small stand-in for the browser DOM, enough to run site/app.js in Node.
// It copies the browser behaviours the app's output depends on: append()
// and replaceChildren() turn anything that is not a node into text (so
// null becomes "null", as in a browser), attributes such as checked and
// lang back their properties, and events reach listeners. It knows simple
// selectors only: tag, #id, .class, [attr], [attr=value], and a descendant
// space between them.

export class Node {
  constructor() {
    this.parentNode = null;
    this.childNodes = [];
  }
}

export class Text extends Node {
  constructor(data) {
    super();
    this.data = data;
    this.nodeName = "#text";
  }
  get textContent() {
    return this.data;
  }
}

const toNode = (value) => (value instanceof Node ? value : new Text(String(value)));

export class Element extends Node {
  constructor(tag, document) {
    super();
    this.tagName = tag.toUpperCase();
    this.nodeName = this.tagName;
    this.ownerDocument = document;
    this.attributes = new Map();
    this.listeners = new Map();
    this.props = {};
  }

  // Attributes, and the properties that reflect them.
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }
  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }
  hasAttribute(name) {
    return this.attributes.has(name);
  }
  removeAttribute(name) {
    this.attributes.delete(name);
  }
  get id() {
    return this.getAttribute("id") ?? "";
  }
  get className() {
    return this.getAttribute("class") ?? "";
  }
  set className(value) {
    this.setAttribute("class", value);
  }
  get lang() {
    return this.getAttribute("lang") ?? "";
  }
  set lang(value) {
    this.setAttribute("lang", value);
  }
  get dataset() {
    const out = {};
    for (const [name, value] of this.attributes) {
      if (name.startsWith("data-")) out[name.slice(5)] = value;
    }
    return out;
  }
  // Boolean and value properties: set explicitly, or taken from the attribute.
  #flag(name) {
    return name in this.props ? this.props[name] : this.hasAttribute(name);
  }
  get checked() {
    return this.#flag("checked");
  }
  set checked(v) {
    this.props.checked = Boolean(v);
  }
  get disabled() {
    return this.#flag("disabled");
  }
  set disabled(v) {
    this.props.disabled = Boolean(v);
  }
  get hidden() {
    return this.#flag("hidden");
  }
  set hidden(v) {
    this.props.hidden = Boolean(v);
  }
  get value() {
    return "value" in this.props ? this.props.value : (this.getAttribute("value") ?? "");
  }
  set value(v) {
    this.props.value = String(v);
  }

  // Children.
  append(...nodes) {
    for (const node of nodes.map(toNode)) {
      node.parentNode?.childNodes.splice(node.parentNode.childNodes.indexOf(node), 1);
      node.parentNode = this;
      this.childNodes.push(node);
    }
  }
  replaceChildren(...nodes) {
    for (const child of this.childNodes) child.parentNode = null;
    this.childNodes = [];
    this.append(...nodes);
  }
  get children() {
    return this.childNodes.filter((n) => n instanceof Element);
  }
  get textContent() {
    return this.childNodes.map((n) => n.textContent).join("");
  }
  set textContent(value) {
    this.replaceChildren(String(value));
  }

  // Events.
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  dispatch(type, event = {}) {
    const full = { type, target: this, defaultPrevented: false, ...event };
    full.preventDefault = () => {
      full.defaultPrevented = true;
    };
    for (const fn of this.listeners.get(type) ?? []) fn(full);
    return full;
  }
  click() {
    if (this.disabled) return;
    if (this.tagName === "INPUT" && this.getAttribute("type") === "checkbox") {
      this.checked = !this.checked;
      this.dispatch("click");
      this.dispatch("change");
      return;
    }
    if (this.tagName === "INPUT" && this.getAttribute("type") === "radio") {
      const name = this.getAttribute("name");
      for (const other of this.ownerDocument.querySelectorAll(`input[name=${name}]`)) {
        other.checked = false;
      }
      this.checked = true;
      this.dispatch("click");
      this.dispatch("change");
      return;
    }
    this.dispatch("click");
    // A submit button submits its form, as in a browser.
    if (this.tagName === "BUTTON" && this.getAttribute("type") === "submit") {
      this.closest("form")?.requestSubmit();
    }
  }
  requestSubmit() {
    this.dispatch("submit");
  }
  focus() {
    this.ownerDocument.activeElement = this;
  }
  scrollIntoView() {}

  // Queries.
  *descendants() {
    for (const child of this.children) {
      yield child;
      yield* child.descendants();
    }
  }
  matches(selector) {
    return matchesSelector(this, selector);
  }
  closest(selector) {
    for (let el = this; el instanceof Element; el = el.parentNode) {
      if (el.matches(selector)) return el;
    }
    return null;
  }
  querySelectorAll(selector) {
    return [...this.descendants()].filter((el) => el.matches(selector));
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

// One compound selector, such as "button.listen[type=button]".
function matchesCompound(el, compound) {
  const parts = compound.match(/^[a-z0-9]+|#[\w-]+|\.[\w-]+|\[[^\]]+\]/gi) ?? [];
  if (parts.join("") !== compound) throw new Error(`fake-dom: unsupported selector "${compound}"`);
  return parts.every((part) => {
    if (part.startsWith("#")) return el.id === part.slice(1);
    if (part.startsWith(".")) return el.className.split(/\s+/).includes(part.slice(1));
    if (part.startsWith("[")) {
      const [, name, value] = part.match(/^\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]$/);
      return value === undefined ? el.hasAttribute(name) : el.getAttribute(name) === value;
    }
    return el.tagName === part.toUpperCase();
  });
}

function matchesSelector(el, selector) {
  const steps = selector.trim().split(/\s+/);
  if (!matchesCompound(el, steps.at(-1))) return false;
  let rest = steps.slice(0, -1);
  for (let up = el.parentNode; rest.length && up instanceof Element; up = up.parentNode) {
    if (matchesCompound(up, rest.at(-1))) rest = rest.slice(0, -1);
  }
  return rest.length === 0;
}

export class Document {
  constructor() {
    this.documentElement = new Element("html", this);
    this.body = new Element("body", this);
    this.documentElement.append(this.body);
    this.activeElement = this.body;
    this.title = "";
  }
  createElement(tag) {
    return new Element(tag, this);
  }
  createTextNode(text) {
    return new Text(text);
  }
  getElementById(id) {
    return this.querySelector(`#${id}`);
  }
  querySelectorAll(selector) {
    return this.documentElement.querySelectorAll(selector);
  }
  querySelector(selector) {
    return this.documentElement.querySelector(selector);
  }
}

// An in-memory localStorage.
export class MemoryStorage {
  constructor() {
    this.items = new Map();
  }
  getItem(key) {
    return this.items.has(key) ? this.items.get(key) : null;
  }
  setItem(key, value) {
    this.items.set(key, String(value));
  }
  removeItem(key) {
    this.items.delete(key);
  }
}

// Installs a document shaped like site/index.html, plus window, location,
// history, fetch and localStorage, as globals for app.js. `data` maps each
// data file name (levels, countries, lessons, slang) to what fetch should
// return for it. `storage: "blocked"` makes reading localStorage throw, as
// browsers do when storage is turned off. `session` is sessionStorage: none
// unless a test passes one (such as a MemoryStorage). Returns helpers to
// drive the page.
export function installPage(data, { storage = new MemoryStorage(), session = null } = {}) {
  const document = new Document();
  const nav = document.createElement("nav");
  for (const [href, key, text] of [
    ["#/levels", "levels", "Lessons"],
    ["#/slang", "slang", "Slang by country"],
    ["#/about", "about", "About"],
  ]) {
    const link = document.createElement("a");
    link.setAttribute("href", href);
    link.setAttribute("data-nav", key);
    link.append(text);
    nav.append(link);
  }
  const main = document.createElement("main");
  main.setAttribute("id", "main");
  main.setAttribute("tabindex", "-1");
  main.append("Loading...");
  document.body.append(nav, main);

  const windowListeners = new Map();
  const location = { hash: "", pathname: "/" };
  const page = {
    document,
    main,
    location,
    // Text to speech, as most browsers have it, so Listen buttons render.
    // What the app asks it to say is recorded in page.spoken.
    spoken: [],
    window: {
      addEventListener(type, fn) {
        if (!windowListeners.has(type)) windowListeners.set(type, []);
        windowListeners.get(type).push(fn);
      },
      scrollTo() {},
      speechSynthesis: {
        cancel() {},
        getVoices: () => [],
        speak: (utterance) => page.spoken.push({ text: utterance.text, lang: utterance.lang }),
      },
    },
    history: {
      replaceState(_state, _title, url) {
        location.hash = url.startsWith("#") ? url : "";
      },
    },
    fetch: async (url) => {
      const name = String(url).match(/^data\/([a-z]+)\.json/)?.[1];
      if (!name || !(name in data)) return { ok: false, status: 404, json: async () => null };
      return { ok: true, status: 200, json: async () => structuredClone(data[name]) };
    },
  };

  Object.assign(globalThis, {
    SpeechSynthesisUtterance: class {
      constructor(text) {
        this.text = text;
        this.lang = "";
        this.voice = null;
      }
    },
    Node,
    document,
    window: page.window,
    location,
    history: page.history,
    fetch: page.fetch,
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      if (storage === "blocked") throw new Error("SecurityError: storage is disabled");
      return storage;
    },
  });
  page.storage = storage;
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get() {
      if (session === "blocked") throw new Error("SecurityError: storage is disabled");
      return session;
    },
  });
  page.session = session;

  // Change the hash and tell the app, as clicking a link would.
  page.go = (hash) => {
    location.hash = hash;
    for (const fn of windowListeners.get("hashchange") ?? []) fn({ type: "hashchange" });
  };
  // Press a key, as a browser sends it to the window. `target` is the
  // focused element (the body when nothing is focused).
  page.key = (key, target = document.body) => {
    const event = { type: "keydown", key, target, defaultPrevented: false };
    event.preventDefault = () => {
      event.defaultPrevented = true;
    };
    for (const fn of windowListeners.get("keydown") ?? []) fn(event);
    return event;
  };
  // Wait until the app has replaced the "Loading..." text.
  page.ready = async () => {
    for (let i = 0; i < 100 && main.textContent === "Loading..."; i++) {
      await new Promise((resolve) => setImmediate(resolve));
    }
  };
  return page;
}
