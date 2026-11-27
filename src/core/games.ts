import { PAD_BUTTONS } from './gamepad'
import { EXTRA_DIK, EXTRA_VK, KEY_BY_CODE, KEYS } from './keys'
import { hex } from './print'
import type { Device, GameFamily, GameId } from './types'

export interface CodeOption {
  code: number
  label: string
}

export interface GameProfile {
  id: GameId
  label: string
  short: string
  family: GameFamily
  /** File under /public/defaults, if bundled. */
  defaultFile?: string
  exportName: string
  installPath: string
  contextNames: string[]
  flagNames: string[]
  codes: Record<Device, Map<number, string>>
  /** KeyboardEvent.code -> keyboard column code. */
  keyFromEvent(eventCode: string): number | undefined
  mouseFromButton(button: number): number | undefined
  wheelCode(deltaY: number): number
}

const FLAG_NAMES = [
  'Movement', 'Looking', 'Activate', 'Menu', 'Console', 'POV Switch',
  'Fighting', 'Sneaking', 'Main Four', 'Wheel Zoom', 'Jumping', 'VATS',
]

const SKYRIM_MOUSE: [number, string][] = [
  [0x0, 'Mouse 1 (Left)'], [0x1, 'Mouse 2 (Right)'], [0x2, 'Mouse 3 (Middle)'], [0x3, 'Mouse 4'],
  [0x4, 'Mouse 5'], [0x5, 'Mouse 6'], [0x6, 'Mouse 7'], [0x7, 'Mouse 8'],
  [0x8, 'Wheel Up'], [0x9, 'Wheel Down'], [0xa, 'Mouse Move'],
]

const FO4_MOUSE: [number, string][] = [
  [0x0, 'Mouse 1 (Left)'], [0x1, 'Mouse 2 (Right)'], [0x2, 'Mouse 3 (Middle)'], [0x3, 'Mouse 4'],
  [0x4, 'Mouse 5'], [0x5, 'Mouse 6'], [0x6, 'Mouse 7'], [0x7, 'Mouse 8'],
  [0x800, 'Wheel Up'], [0x900, 'Wheel Down'], [0xa00, 'Mouse Move'],
]

/** DOM MouseEvent.button -> controlmap mouse index (DOM swaps middle/right). */
const DOM_BUTTON = [0x0, 0x2, 0x1, 0x3, 0x4]

function padTable(extra: [number, string][] = []) {
  return new Map<number, string>([...PAD_BUTTONS.map((b) => [b.code, b.label] as [number, string]), ...extra])
}

function keyTable(field: 'dik' | 'vk', extra: Record<number, string>) {
  const m = new Map<number, string>()
  for (const d of KEYS) if (d[field] !== null && !m.has(d[field]!)) m.set(d[field]!, d.label)
  for (const [c, l] of Object.entries(extra)) if (!m.has(Number(c))) m.set(Number(c), l)
  return m
}

const DIK_TABLE = keyTable('dik', EXTRA_DIK)
const VK_TABLE = keyTable('vk', EXTRA_VK)

/** Context order of Fallout 4 (CustomControlMap.txt has no context comments). */
const FO4_CONTEXTS = [
  'Main Gameplay', 'Basic Menu Nav', 'Thumb Nav', 'Virtual Controller', 'Cursor', 'L-Thumb Cursor',
  'Console', 'Debug Text', 'Book', 'Debug Overlay', 'TFC', 'Debug Map', 'Lockpick', 'VATS',
  'VATS Playback', 'Multi-Activate', 'Workshop', 'Scope', 'Sit / Wait',
]
FO4_CONTEXTS[25] = 'Quick Container'
FO4_CONTEXTS[29] = 'Vertibird'

function skyrim(id: GameId, label: string, short: string, defaultFile?: string): GameProfile {
  return {
    id, label, short, family: 'skyrim', defaultFile,
    exportName: 'controlmap.txt',
    installPath: 'Data\\Interface\\Controls\\PC\\controlmap.txt',
    contextNames: [],
    flagNames: FLAG_NAMES,
    codes: { keyboard: DIK_TABLE, mouse: new Map(SKYRIM_MOUSE), gamepad: padTable() },
    keyFromEvent: (c) => KEY_BY_CODE.get(c)?.dik ?? undefined,
    mouseFromButton: (b) => DOM_BUTTON[b],
    wheelCode: (dy) => (dy < 0 ? 0x8 : 0x9),
  }
}

function fallout4(id: GameId, label: string, short: string, defaultFile: string): GameProfile {
  return {
    id, label, short, family: 'fallout4', defaultFile,
    exportName: 'CustomControlMap.txt',
    installPath: 'Data\\F4SE\\CustomControlMap.txt',
    contextNames: FO4_CONTEXTS,
    flagNames: FLAG_NAMES,
    codes: { keyboard: VK_TABLE, mouse: new Map(FO4_MOUSE), gamepad: padTable([[0xffff, 'Unbound (0xffff)']]) },
    keyFromEvent: (c) => KEY_BY_CODE.get(c)?.vk ?? undefined,
    mouseFromButton: (b) => DOM_BUTTON[b],
    wheelCode: (dy) => (dy < 0 ? 0x800 : 0x900),
  }
}

export const GAMES: Record<GameId, GameProfile> = {
  le: skyrim('le', 'Skyrim Legendary Edition 1.9.32', 'LE', 'skyrim-le.txt'),
  se: skyrim('se', 'Skyrim Special Edition 1.5.97', 'SE', 'skyrim-se.txt'),
  ae: skyrim('ae', 'Skyrim Anniversary Edition 1.6.640+', 'AE', 'skyrim-ae.txt'),
  fo4: fallout4('fo4', 'Fallout 4 1.10.163 (F4SE)', 'FO4', 'fallout4.txt'),
  fo4ng: fallout4('fo4ng', 'Fallout 4 Next-Gen 1.11+ (F4SE)', 'FO4 NG', 'fallout4-ng.txt'),
}

export const GAME_IDS = Object.keys(GAMES) as GameId[]

export function contextFallbackName(profile: GameProfile) {
  return (i: number) => profile.contextNames[i] ?? `Context ${i}`
}

export function codeLabel(profile: GameProfile, device: Device, code: number): string {
  return profile.codes[device].get(code) ?? hex(code, device === 'gamepad' ? 4 : 2)
}

export function codeOptions(profile: GameProfile, device: Device): CodeOption[] {
  return [...profile.codes[device]].map(([code, label]) => ({ code, label })).sort((a, b) => a.code - b.code)
}

/**
 * Guesses the game from file contents. LE and SE files are indistinguishable,
 * so both report 'se' (callers keep 'le' when it is already selected).
 */
export function detectGame(text: string, fileName: string): GameId | null {
  if (/customcontrolmap/i.test(fileName) || /^Pipboy\s/m.test(text)) {
    return /^(ShowMissingContent|LoadOrderArchive)\s/m.test(text) ? 'fo4ng' : 'fo4'
  }
  if (/^\/\/\s*Creations Menu/m.test(text)) return 'ae'
  if (/^\/\/\s*Main Gameplay/m.test(text)) return 'se'
  return null
}
