/** XInput button codes used by both Skyrim and Fallout 4 control maps. */
export interface PadButtonDef {
  id: string
  code: number
  label: string
  /** Short glyph text rendered on cards / 3D model. */
  glyph: string
  color?: string
}

export const PAD_BUTTONS: PadButtonDef[] = [
  { id: 'dup', code: 0x0001, label: 'D-Pad Up', glyph: '↑' },
  { id: 'ddown', code: 0x0002, label: 'D-Pad Down', glyph: '↓' },
  { id: 'dleft', code: 0x0004, label: 'D-Pad Left', glyph: '←' },
  { id: 'dright', code: 0x0008, label: 'D-Pad Right', glyph: '→' },
  { id: 'start', code: 0x0010, label: 'Start', glyph: '≡' },
  { id: 'back', code: 0x0020, label: 'Back', glyph: '⧉' },
  { id: 'l3', code: 0x0040, label: 'L3 (LS Click)', glyph: 'L3' },
  { id: 'r3', code: 0x0080, label: 'R3 (RS Click)', glyph: 'R3' },
  { id: 'lb', code: 0x0100, label: 'LB', glyph: 'LB' },
  { id: 'rb', code: 0x0200, label: 'RB', glyph: 'RB' },
  { id: 'a', code: 0x1000, label: 'A', glyph: 'A', color: '#3fbf5f' },
  { id: 'b', code: 0x2000, label: 'B', glyph: 'B', color: '#e5484d' },
  { id: 'x', code: 0x4000, label: 'X', glyph: 'X', color: '#3e7bfa' },
  { id: 'y', code: 0x8000, label: 'Y', glyph: 'Y', color: '#f5b400' },
  { id: 'lt', code: 0x0009, label: 'LT', glyph: 'LT' },
  { id: 'rt', code: 0x000a, label: 'RT', glyph: 'RT' },
  { id: 'ls', code: 0x000b, label: 'Left Stick', glyph: 'LS' },
  { id: 'rs', code: 0x000c, label: 'Right Stick', glyph: 'RS' },
]

export const PAD_BY_CODE = new Map(PAD_BUTTONS.map((b) => [b.code, b]))
export const PAD_BY_ID = new Map(PAD_BUTTONS.map((b) => [b.id, b]))

/** W3C "standard" Gamepad mapping: button index -> XInput code. */
export const STANDARD_BUTTON_CODES = [
  0x1000, 0x2000, 0x4000, 0x8000, 0x0100, 0x0200, 0x0009, 0x000a,
  0x0020, 0x0010, 0x0040, 0x0080, 0x0001, 0x0002, 0x0004, 0x0008,
]

const PRESS = 0.5
const STICK = 0.6

/** Reads a Gamepad into the set of currently active XInput codes. */
export function readPad(gp: Gamepad): Set<number> {
  const out = new Set<number>()
  gp.buttons.forEach((b, i) => {
    const code = STANDARD_BUTTON_CODES[i]
    if (code !== undefined && (b.pressed || b.value > PRESS)) out.add(code)
  })
  const [lx = 0, ly = 0, rx = 0, ry = 0] = gp.axes
  if (Math.hypot(lx, ly) > STICK) out.add(0x000b)
  if (Math.hypot(rx, ry) > STICK) out.add(0x000c)
  return out
}

export function firstConnectedPad(): Gamepad | null {
  const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []
  for (const p of pads) if (p && p.connected) return p
  return null
}

export const setsEqual = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((x) => b.has(x))
