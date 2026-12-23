# Changelog

## 0.3.3

No theme changes. This release tests publishing to every store from a single run of the release workflow.

## 0.3.2

No theme changes.

- The npm package is now published from GitHub too, and each GitHub release has its `.tgz` beside the extension.
- The theme sources and `scopes.json` are now in `site/`. Imports such as `inkglow/inkglow.json` work as before, but code that reads `node_modules/inkglow/inkglow.json` by its path needs `node_modules/inkglow/site/inkglow.json`.

## 0.3.1

No theme changes. Releases are now built and published to the VS Code Marketplace from GitHub, and each GitHub release has a `SHA256SUMS` file to check the extension against.

## 0.3.0

Ten themes, in five night/day pairs. Each pair gives every role the same hue, so switching with the sun changes the paper, not the language.

### New

- **Inkglow Sepia**, a dark partner for Quill: fountain-pen earth inks on a warm brown-black page.
- A home page at [inkglow.revision.site](https://inkglow.revision.site), with every theme live and a [colour review](https://inkglow.revision.site/review).

### Changed

- **Storm** is now Inkglow's light partner: the same neons, darkened onto cool blue-grey paper. Before, it was a near-copy of Quill.
- **Quill** is now warm earth inks on cream paper: rust, ochre, olive, sap green, teal, plum and blue-black.
- **Contrast:** every syntax role clears WCAG AA (4.5:1) on its background in every theme, and punctuation and brackets clear 3:1. The light retro themes keep their palette hues, darkened rather than swapped.
- **Distinct roles:** roles that sit side by side no longer share a colour. This covers strings and functions in Blaze, Dusk, Gilt and Hearth; types, control keywords and parameters in Blaze and Hearth; and keywords and numbers in Frost and Hearth.
- **Matching pairs:** Frost now uses the same colours for the same roles as Charm.
- **Editor surfaces:**
  - Gilt and Hearth have a calmer cursor line and tab strip.
  - Frost's cursor line is visible.
  - Blaze and Charm have a navy selection.
  - Line numbers are readable in Dusk and Frost.
- **256 colours:** Inkglow's keyword and operator, and its comment and punctuation, no longer turn into the same xterm colour.
- **Neovim:**
  - The colorschemes set `'background'`.
  - `Search`, `IncSearch` and `CurSearch` have their own colours.
  - New `Added`, `Removed` and `Changed` groups, with GitSigns linked to them.
- **Tooling:** `node build.mjs --check` fails any theme that drops under those contrast floors or holds a value that isn't a `#rrggbb` colour, and publishing runs that check first.

## 0.2.0

- Nine themes: Inkglow, Quill, Storm, Charm, Frost, Blaze, Hearth, Dusk and Gilt.
