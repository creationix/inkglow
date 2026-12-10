import { THEMES, FAMILIES, load, loadAll, loadScopes, look, hexOf, render, sample, contrast, ansi256, view, use, step, current } from "./ink.js";

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, html = "") => Object.assign(document.createElement(tag), props, html ? { innerHTML: html } : {});

// ── picker ────────────────────────────────────────────────────────────

const picker = $("#picker");
for (const fam of FAMILIES) {
  const set = el("fieldset", {}, `<legend>${fam.name}</legend><div class="row"></div>`);
  for (const meta of THEMES.filter((t) => t.family === fam.name)) {
    const b = el("button", { type: "button", className: "swatch", title: meta.blurb });
    b.dataset.id = meta.id;
    b.innerHTML = `<i></i>${meta.name}`;
    b.onclick = () => use(meta.id);
    load(meta.id).then((t) => {
      b.querySelector("i").style.background = t.ui.background;
      b.querySelector("i").innerHTML = `<b style="background:${look(t, "keyword").color};box-shadow:0.32rem 0 0 ${look(t, "string").color},-0.32rem 0 0 ${look(t, "keyword.control").color}"></b>`;
    });
    set.querySelector(".row").append(b);
  }
  picker.append(set);
}
picker.append(el("span", { className: "hint" }, "<kbd>←</kbd> <kbd>→</kbd> to flip through"));
view((t, meta) => {
  for (const b of picker.querySelectorAll(".swatch")) b.setAttribute("aria-pressed", b.dataset.id === meta.id);
  $("#st-theme").textContent = t.name;
});
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, textarea, [role=tablist]")) return;
  if (e.key === "ArrowRight") step(1);
  else if (e.key === "ArrowLeft") step(-1);
});

// ── the editor ────────────────────────────────────────────────────────

const FILES = [
  { name: "swatches.ts", lang: "TypeScript", indent: 2, active: 9, col: 42, dot: "type" },
  { name: "palette.rs", lang: "Rust", indent: 4, active: 11, col: 61, dot: "keyword" },
  { name: "inkglow.lua", lang: "Lua", indent: 2, active: 9, col: 31, dot: "keyword.control" },
  { name: "contrast.py", lang: "Python", indent: 4, active: 13, col: 38, dot: "number" },
  { name: "README.md", lang: "Markdown", indent: 2, active: 2, col: 24, dot: "markup.heading" },
  { name: "glow.css", lang: "CSS", indent: 2, active: 8, col: 30, dot: "css.selector" },
  { name: "fix.diff", lang: "Diff", indent: 99, active: -1, col: 1, dot: "markup.inserted" },
];
let file = FILES[0];
const tabs = $("#tabs");
for (const f of FILES) {
  const b = el("button", { type: "button", role: "tab" }, `<b></b>${f.name}`);
  b.onclick = () => { file = f; paintEditor(); };
  f.tab = b;
  tabs.append(b);
}
async function paintEditor() {
  if (!current) return;
  const { theme } = current;
  const src = await sample(`${file.name}.txt`);
  $("#code").innerHTML = render(src, theme, file);
  for (const f of FILES) {
    f.tab.setAttribute("aria-selected", f === file);
    f.tab.querySelector("b").style.background = look(theme, f.dot).color;
  }
  $("#st-lang").textContent = file.lang;
  $("#st-pos").textContent = file.active < 0 ? "Ln 1, Col 1" : `Ln ${file.active + 1}, Col ${file.col}`;
}
view(paintEditor);
$("#glow").onchange = (e) => $("#code").classList.toggle("glowing", e.target.checked);

// ── the family: every card in its own theme ──────────────────────────

const CARD_INKS = ["keyword", "operator", "number", "function", "string", "keyword.control", "constant", "type"];
(async () => {
  const [themes, src] = await Promise.all([loadAll(), sample("card.ts.txt")]);
  const box = $("#family");
  for (const fam of FAMILIES) {
    const group = el("div", {}, `<h3>${fam.name} <small>${fam.note}</small></h3><div class="cards"></div>`);
    THEMES.forEach((meta, i) => {
      if (meta.family !== fam.name) return;
      const t = themes[i], ui = t.ui;
      const card = el("button", { type: "button", className: "card" });
      card.dataset.id = meta.id;
      card.style.cssText = `background:${ui.background};color:${ui.foreground};--line:${ui.indentGuide};--ln:${ui.lineNumber};--ln-on:${ui.lineNumberActive};--hl:${ui.lineHighlight};--cursor:${ui.cursor}`;
      card.innerHTML = `<div class="code">${render(src, t, { active: 2 })}</div>
        <footer style="background:${ui.panel};color:${ui.foreground};border-top:1px solid ${ui.indentGuide}">
          <span>${t.name}<br><small>${meta.blurb}</small></span>
          <span class="inks">${CARD_INKS.map((r) => `<i style="background:${look(t, r).color}"></i>`).join("")}</span></footer>`;
      card.onclick = () => use(meta.id);
      group.querySelector(".cards").append(card);
    });
    box.append(group);
  }
  view((_, meta) => { for (const c of box.querySelectorAll(".card")) c.setAttribute("aria-current", c.dataset.id === meta.id); });
})();

