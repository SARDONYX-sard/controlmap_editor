# ControlMap Editor

Visual editor for Skyrim (LE / SE / AE) `controlmap.txt` and Fallout 4 (F4SE) `CustomControlMap.txt`.

- 3D controller with node links per input context; keyboard & mouse view
- Record bindings from a real gamepad / keyboard / mouse, or drag & drop events onto inputs
- Vanilla diff with revert, problem checks, export preview
- Patches, share links (`#p=…`) and presets; migrate changes between versions (SE → AE, FO4 → NG)
- Xbox / PlayStation / Switch styles, US / JIS layouts, English / Japanese UI

| Game                 | Output                 | Install path                                |
| -------------------- | ---------------------- | ------------------------------------------- |
| Skyrim LE / SE / AE  | `controlmap.txt`       | `Data\Interface\Controls\PC\controlmap.txt` |
| Fallout 4 / Next-Gen | `CustomControlMap.txt` | `Data\F4SE\CustomControlMap.txt`            |

## Development

```sh
npm install
npm run dev     # dev server
npm test        # unit tests (round-trips every bundled default)
npm run build   # type check + build to dist/
```

UI strings live in `src/i18n/locales/*.json` (`en-US.json` is the source of truth; keys are type-checked).
Logic is in `src/core/` (no React), state in `src/store/`, side effects in `src/hooks/`, views in `src/components/`.

## References

- [SKSE64](https://github.com/ianpatt/skse64) / [F4SE](https://github.com/ianpatt/f4se) — Papyrus keycodes, `CustomControlMap.txt`
- [CommonLibSSE](https://github.com/Ryan-rsm-McKenzie/CommonLibSSE) / [CommonLibF4](https://github.com/Ryan-rsm-McKenzie/CommonLibF4) — user event flags, input contexts
- [SkyrimControlMapper](https://github.com/Hawkbat/SkyrimControlMapper) — original control map parser

## License

[MIT](LICENSE.md). Files in `public/defaults/` are Bethesda / F4SE data and are not covered by it.
