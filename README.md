# ControlMap Editor

A visual editor for Skyrim (LE / SE / AE) `controlmap.txt` and Fallout 4 (F4SE) `CustomControlMap.txt`.

- 3D controller with node links showing what every button does in the current input context
- **Record**: bind keyboard, mouse or gamepad (Gamepad API) input by pressing it (chords become `a+b`)
- Live input highlight and conflict warnings (same input used twice in one context)
- Header comments, context names and unknown columns are preserved on export
- Undo / redo, autosave to localStorage, drag & drop to open

## Supported games

| Game                        | Output file            | Install path                                | Keyboard column          |
| --------------------------- | ---------------------- | ------------------------------------------- | ------------------------ |
| Skyrim LE / SE / AE         | `controlmap.txt`       | `Data\Interface\Controls\PC\controlmap.txt` | DirectInput scan code    |
| Fallout 4 / Next-Gen (F4SE) | `CustomControlMap.txt` | `Data\F4SE\CustomControlMap.txt`            | Windows virtual-key code |

Fallout 4 control maps have no context comments, so context names are filled in from the known context order.
Aliases are supported in both the Skyrim form `!0,Name` and the F4SE short form `!Name`.

### Bundled defaults (`public/defaults/`)

| File              | Source                                                              |
| ----------------- | ------------------------------------------------------------------- |
| `skyrim-le.txt`   | `Skyrim - Interface.bsa`, Skyrim 1.9.32                             |
| `skyrim-se.txt`   | `Skyrim - Interface.bsa`, Skyrim SE 1.5.97                          |
| `skyrim-ae.txt`   | `Skyrim - Interface.bsa`, Skyrim SE 1.6.1170 (identical in 1.7.104) |
| `fallout4.txt`    | F4SE `CustomControlMap.txt` for Fallout 4 1.10.163                  |
| `fallout4-ng.txt` | F4SE `CustomControlMap.txt` for Fallout 4 Next-Gen 1.11+            |

Game data is © Bethesda Softworks.

URL parameters: `?load=le|se|ae|fo4|fo4ng` opens a default, `&view=gamepad|kbm` selects the initial view.

## Translations

UI strings live in `src/i18n/locales/<BCP-47 tag>.json`; `en-US.json` is the source of truth.

- Keys are type-checked: `t('titlebar.open')` autocompletes and an unknown key is a compile error.
- Other locales must have the same shape as `en-US.json` (missing keys fail `tsc`, extra keys and lost `{{placeholders}}` fail `npm test`).
- To add a language, add the JSON file and register it in `LOCALES` in `src/i18n/index.ts`.
- Game data (event names, context names, key names) is intentionally not translated.

## Development

```sh
npm install
npm run dev        # dev server
npm test           # parser / printer round-trip tests against every bundled default
npm run build      # type check + production build to dist/
```

Netlify is preconfigured in `netlify.toml` (build: `npm run build`, publish: `dist`).

## Structure

```shell
src/
  core/        pure logic, no React
    parse.ts / print.ts           read & write control maps
    games.ts / keys.ts / gamepad.ts   per-game profiles and code tables
    analysis.ts                   usage, conflicts, live matching
    capture.ts                    chord state machine for Record
    edit.ts / value.ts            immutable update helpers
  store/       zustand stores (editor: document + history, live: input state)
  i18n/        typed translations (locales/*.json)
  hooks/       side effects (gamepad polling, recording, file IO, persistence, link lines)
  components/  views only
```
