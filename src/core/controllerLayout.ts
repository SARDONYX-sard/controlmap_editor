import type { PadStyle } from './padStyles'

/** 3D placement of gamepad inputs (model units, +z faces the camera). */
export type ButtonShape = 'face' | 'stick' | 'click' | 'dpad' | 'small' | 'bumper' | 'trigger'

export interface ControllerButton {
  id: string
  shape: ButtonShape
  /** Centre of the button part. */
  pos: [number, number, number]
  /** Link-line attachment point relative to `pos` (the visible top of the part). */
  anchor: [number, number, number]
  side: 'left' | 'right'
}

export const FRONT_Z = 0.56

type XY = [number, number]

interface LayoutSpec {
  dpad: XY
  ls: XY
  rs: XY
  face: XY
  back: XY
  start: XY
}

const FACE_R = 0.33
const DPAD_R = 0.25

/** Where the visible top of each part is, relative to its centre. */
const ANCHOR: Record<ButtonShape, [number, number, number]> = {
  face: [0, 0, 0.06],
  dpad: [0, 0, 0.05],
  small: [0, 0, 0.05],
  stick: [0, 0, -0.02],
  click: [0, -0.2, -0.04],
  bumper: [0, 0.1, 0.05],
  trigger: [0, 0.18, 0.08],
}

/**
 * Real controllers are narrower than our base outline (DualShock ~1.6:1,
 * Xbox ~1.45:1). Positions and outline are scaled in x; parts keep their shape.
 */
export const WIDTH_SCALE: Record<PadStyle, number> = { xbox: 0.86, playstation: 0.92, switch: 0.87 }

/** Highest point of the (x-scaled) outline around `x`: the top edge the shoulder buttons sit on. */
function topEdgeY(outline: Outline, scale: number, x: number): number {
  let best = -Infinity
  let prev: XY = [0, outline[0][1]]
  for (const [c1x, c1y, c2x, c2y, ex, ey] of outline) {
    for (let i = 0; i <= 40; i++) {
      const t = i / 40
      const u = 1 - t
      const px = (u ** 3 * prev[0] + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t ** 3 * ex) * scale
      const py = u ** 3 * prev[1] + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t ** 3 * ey
      if (Math.abs(px - Math.abs(x)) < 0.25) best = Math.max(best, py)
    }
    prev = [ex, ey]
  }
  return best
}

function buildLayout(s: LayoutSpec, scale: number, outline: Outline): ControllerButton[] {
  const z = FRONT_Z
  const at = (p: XY, dx: number, dy: number, dz: number): [number, number, number] => [p[0] + dx / scale, p[1] + dy, z + dz]
  // Bumpers straddle the parting line on the top edge; triggers sit right behind them.
  const sx = 1.5
  const top = topEdgeY(outline, scale, sx * scale)
  const bumper = (sign: number): [number, number, number] => [sign * sx, top - 0.02, 0.06]
  const trigger = (sign: number): [number, number, number] => [sign * sx, top + 0.04, -0.38]
  const raw: Omit<ControllerButton, 'anchor'>[] = [
    { id: 'lt', shape: 'trigger', pos: trigger(-1), side: 'left' },
    { id: 'lb', shape: 'bumper', pos: bumper(-1), side: 'left' },
    { id: 'back', shape: 'small', pos: at(s.back, 0, 0, 0), side: 'left' },
    { id: 'ls', shape: 'stick', pos: at(s.ls, 0, 0, 0.32), side: 'left' },
    { id: 'l3', shape: 'click', pos: at(s.ls, 0, 0, 0.32), side: 'left' },
    { id: 'dup', shape: 'dpad', pos: at(s.dpad, 0, DPAD_R, 0.08), side: 'left' },
    { id: 'dleft', shape: 'dpad', pos: at(s.dpad, -DPAD_R, 0, 0.08), side: 'left' },
    { id: 'dright', shape: 'dpad', pos: at(s.dpad, DPAD_R, 0, 0.08), side: 'left' },
    { id: 'ddown', shape: 'dpad', pos: at(s.dpad, 0, -DPAD_R, 0.08), side: 'left' },

    { id: 'rt', shape: 'trigger', pos: trigger(1), side: 'right' },
    { id: 'rb', shape: 'bumper', pos: bumper(1), side: 'right' },
    { id: 'start', shape: 'small', pos: at(s.start, 0, 0, 0), side: 'right' },
    { id: 'y', shape: 'face', pos: at(s.face, 0, FACE_R, 0.08), side: 'right' },
    { id: 'x', shape: 'face', pos: at(s.face, -FACE_R, 0, 0.08), side: 'right' },
    { id: 'b', shape: 'face', pos: at(s.face, FACE_R, 0, 0.08), side: 'right' },
    { id: 'a', shape: 'face', pos: at(s.face, 0, -FACE_R, 0.08), side: 'right' },
    { id: 'rs', shape: 'stick', pos: at(s.rs, 0, 0, 0.32), side: 'right' },
    { id: 'r3', shape: 'click', pos: at(s.rs, 0, 0, 0.32), side: 'right' },
  ]
  return raw.map((b) => ({ ...b, pos: [b.pos[0] * scale, b.pos[1], b.pos[2]], anchor: ANCHOR[b.shape] }))
}

