/**
 * Master keyboard table: KeyboardEvent.code -> label, DirectInput scan code
 * (Skyrim controlmap.txt) and Windows virtual-key code (F4SE CustomControlMap.txt).
 */
export interface KeyDef {
  code: string
  label: string
  dik: number | null
  vk: number | null
}

const k = (code: string, label: string, dik: number | null, vk: number | null): KeyDef => ({ code, label, dik, vk })

const letters = 'QWERTYUIOPASDFGHJKLZXCVBNM'
const letterDik: Record<string, number> = {
  Q: 0x10, W: 0x11, E: 0x12, R: 0x13, T: 0x14, Y: 0x15, U: 0x16, I: 0x17, O: 0x18, P: 0x19,
  A: 0x1e, S: 0x1f, D: 0x20, F: 0x21, G: 0x22, H: 0x23, J: 0x24, K: 0x25, L: 0x26,
  Z: 0x2c, X: 0x2d, C: 0x2e, V: 0x2f, B: 0x30, N: 0x31, M: 0x32,
}

const fDik = [0x3b, 0x3c, 0x3d, 0x3e, 0x3f, 0x40, 0x41, 0x42, 0x43, 0x44, 0x57, 0x58, 0x64, 0x65, 0x66]
const numpadDik = [0x52, 0x4f, 0x50, 0x51, 0x4b, 0x4c, 0x4d, 0x47, 0x48, 0x49]

export const KEYS: KeyDef[] = [
  k('Escape', 'Esc', 0x01, 0x1b),
  ...fDik.map((d, i) => k(`F${i + 1}`, `F${i + 1}`, d, 0x70 + i)),
  k('PrintScreen', 'PrtSc', 0xb7, 0x2c),
  k('ScrollLock', 'ScrLk', 0x46, 0x91),
  k('Pause', 'Pause', 0xc5, 0x13),
  k('Backquote', '`', 0x29, 0xc0),
  ...Array.from({ length: 10 }, (_, i) => {
    const n = (i + 1) % 10
    return k(`Digit${n}`, String(n), 0x02 + i, 0x30 + n)
  }),
  k('Minus', '-', 0x0c, 0xbd),
  k('Equal', '=', 0x0d, 0xbb),
  k('Backspace', 'Backspace', 0x0e, 0x08),
  k('Tab', 'Tab', 0x0f, 0x09),
  ...letters.split('').map((c) => k(`Key${c}`, c, letterDik[c], c.charCodeAt(0))),
  k('BracketLeft', '[', 0x1a, 0xdb),
  k('BracketRight', ']', 0x1b, 0xdd),
  k('Backslash', '\\', 0x2b, 0xdc),
  k('CapsLock', 'Caps', 0x3a, 0x14),
  k('Semicolon', ';', 0x27, 0xba),
  k('Quote', "'", 0x28, 0xde),
  k('Enter', 'Enter', 0x1c, 0x0d),
  k('ShiftLeft', 'L-Shift', 0x2a, 0xa0),
  k('Comma', ',', 0x33, 0xbc),
  k('Period', '.', 0x34, 0xbe),
  k('Slash', '/', 0x35, 0xbf),
  k('ShiftRight', 'R-Shift', 0x36, 0xa1),
  k('ControlLeft', 'L-Ctrl', 0x1d, 0xa2),
  k('MetaLeft', 'L-Win', 0xdb, 0x5b),
  k('AltLeft', 'L-Alt', 0x38, 0xa4),
  k('Space', 'Space', 0x39, 0x20),
  k('AltRight', 'R-Alt', 0xb8, 0xa5),
  k('MetaRight', 'R-Win', 0xdc, 0x5c),
  k('ContextMenu', 'Menu', 0xdd, 0x5d),
  k('ControlRight', 'R-Ctrl', 0x9d, 0xa3),
  k('Insert', 'Ins', 0xd2, 0x2d),
  k('Home', 'Home', 0xc7, 0x24),
  k('PageUp', 'PgUp', 0xc9, 0x21),
  k('Delete', 'Del', 0xd3, 0x2e),
  k('End', 'End', 0xcf, 0x23),
  k('PageDown', 'PgDn', 0xd1, 0x22),
  k('ArrowUp', '↑', 0xc8, 0x26),
  k('ArrowLeft', '←', 0xcb, 0x25),
  k('ArrowDown', '↓', 0xd0, 0x28),
  k('ArrowRight', '→', 0xcd, 0x27),
  k('NumLock', 'Num', 0x45, 0x90),
  k('NumpadDivide', 'Num /', 0xb5, 0x6f),
  k('NumpadMultiply', 'Num *', 0x37, 0x6a),
  k('NumpadSubtract', 'Num -', 0x4a, 0x6d),
  k('NumpadAdd', 'Num +', 0x4e, 0x6b),
  k('NumpadEnter', 'Num Enter', 0x9c, null),
  k('NumpadDecimal', 'Num .', 0x53, 0x6e),
  k('NumpadEqual', 'Num =', 0x8d, null),
  k('NumpadComma', 'Num ,', 0xb3, null),
  ...numpadDik.map((d, i) => k(`Numpad${i}`, `Num ${i}`, d, 0x60 + i)),
  k('IntlBackslash', 'OEM 102', 0x56, 0xe2),
  k('IntlRo', 'Ro', 0x73, 0xc1),
  k('IntlYen', '¥', 0x7d, null),
  k('KanaMode', 'Kana', 0x70, 0x15),
  k('Convert', 'Convert', 0x79, 0x1c),
  k('NonConvert', 'NoConvert', 0x7b, 0x1d),
  k('MediaTrackPrevious', 'Prev Track', 0x90, 0xb1),
  k('MediaTrackNext', 'Next Track', 0x99, 0xb0),
  k('AudioVolumeMute', 'Mute', 0xa0, 0xad),
  k('MediaPlayPause', 'Play/Pause', 0xa2, 0xb3),
  k('MediaStop', 'Media Stop', 0xa4, 0xb2),
  k('AudioVolumeDown', 'Vol-', 0xae, 0xae),
  k('AudioVolumeUp', 'Vol+', 0xb0, 0xaf),
]

