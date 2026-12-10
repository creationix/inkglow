// Inkglow's page engine: loads the real theme files from the repository,
// renders marked-up code samples in any of them, and dresses the page in
// whichever theme is current.

export const THEMES = [
  { id: "inkglow", name: "Inkglow", family: "Gel-pen", blurb: "Gel-pen neons on black" },
  { id: "inkglow-storm", name: "Storm", family: "Gel-pen", blurb: "The same neons, inked on blue-grey paper" },
  { id: "inkglow-sepia", name: "Sepia", family: "Fountain pen", blurb: "Earth inks by lamplight" },
  { id: "inkglow-quill", name: "Quill", family: "Fountain pen", blurb: "Earth inks on cream paper" },
  { id: "inkglow-charm", name: "Charm", family: "Sweetie-16", blurb: "Sweetie-16 after dark" },
  { id: "inkglow-frost", name: "Frost", family: "Sweetie-16", blurb: "Sweetie-16 on cool paper" },
  { id: "inkglow-blaze", name: "Blaze", family: "PICO-8", blurb: "The PICO-8 sixteen on pure black" },
  { id: "inkglow-hearth", name: "Hearth", family: "PICO-8", blurb: "PICO-8 on its own peach white" },
  { id: "inkglow-dusk", name: "Dusk", family: "NA16", blurb: "NA16's plums and golds at night" },
  { id: "inkglow-gilt", name: "Gilt", family: "NA16", blurb: "NA16 on gilded parchment" },
];

export const FAMILIES = [
  { name: "Gel-pen", note: "Inkglow's own neons" },
  { name: "Fountain pen", note: "Rust, ochre, olive and blue-black" },
  { name: "Sweetie-16", note: "GrafxKid's palette" },
  { name: "PICO-8", note: "The fantasy console's sixteen" },
  { name: "NA16", note: "Nauris's sixteen" },
];

const cache = new Map();
export function load(id) {
  if (!cache.has(id)) cache.set(id, fetch(`/${id}.json`).then((r) => r.json()));
  return cache.get(id);
}
export const loadAll = () => Promise.all(THEMES.map((t) => load(t.id)));

let scopes;
export const loadScopes = () => (scopes ??= fetch("/scopes.json").then((r) => r.json()));

// Short names for the roles the samples use most.
const ALIAS = {
  c: "comment", k: "keyword", kc: "keyword.control", o: "operator", s: "string", rx: "string.regexp",
  e: "escape", i: "interpolation", n: "number", C: "constant", b: "boolean", t: "type", tu: "type.user",
  tn: "type.nominal", tc: "type.comptime", tp: "typeParameter", f: "function", fd: "function.declaration",
  v: "variable", vr: "variable.readonly", p: "parameter", po: "parameter.output", g: "variable.global",
  pr: "property", at: "attribute", pt: "pointer", pu: "punctuation", sup: "support", pre: "preprocessor",
  h: "markup.heading", hp: "markup.heading.punctuation", mb: "markup.bold", mi: "markup.italic",
  ms: "markup.strikethrough", ml: "markup.link", mlt: "markup.link.text", mci: "markup.code.inline",
  mcb: "markup.code.block", mcl: "markup.code.language", mq: "markup.quote", mli: "markup.list",
  ins: "markup.inserted", del: "markup.deleted", dr: "diff.range", dh: "diff.header",
  jp: "json.property", cp: "css.property", cs: "css.selector", cv: "css.value", tag: "tag", tg: "tag.punctuation",
};

export const hexOf = (v) => v.split(/\s+/)[0];