// ── details ───────────────────────────────────────────────────────────

const TAGS = {
  "#tags-roles": ["variable.global", "parameter.output", "pointer", "type.nominal", "type.comptime"],
  "#tags-brackets": ["bracket1", "bracket2", "bracket3", "bracket4", "bracket5", "bracket6"],
  "#tags-diff": ["diff.header", "diff.range", "markup.inserted", "markup.deleted"],
};
const INDENT = { "roles.ents.txt": 2, "brackets.ts.txt": 2, "fix.diff.txt": 99 };
view(async (t) => {
  for (const [sel, roles] of Object.entries(TAGS)) {
    $(sel).innerHTML = roles.map((r) => {
      const c = r.startsWith("bracket") ? t.ui[r] : look(t, r).color;
      return `<span style="color:${c}">${r}</span>`;
    }).join("");
  }
  for (const box of document.querySelectorAll(".feature .code")) {
    const name = box.dataset.sample;
    box.innerHTML = render(await sample(name), t, { indent: INDENT[name] });
  }
});

// ── the sheet ─────────────────────────────────────────────────────────

view(async (t, meta) => {
  const scopes = await loadScopes();
  $("#sheet-name").textContent = t.name;
  const bg = t.ui.background;
  const ink = (role, value, about, rated) => {
    const hex = hexOf(value), style = value.split(/\s+/).slice(1).join(" ");
    const ratio = rated ? contrast(hex, bg) : null;
    return `<button type="button" class="ink" data-hex="${hex}" title="${about ?? role}">
      <i style="background:${hex}"></i><b style="color:${rated ? hex : "inherit"}">${role}</b>
      ${rated ? `<em class="${ratio < 4.5 ? "low" : ""}">${ratio.toFixed(1)}</em>` : "<em></em>"}
      <small>${hex}${style ? ` · ${style}` : ""}</small></button>`;
  };
  const entries = Object.entries(t.tokens);
  const isProse = ([k]) => /^(markup|diff|json|css)/.test(k);
  const groups = [
    ["Syntax", entries.filter((e) => !isProse(e)), true],
    ["Markup, diffs and data", entries.filter(isProse), true],
    ["Editor", Object.entries(t.ui), false],
  ];
  $("#sheet-body").innerHTML = groups.map(([title, list, rated]) =>
    `<div><h3>${title} · ${list.length}</h3><div class="grid">${list.map(([k, v]) =>
      ink(k, v, rated ? scopes.tokenRoles?.[k]?.description : scopes.uiRoles?.[k]?.key, rated)).join("")}</div></div>`).join("");
});
$("#sheet-body").addEventListener("click", (e) => {
  const b = e.target.closest(".ink");
  if (!b) return;
  navigator.clipboard?.writeText(b.dataset.hex);
  const small = b.querySelector("small"), was = small.textContent;
  b.classList.add("copied");
  small.textContent = `${b.dataset.hex} · copied`;
  setTimeout(() => { b.classList.remove("copied"); small.textContent = was; }, 1200);
});

// ── one source, three outputs ────────────────────────────────────────

const SRC_ROLES = ["comment", "keyword", "keyword.control", "string", "number", "constant", "type", "function", "parameter", "variable.global"];
const NVIM = { comment: "@comment", keyword: "@keyword", "keyword.control": "@keyword.conditional", string: "@string", number: "@number",
  constant: "@constant", type: "@type", function: "@function", parameter: "@variable.parameter", "variable.global": "@variable.global" };
const q = (s) => `"${s}"`;
const pad = (s, n) => s + " ".repeat(Math.max(1, n - s.length));

