# Inkglow

Color themes for VS Code and terminal tools. 10 themes in dark/light pairs with curated retro palettes.

## Themes

| Theme | Type | Palette |
|-------|------|---------|
| Inkglow | dark | Gel-pen neons on black |
| Inkglow Storm | light | Inkglow's neons, inked on cool blue-grey paper |
| Inkglow Sepia | dark | Earth inks by lamplight |
| Inkglow Quill | light | Earth inks on cream paper |
| Inkglow Charm | dark | Sweetie-16 retro palette |
| Inkglow Frost | light | Sweetie-16 retro palette |
| Inkglow Blaze | dark | PICO-8 game palette |
| Inkglow Hearth | light | PICO-8 game palette |
| Inkglow Dusk | dark | NA16 retro palette |
| Inkglow Gilt | light | NA16 retro palette |

## Preview

### Dark

<img src="screenshots/inkglow.png" width="49%"> <img src="screenshots/inkglow-blaze.png" width="49%"> <img src="screenshots/inkglow-charm.png" width="49%"> <img src="screenshots/inkglow-dusk.png" width="49%"> <img src="screenshots/inkglow-sepia.png" width="49%"> 

### Light

<img src="screenshots/inkglow-frost.png" width="49%"> <img src="screenshots/inkglow-gilt.png" width="49%"> <img src="screenshots/inkglow-hearth.png" width="49%"> <img src="screenshots/inkglow-quill.png" width="49%"> <img src="screenshots/inkglow-storm.png" width="49%"> 

## Declarative theme format

Each theme file in `site/` is a compact JSON mapping of token roles to `"#color style"` values:

```json
{
  "tokens": {
    "comment":          "#8877aa italic",
    "keyword":          "#ff9944",
    "keyword.control":  "#77bbff",
    "string":           "#55cc99",
    "function":         "#a6e22e",
    "variable":         "#99ccff"
  }
}
```

The role names map to TextMate scopes via `site/scopes.json`. This makes themes easy to compare side-by-side.