export function look(theme, role) {
  role = ALIAS[role] ?? role;
  if (role === "x") return { color: theme.ui.foreground };
  for (let r = role; r; r = r.includes(".") ? r.slice(0, r.lastIndexOf(".")) : "") {
    const v = theme.semantic?.[r] ?? theme.tokens[r];
    if (v) {
      const [color, ...style] = v.split(/\s+/);
      return { color, style: style.join(" ") };
    }
  }
  return { color: theme.ui.foreground };
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function span(theme, role, text, map = (c) => c) {
  const { color, style = "" } = look(theme, role);
  let css = `color:${map(color)}`;
  if (style.includes("italic")) css += ";font-style:italic";
  if (style.includes("bold")) css += ";font-weight:700";
  const deco = ["underline", "strikethrough"].filter((d) => style.includes(d));
  if (deco.length) css += `;text-decoration:${deco.join(" ").replace("strikethrough", "line-through")}`;
  return `<span style="${css}">${esc(text)}</span>`;
}

// Samples are plain text with ‹role text› marks. Unmarked brackets get VS Code's
// pair colors by depth; unmarked , ; . : are punctuation.
const MARK = /‹(\S+) ([^›]*)›/g;
const OPEN = "([{", CLOSE = ")]}";

export function render(src, theme, { indent = 2, active = -1, map } = {}) {
  let depth = 0;
  const brackets = [1, 2, 3, 4, 5, 6].map((i) => theme.ui[`bracket${i}`]).filter(Boolean);
  const plain = (text) => {
    let out = "", run = "";
    const flush = () => { if (run) out += span(theme, "x", run, map), (run = ""); };
    for (const ch of text) {
      if (OPEN.includes(ch) || CLOSE.includes(ch)) {
        flush();
        if (CLOSE.includes(ch)) depth = Math.max(0, depth - 1);
        const color = brackets[depth % brackets.length] ?? theme.ui.foreground;
        out += `<span style="color:${map ? map(color) : color}">${esc(ch)}</span>`;
        if (OPEN.includes(ch)) depth++;
      } else if (",;.:".includes(ch)) {
        flush();
        out += span(theme, "punctuation", ch, map);
      } else run += ch;
    }
    flush();
    return out;
  };
  return src.replace(/\n$/, "").split("\n").map((line, n) => {
    let html = "";
    const lead = line.match(/^ */)[0].length;
    const levels = Math.floor(lead / indent);
    for (let i = 0; i < levels; i++) html += `<span class="ig">${" ".repeat(indent)}</span>`;
    line = line.slice(levels * indent);
    let at = 0;
    for (const m of line.matchAll(MARK)) {
      html += plain(line.slice(at, m.index)) + span(theme, m[1], m[2], map);
      at = m.index + m[0].length;
    }
    html += plain(line.slice(at));
    return `<div class="l${n === active ? " on" : ""}"><span class="n">${n + 1}</span><span class="t">${html || " "}</span></div>`;
  }).join("");
}

const samples = new Map();
export function sample(name) {
  if (!samples.has(name)) samples.set(name, fetch(`/site/samples/${name}`).then((r) => r.text()));
  return samples.get(name);
}

// ── colour maths ─────────────────────────────────────────────────────────

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Same mapping as toAnsi256 in index.mjs, returning the code and the colour a terminal shows.
const CUBE = [0, 0x5f, 0x87, 0xaf, 0xd7, 0xff];
const near = (v) => CUBE.reduce((b, c, i) => (Math.abs(v - c) < Math.abs(v - CUBE[b]) ? i : b), 0);
const hex = (r, g, b) => "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
export function ansi256(h) {
  const [r, g, b] = rgb(h);
  const [ri, gi, bi] = [r, g, b].map(near);
  const cube = (r - CUBE[ri]) ** 2 + (g - CUBE[gi]) ** 2 + (b - CUBE[bi]) ** 2;
  const gi2 = Math.max(0, Math.min(23, Math.round(((r + g + b) / 3 - 8) / 10)));
  const gv = 8 + gi2 * 10;
  const gray = (r - gv) ** 2 + (g - gv) ** 2 + (b - gv) ** 2;
  return gray < cube
    ? { code: 232 + gi2, hex: hex(gv, gv, gv) }
    : { code: 16 + 36 * ri + 6 * gi + bi, hex: hex(CUBE[ri], CUBE[gi], CUBE[bi]) };
}

// ── the page wears the theme ─────────────────────────────────────────────

const views = new Set();
export let current = null;

export function view(fn) {
  views.add(fn);
  if (current) fn(current.theme, current.meta);
}

export async function use(id) {
  const meta = THEMES.find((t) => t.id === id) ?? THEMES[0];
  const theme = await load(meta.id);
  current = { theme, meta };
  const { ui } = theme, col = (r) => look(theme, r).color;
  const vars = {
    bg: ui.background, fg: ui.foreground, panel: ui.panel, "panel-fg": ui.panelForeground,
    line: ui.indentGuide, "line-2": ui.indentGuideActive, hl: ui.lineHighlight, sel: ui.selection,
    ln: ui.lineNumber, "ln-on": ui.lineNumberActive, cursor: ui.cursor, badge: ui.badge,
    "tab-on": ui.tabActive, "tab-off": ui.tabInactive,
    kw: col("keyword"), kc: col("keyword.control"), str: col("string"), fn: col("function"),
    num: col("number"), const: col("constant"), type: col("type"), cm: col("comment"),
    op: col("operator"), glob: col("variable.global"), pun: col("punctuation"),
  };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(`--${k}`, v);
  root.dataset.mode = theme.type;
  root.dataset.theme = meta.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", ui.background);
  try { localStorage.setItem("inkglow-theme", meta.id); } catch {}
  for (const fn of views) fn(theme, meta);
}

export function step(by) {
  const i = THEMES.findIndex((t) => t.id === current?.meta.id);
  use(THEMES[(i + by + THEMES.length) % THEMES.length].id);
}

// Perceptual distance in OKLab, ×100: under ~5 reads as the same ink.
const oklab = (h) => {
  const [r, g, b] = rgb(h).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
export const distance = (a, b) => { const x = oklab(a), y = oklab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 100; };