function sourceDoc(t) {
  const lines = [`{`, `  ‹jp "name"›: ‹s ${q(t.name)}›,`, `  ‹jp "type"›: ‹s ${q(t.type)}›,`, `  ‹jp "ui"›: {`,
    `    ‹jp "background"›: ‹s ${q(t.ui.background)}›,`, `    ‹jp "foreground"›: ‹s ${q(t.ui.foreground)}›,`, `    ‹c …›`, `  },`, `  ‹jp "tokens"›: {`];
  for (const r of SRC_ROLES) lines.push(`    ‹jp ${pad(q(r) + "›:", 19)}‹s ${q(t.tokens[r])}›,`);
  lines.push(`    ‹c …›`, `  }`, `}`);
  return lines.join("\n");
}
const OUTS = {
  "themes/*.json": async (t) => {
    const s = await loadScopes();
    const ui = Object.entries(s.uiRoles ?? {}).slice(0, 3).map(([r, spec]) => `    ‹jp ${q(spec.key)}›: ‹s ${q(t.ui[r])}›,`);
    const tc = SRC_ROLES.slice(0, 5).flatMap((r) => {
      const [fg, ...st] = t.tokens[r].split(/\s+/);
      const sc = (s.tokenRoles[r]?.scopes ?? [r]).slice(0, 3).map((x) => `‹s ${q(x)}›`).join(", ");
      return [`    {`, `      ‹jp "scope"›: [${sc}‹c , …›],`,
        `      ‹jp "settings"›: { ‹jp "foreground"›: ‹s ${q(fg)}›${st.length ? `, ‹jp "fontStyle"›: ‹s ${q(st.join(" "))}›` : ""} }`, `    },`];
    });
    return [`{`, `  ‹jp "name"›: ‹s ${q(t.name)}›,`, `  ‹jp "colors"›: {`, ...ui, `    ‹c …›`, `  },`, `  ‹jp "tokenColors"›: [`, ...tc, `    ‹c …›`, `  ]`, `}`].join("\n");
  },
  "colors/*.lua": async (t) => {
    const id = current.meta.id;
    const lines = [`‹c -- ${t.name} — generated by build.mjs, do not edit›`, `‹g vim›.‹f cmd›(‹s "hi clear"›)`,
      `‹g vim›.‹pr g›.‹pr colors_name› ‹o =› ‹s ${q(id)}›`, `‹k local› ‹v h› ‹o =› ‹g vim›.‹pr api›.‹pr nvim_set_hl›`, ``,
      `‹f h›(‹n 0›, ‹s "Normal"›, { ‹pr fg› ‹o =› ‹s ${q(t.ui.foreground)}›, ‹pr bg› ‹o =› ‹s ${q(t.ui.background)}› })`];
    for (const r of SRC_ROLES) {
      const [fg, ...st] = t.tokens[r].split(/\s+/);
      const flags = st.map((x) => `, ‹pr ${x}› ‹o =› ‹b true›`).join("");
      lines.push(`‹f h›(‹n 0›, ‹s ${pad(q(NVIM[r]) + "›,", 24)}{ ‹pr fg› ‹o =› ‹s ${q(fg)}›${flags} })`);
    }
    return lines.join("\n");
  },
  terminal: null,
};
let out = "themes/*.json", depth = 24;
const outTabs = $("#out-tabs");
for (const name of Object.keys(OUTS)) {
  const b = el("button", { type: "button", role: "tab" }, name);
  b.onclick = () => { out = name; paintOut(); };
  outTabs.append(b);
}
for (const b of document.querySelectorAll("#depth button")) b.onclick = () => { depth = +b.dataset.depth; paintOut(); };

async function terminal(t) {
  const map = depth === 8 ? (c) => ansi256(c).hex : undefined;
  const cmd = `<div class="l"><span class="n"></span><span class="t"><span class="prompt" style="color:${t.ui.lineNumberActive}">$ node demo.mjs --theme "${t.name}"${depth === 8 ? " --256" : ""}</span></span></div>`;
  const code = render(await sample("card.ts.txt"), t, { map });
  const rows = SRC_ROLES.map((r) => {
    const hex = hexOf(t.tokens[r]), a = ansi256(hex);
    return `<div class="row"><span style="color:${map ? a.hex : hex}">${r}</span><i style="background:${hex}"></i><span style="color:${t.ui.panelForeground}">${hex}</span><span style="color:${t.ui.panelForeground}">${String(a.code).padStart(3)}</span><i style="background:${a.hex}"></i></div>`;
  }).join("");
  const th = `<div class="row th" style="color:${t.ui.panelForeground}"><span>role</span><span>truecolor</span><span></span><span>xterm</span><span>256</span></div>`;
  return `${cmd}${code}<div class="l"><span class="n"></span><span class="t"> </span></div><div class="rows">${th}${rows}</div>`;
}

async function paintOut() {
  if (!current) return;
  const t = current.theme;
  for (const b of outTabs.children) b.setAttribute("aria-selected", b.textContent === out);
  $("#depth").hidden = out !== "terminal";
  for (const b of document.querySelectorAll("#depth button")) b.setAttribute("aria-pressed", +b.dataset.depth === depth);
  $("#out").innerHTML = out === "terminal" ? await terminal(t) : render(await OUTS[out](t), t);
}
view(async (t, meta) => {
  $("#src-name").textContent = `${meta.id}.json`;
  $("#src").innerHTML = render(sourceDoc(t), t);
  paintOut();
});

// ── odds and ends ─────────────────────────────────────────────────────

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  navigator.clipboard?.writeText(b.dataset.copy);
  b.textContent = "Copied";
  setTimeout(() => (b.textContent = "Copy"), 1200);
});
const v = document.querySelector('meta[name="version"]')?.content;
if (v) $("#version").textContent = v;

let start = "inkglow";
try { start = localStorage.getItem("inkglow-theme") || start; } catch {}
use(start);
