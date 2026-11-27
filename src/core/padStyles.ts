import type { GameProfile } from './games'
import { PAD_BUTTONS, type PadButtonDef } from './gamepad'

export type PadStyle = 'xbox' | 'playstation' | 'switch'
export const PAD_STYLES: PadStyle[] = ['xbox', 'playstation', 'switch']

type Override = Partial<Pick<PadButtonDef, 'label' | 'glyph' | 'color'>>

/** Per-style overrides of the Xbox defaults in PAD_BUTTONS (codes never change). */
const OVERRIDES: Record<PadStyle, Record<string, Override>> = {
  xbox: {},
  playstation: {
    a: { label: 'Cross', glyph: '✕', color: '#5b8def' },
    b: { label: 'Circle', glyph: '○', color: '#e5484d' },
    x: { label: 'Square', glyph: '□', color: '#d16ba5' },
    y: { label: 'Triangle', glyph: '△', color: '#2fb37f' },
    lb: { label: 'L1', glyph: 'L1' },
    rb: { label: 'R1', glyph: 'R1' },
    lt: { label: 'L2', glyph: 'L2' },
    rt: { label: 'R2', glyph: 'R2' },
    back: { label: 'Share', glyph: '⧉' },
    start: { label: 'Options', glyph: '≡' },
  },
  switch: {
    // Nintendo labels are mirrored: the bottom (XInput A) button reads "B".
    a: { label: 'B', glyph: 'B', color: '#8a8f98' },
    b: { label: 'A', glyph: 'A', color: '#8a8f98' },
    x: { label: 'Y', glyph: 'Y', color: '#8a8f98' },
    y: { label: 'X', glyph: 'X', color: '#8a8f98' },
    lb: { label: 'L', glyph: 'L' },
    rb: { label: 'R', glyph: 'R' },
    lt: { label: 'ZL', glyph: 'ZL' },
    rt: { label: 'ZR', glyph: 'ZR' },
    back: { label: '− (Minus)', glyph: '−' },
    start: { label: '+ (Plus)', glyph: '+' },
  },
}

const cache = new Map<PadStyle, Map<string, PadButtonDef>>()

/** Button definitions (by id) with labels/colors of the chosen controller family. */
export function styledButtons(style: PadStyle): Map<string, PadButtonDef> {
  let m = cache.get(style)
  if (!m) {
    m = new Map(PAD_BUTTONS.map((b) => [b.id, { ...b, ...OVERRIDES[style][b.id] }]))
    cache.set(style, m)
  }
  return m
}

const profileCache = new Map<string, GameProfile>()

/** Same game profile, with gamepad code labels in the chosen controller style. */
export function styledProfile(profile: GameProfile, style: PadStyle): GameProfile {
  if (style === 'xbox') return profile
  const key = `${profile.id}:${style}`
  let p = profileCache.get(key)
  if (!p) {
    const gamepad = new Map(profile.codes.gamepad)
    for (const b of styledButtons(style).values()) gamepad.set(b.code, b.label)
    p = { ...profile, codes: { ...profile.codes, gamepad } }
    profileCache.set(key, p)
  }
  return p
}