/** Extra Skyrim-only DIK names with no KeyboardEvent equivalent. */
export const EXTRA_DIK: Record<number, string> = {
  0x7e: 'ABNT C2', 0x91: 'AT', 0x92: 'Colon', 0x93: 'Underline', 0x94: 'Kanji', 0x95: 'Stop',
  0x96: 'AX', 0x97: 'Unlabeled', 0xa1: 'Calc', 0xb2: 'Web Home', 0xde: 'Power', 0xdf: 'Sleep',
  0xe3: 'Wake', 0xe5: 'Web Search', 0xe6: 'Web Favorites', 0xe7: 'Web Refresh', 0xe8: 'Web Stop',
  0xe9: 'Web Forward', 0xea: 'Web Back', 0xeb: 'My Computer', 0xec: 'Mail', 0xed: 'Media Select',
}

/** Extra Windows VK names for codes not covered by KEYS (e.g. generic modifiers). */
export const EXTRA_VK: Record<number, string> = {
  0x10: 'Shift', 0x11: 'Ctrl', 0x12: 'Alt', 0x01: 'VK LButton', 0x02: 'VK RButton', 0x04: 'VK MButton',
}

export const KEY_BY_CODE = new Map(KEYS.map((d) => [d.code, d]))

/** Physical keyboard layout: rows of [KeyboardEvent.code, width units] or null for a gap. */
export type LayoutCell = [string, number] | [null, number]
export interface KeyboardBlock {
  id: string
  rows: LayoutCell[][]
}

const row = (codes: string[], w = 1): LayoutCell[] => codes.map((c) => [c, w])