/** Offset sticks (Xbox / Switch Pro) vs. symmetric lower sticks (PlayStation). */
const SPECS: Record<PadStyle, LayoutSpec> = {
  xbox: { dpad: [-0.85, -0.55], ls: [-1.55, 0.35], rs: [0.85, -0.55], face: [1.55, 0.35], back: [-0.42, 0.4], start: [0.42, 0.4] },
  playstation: { dpad: [-1.55, 0.3], ls: [-0.78, -0.45], rs: [0.78, -0.45], face: [1.55, 0.3], back: [-1.02, 0.8], start: [1.02, 0.8] },
  switch: { dpad: [-0.85, -0.55], ls: [-1.55, 0.35], rs: [0.85, -0.55], face: [1.55, 0.35], back: [-0.5, 0.6], start: [0.5, 0.6] },
}

const layouts = new Map<PadStyle, ControllerButton[]>()

export function controllerButtons(style: PadStyle): ControllerButton[] {
  let l = layouts.get(style)
  if (!l) layouts.set(style, (l = buildLayout(SPECS[style], WIDTH_SCALE[style], MODEL_THEMES[style].outline)))
  return l
}

export const dpadCenter = (style: PadStyle): XY => [SPECS[style].dpad[0] * WIDTH_SCALE[style], SPECS[style].dpad[1]]

/** Cubic bezier segments of the right half of the outline (front view), clockwise from top center. */
export type Outline = [number, number, number, number, number, number][]

/** Xbox-like: short, wide grips. */
const OUTLINE_OFFSET: Outline = [
  [0.8, 0.95, 1.6, 1.15, 2.1, 0.9],
  [2.55, 0.65, 2.75, -0.6, 2.75, -1.35],
  [2.75, -2.05, 2.05, -2.15, 1.75, -1.75],
  [1.45, -1.35, 1.25, -0.95, 0.75, -0.95],
  [0.4, -0.95, 0.2, -0.9, 0, -0.9],
]

/** DualShock-like: flat top, long downward grips. */
const OUTLINE_DS: Outline = [
  [0.6, 0.95, 1.5, 0.98, 2.05, 0.86],
  [2.5, 0.74, 2.7, 0.3, 2.74, -0.45],
  [2.8, -1.25, 2.8, -1.95, 2.36, -2.12],
  [1.95, -2.27, 1.62, -1.88, 1.42, -1.38],
  [1.22, -0.92, 0.6, -0.82, 0, -0.82],
]

/** Visual theme of the procedural model per controller family. */
export interface ModelTheme {
  outline: Outline
  /** Front shell [light UI, dark UI]. */
  body: [string, string]
  /** Rear shell (two-tone seam). */
  back: string
  /** 0 = gloss, 1 = matte. */
  bodyRoughness: number
  /** How far the grips bulge backwards. */
  gripDepth: number
  plastic: string
  stickBase: string
  /** Face buttons: colored caps, dark caps with a colored symbol, or plain dark caps. */
  face: 'colored' | 'symbol' | 'plain'
  dpad: 'cross' | 'split'
  decor: 'none' | 'touchpad' | 'home'
}

export const MODEL_THEMES: Record<PadStyle, ModelTheme> = {
  xbox: {
    outline: OUTLINE_OFFSET,
    body: ['#f3f4f7', '#e4e6ec'],
    back: '#c8ccd4',
    bodyRoughness: 0.5,
    gripDepth: 0.55,
    plastic: '#2a2c32',
    stickBase: '#16171b',
    face: 'colored',
    dpad: 'cross',
    decor: 'none',
  },
  playstation: {
    outline: OUTLINE_DS,
    body: ['#202227', '#1b1d21'],
    back: '#121316',
    bodyRoughness: 0.62,
    gripDepth: 0.7,
    plastic: '#26282e',
    stickBase: '#0e0f11',
    face: 'symbol',
    dpad: 'split',
    decor: 'touchpad',
  },
  switch: {
    outline: OUTLINE_OFFSET,
    body: ['#2a2c32', '#24262b'],
    back: '#17181b',
    bodyRoughness: 0.35,
    gripDepth: 0.6,
    plastic: '#3c3f47',
    stickBase: '#0f1012',
    face: 'plain',
    dpad: 'cross',
    decor: 'home',
  },
}
