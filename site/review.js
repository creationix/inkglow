import { THEMES, loadAll, look, contrast, distance, ansi256, use, render } from "./ink.js";

const CORE = ["comment", "keyword", "keyword.control", "operator", "string", "escape", "number", "constant", "type",
  "function", "variable", "parameter", "property", "variable.global", "punctuation", "attribute", "invalid"];
// Roles that are fine to share an ink: they rarely sit side by side.
const BENIGN = new Set(["string|tag", "variable|property", "comment|punctuation", "string|escape", "constant|boolean"]);
const $ = (s) => document.querySelector(s);
const ink = (t, r) => look(t, r).color;

const themes = await loadAll();

// ── matrix ───────────────────────────────────────────────────────────
let html = `<tr><th class="role">role</th>${THEMES.map((m, i) => `<th style="color:${themes[i].ui.foreground};background:${themes[i].ui.background}">${m.name}</th>`).join("")}</tr>`;
for (const role of CORE) {
  html += `<tr><td class="role">${role}</td>`;
  themes.forEach((t) => {
    const c = ink(t, role), r = contrast(c, t.ui.background);
    const dup = CORE.some((o) => o !== role && distance(ink(t, o), c) < 5);
    const cls = [r < 3 ? "bad" : r < 4.5 ? "warn" : "", dup ? "dup" : ""].join(" ");
    const { style = "" } = look(t, role);
    html += `<td><div class="cell ${cls}" style="background:${t.ui.background};color:${c}" title="${c}${style ? " " + style : ""}">
      <b style="${style.includes("italic") ? "font-style:italic;" : ""}${style.includes("bold") ? "font-weight:800" : "font-weight:400"}">Aa</b><small>${r.toFixed(1)}</small></div></td>`;
  });
  html += `</tr>`;
}
$("#matrix").innerHTML = html;

// ── collisions ───────────────────────────────────────────────────────
const board = (t, m, body) => `<div class="board" style="background:${t.ui.background};color:${t.ui.foreground}">
  <header style="background:${t.ui.panel};border-bottom:1px solid ${t.ui.indentGuide}"><span>${t.name}</span><small style="font-weight:400;color:${t.ui.panelForeground}">${t.type}</small></header>
  <div class="body">${body}</div></div>`;

$("#collide").innerHTML = themes.map((t, i) => {
  const pairs = [];
  for (let a = 0; a < CORE.length; a++) for (let b = a + 1; b < CORE.length; b++) {
    const x = ink(t, CORE[a]), y = ink(t, CORE[b]);
    if (distance(x, y) < 5) pairs.push({ a: CORE[a], b: CORE[b], x, benign: BENIGN.has(`${CORE[a]}|${CORE[b]}`) });
  }
  pairs.sort((p, q) => p.benign - q.benign);
  const body = pairs.length
    ? `<div class="pairs">${pairs.map((p) => `<span class="pair ${p.benign ? "ok" : ""}" style="color:${p.x}"><i style="background:${p.x}"></i>${p.a} = ${p.b}</span>`).join("")}</div>
       <p style="margin:0.6rem 0 0;color:${t.ui.panelForeground}">${pairs.filter((p) => !p.benign).length} worth fixing · ${pairs.filter((p) => p.benign).length} harmless</p>`
    : `<p>No shared inks.</p>`;
  return board(t, THEMES[i], body);
}).join("");

// ── surfaces ─────────────────────────────────────────────────────────
const MOCK = `‹k const› ‹vr glow› ‹o =› ‹f ink›(‹s "neon"›);
‹kc if› (‹v glow›.‹pr wet›) ‹kc return› ‹C null›;
‹k let› ‹v n› ‹o =› ‹v glow›.‹pr length› ‹o *› ‹n 2›;
‹c // dried›`;
const range = (v, lo, hi) => (v < lo || v > hi ? "off" : "");
$("#surface").innerHTML = themes.map((t, i) => {
  const u = t.ui, bg = u.background;
  const lines = render(MOCK, t, { active: 1 })
    .replace('<div class="l on">', `<div class="l" style="background:${u.lineHighlight}">`)
    .replace(/<div class="l">(<span class="n">3)/, `<div class="l" style="background:${u.selection}">$1`)
    .replaceAll('<span class="n">', `<span class="n" style="color:${u.lineNumber}">`)
    .replace(`<span class="n" style="color:${u.lineNumber}">2`, `<span class="n" style="color:${u.lineNumberActive}">2`);
  const m = [
    ["cursor line ΔE", distance(u.lineHighlight, bg), 4, 8],
    ["selection ΔE", distance(u.selection, bg), 15, 25],
    ["line numbers", contrast(u.lineNumber, bg), 2.5, 3.5],
    ["panel step ΔE", distance(u.panel, bg), 3, 99],
  ];
  const metrics = `<div class="metrics" style="color:${u.panelForeground}">${m.map(([k, v, lo, hi]) =>
    `<span>${k} <small>(${lo}–${hi === 99 ? "" : hi})</small></span><span class="${range(v, lo, hi)}">${v.toFixed(1)}</span>`).join("")}</div>`;
  return board(t, THEMES[i], `<div class="mock code" style="--line:${u.indentGuide}">${lines}</div>${metrics}`);
}).join("");

// ── 256 ──────────────────────────────────────────────────────────────
$("#xterm").innerHTML = themes.map((t, i) => {
  const groups = new Map(), drift = [];
  for (const r of CORE) {
    const c = ink(t, r), a = ansi256(c);
    if (!groups.has(a.code)) groups.set(a.code, { hex: a.hex, roles: [], inks: new Set() });
    const g = groups.get(a.code);
    g.roles.push(r); g.inks.add(c);
    const d = distance(c, a.hex);
    if (d > 8) drift.push(`<span class="pair" style="color:${c}"><i style="background:${c}"></i>${r}<i style="background:${a.hex}"></i>${d.toFixed(0)}</span>`);
  }
  const merged = [...groups].filter(([, g]) => g.inks.size > 1);
  const body = (merged.length
    ? `<div class="pairs">${merged.map(([code, g]) => `<span class="pair" style="color:${g.hex}"><i style="background:${g.hex}"></i>${code}: ${g.roles.join(" + ")}</span>`).join("")}</div>`
    : `<p style="margin:0">No merges between distinct inks.</p>`) +
    (drift.length ? `<p style="margin:0.6rem 0 0.3rem;color:${t.ui.panelForeground}">Drift</p><div class="pairs">${drift.join("")}</div>` : "");
  return board(t, THEMES[i], body);
}).join("");

let start = "inkglow";
try { start = localStorage.getItem("inkglow-theme") || start; } catch {}
use(start);
