/** 3D placement of gamepad inputs (model units, +z faces the camera). */
export type ButtonShape = 'face' | 'stick' | 'click' | 'dpad' | 'small' | 'bumper' | 'trigger'

export interface ControllerButton {
  id: string
  shape: ButtonShape
  /** Anchor where the link line attaches. */
  pos: [number, number, number]
  side: 'left' | 'right'
}

export const FRONT_Z = 0.56

export const CONTROLLER_BUTTONS: ControllerButton[] = [
  { id: 'lt', shape: 'trigger', pos: [-1.65, 1.22, -0.25], side: 'left' },
  { id: 'lb', shape: 'bumper', pos: [-1.65, 1.08, 0.2], side: 'left' },
  { id: 'back', shape: 'small', pos: [-0.42, 0.4, FRONT_Z], side: 'left' },
  { id: 'ls', shape: 'stick', pos: [-1.55, 0.35, FRONT_Z + 0.32], side: 'left' },
  { id: 'l3', shape: 'click', pos: [-1.55, 0.35, FRONT_Z + 0.42], side: 'left' },
  { id: 'dup', shape: 'dpad', pos: [-0.85, -0.3, FRONT_Z + 0.08], side: 'left' },
  { id: 'dleft', shape: 'dpad', pos: [-1.1, -0.55, FRONT_Z + 0.08], side: 'left' },
  { id: 'dright', shape: 'dpad', pos: [-0.6, -0.55, FRONT_Z + 0.08], side: 'left' },
  { id: 'ddown', shape: 'dpad', pos: [-0.85, -0.8, FRONT_Z + 0.08], side: 'left' },

  { id: 'rt', shape: 'trigger', pos: [1.65, 1.22, -0.25], side: 'right' },
  { id: 'rb', shape: 'bumper', pos: [1.65, 1.08, 0.2], side: 'right' },
  { id: 'start', shape: 'small', pos: [0.42, 0.4, FRONT_Z], side: 'right' },
  { id: 'y', shape: 'face', pos: [1.55, 0.68, FRONT_Z + 0.08], side: 'right' },
  { id: 'x', shape: 'face', pos: [1.22, 0.35, FRONT_Z + 0.08], side: 'right' },
  { id: 'b', shape: 'face', pos: [1.88, 0.35, FRONT_Z + 0.08], side: 'right' },
  { id: 'a', shape: 'face', pos: [1.55, 0.02, FRONT_Z + 0.08], side: 'right' },
  { id: 'rs', shape: 'stick', pos: [0.85, -0.55, FRONT_Z + 0.32], side: 'right' },
  { id: 'r3', shape: 'click', pos: [0.85, -0.55, FRONT_Z + 0.42], side: 'right' },
]

/** Controller outline (front view) as cubic bezier segments, clockwise from top center. */
export const BODY_OUTLINE: [number, number, number, number, number, number][] = [
  [0.8, 0.95, 1.6, 1.15, 2.1, 0.9],
  [2.55, 0.65, 2.75, -0.6, 2.75, -1.35],
  [2.75, -2.05, 2.05, -2.15, 1.75, -1.75],
  [1.45, -1.35, 1.25, -0.95, 0.75, -0.95],
  [0.4, -0.95, 0.2, -0.9, 0, -0.9],
]
