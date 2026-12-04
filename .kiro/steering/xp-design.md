---
inclusion: fileMatch
fileMatchPattern: 'src/apps/*.tsx'
---

# Windows XP design rules for programs

Apply these whenever a program under `src/apps/` is created or edited.

## Look

- Luna theme: blue gradient title bars (provided by `XPWindow`), `#ECE9D8` surfaces, `#316AC5` selection blue, Tahoma at 11px.
- Controls have raised or pressed bevels, not flat modern buttons. Menus use a hover highlight in selection blue.
- **No emojis anywhere in the UI.** Use real icons from `public/icons/` or small hand-drawn SVG glyphs.
- Prefer the original pixel-art or XP-era icon over a redraw. Credit the source in `public/icons/README.md`.
- A program may have its own skin if the original did (Winamp is dark, Windows Media Player is silver and graphite), but its window chrome stays XP.

## Spacing: do not rely on Tailwind padding or margin classes

`src/index.css` has an unlayered `* { margin: 0; padding: 0 }` reset. Unlayered CSS beats Tailwind's layered utilities, so `p-*`, `px-*`, `py-*`, `m-*`, `mx-*`, `ml-*` and similar compute to `0px`. Layout utilities such as `flex`, `gap-*`, `w-*`, `h-*` and `truncate` are unaffected.

Until the reset is moved into `@layer base`, write padding and margins as inline `style` objects, for example `style={{ padding: '0 10px' }}`. A visible symptom of getting this wrong is a menu bar that reads `FileEditViewHelp`.

## Behaviour

- Controls must work or be absent. Do not ship a button that does nothing.
- Dropdown menus close on outside click and on selection.
- Respect `StrictMode`: do not run one-time side effects (autoplay, API calls, creating files) inside an effect or a state updater without a guard.

## Checking your work

Run `npm run build`. For visual changes, load the app and look at the real window, because a passing build says nothing about layout.