export const KEYBOARD_LAYOUT: KeyboardBlock[] = [
  {
    id: 'main',
    rows: [
      [['Escape', 1], [null, 1], ...row(['F1', 'F2', 'F3', 'F4']), [null, 0.5], ...row(['F5', 'F6', 'F7', 'F8']), [null, 0.5], ...row(['F9', 'F10', 'F11', 'F12'])],
      [...row(['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal']), ['Backspace', 2]],
      [['Tab', 1.5], ...row('QWERTYUIOP'.split('').map((c) => `Key${c}`)), ...row(['BracketLeft', 'BracketRight']), ['Backslash', 1.5]],
      [['CapsLock', 1.75], ...row('ASDFGHJKL'.split('').map((c) => `Key${c}`)), ...row(['Semicolon', 'Quote']), ['Enter', 2.25]],
      [['ShiftLeft', 2.25], ...row('ZXCVBNM'.split('').map((c) => `Key${c}`)), ...row(['Comma', 'Period', 'Slash']), ['ShiftRight', 2.75]],
      [['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['Space', 6.25], ['AltRight', 1.25], ['MetaRight', 1.25], ['ContextMenu', 1.25], ['ControlRight', 1.25]],
    ],
  },
  {
    id: 'nav',
    rows: [
      row(['PrintScreen', 'ScrollLock', 'Pause']),
      row(['Insert', 'Home', 'PageUp']),
      row(['Delete', 'End', 'PageDown']),
      [[null, 3]],
      [[null, 1], ['ArrowUp', 1], [null, 1]],
      row(['ArrowLeft', 'ArrowDown', 'ArrowRight']),
    ],
  },
  {
    id: 'numpad',
    rows: [
      [[null, 4]],
      row(['NumLock', 'NumpadDivide', 'NumpadMultiply', 'NumpadSubtract']),
      row(['Numpad7', 'Numpad8', 'Numpad9', 'NumpadAdd']),
      row(['Numpad4', 'Numpad5', 'Numpad6', 'NumpadEnter']),
      row(['Numpad1', 'Numpad2', 'Numpad3', 'NumpadDecimal']),
      [['Numpad0', 2], [null, 2]],
    ],
  },
]

/** Keycap legends that differ on a Japanese (JIS) keyboard; the physical key codes are the same. */
export const JIS_LABELS: Record<string, string> = {
  Backquote: '半/全',
  Equal: '^',
  BracketLeft: '@',
  BracketRight: '[',
  Quote: ':',
  Backslash: ']',
  IntlYen: '¥',
  IntlRo: '\\',
  NonConvert: '無変換',
  Convert: '変換',
  KanaMode: 'かな',
}

const usMain = KEYBOARD_LAYOUT[0].rows

/** JIS main block: extra ¥ / \ / 無変換 / 変換 / かな keys, ISO-like Enter. */
export const KEYBOARD_LAYOUT_JIS: KeyboardBlock[] = [
  {
    id: 'main',
    rows: [
      usMain[0],
      [...row(['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'IntlYen']), ['Backspace', 1]],
      [['Tab', 1.5], ...row('QWERTYUIOP'.split('').map((c) => `Key${c}`)), ...row(['BracketLeft', 'BracketRight']), [null, 1.5]],
      [['CapsLock', 1.75], ...row('ASDFGHJKL'.split('').map((c) => `Key${c}`)), ...row(['Semicolon', 'Quote', 'Backslash']), ['Enter', 1.25]],
      [['ShiftLeft', 2.25], ...row('ZXCVBNM'.split('').map((c) => `Key${c}`)), ...row(['Comma', 'Period', 'Slash', 'IntlRo']), ['ShiftRight', 1.75]],
      [['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['NonConvert', 1.25], ['Space', 3.75], ['Convert', 1.25], ['KanaMode', 1.25], ['AltRight', 1.25], ['ContextMenu', 1], ['ControlRight', 1.5]],
    ],
  },
  ...KEYBOARD_LAYOUT.slice(1),
]
