import type { Device } from './types'

/**
 * SKSE / F4SE Papyrus keycodes (Input.GetMappedKey, RegisterForKey, ...):
 * keyboard = controlmap code, mouse = 256 + code, gamepad = 266 + button index.
 * Mirrors F4SE `InputMap::GamepadMaskToKeycode`; sticks have no keycode.
 */
const GAMEPAD_ORDER = [
  0x0001, 0x0002, 0x0004, 0x0008, 0x0010, 0x0020, 0x0040, 0x0080,
  0x0100, 0x0200, 0x1000, 0x2000, 0x4000, 0x8000, 0x0009, 0x000a,
]

export const MOUSE_OFFSET = 256
export const GAMEPAD_OFFSET = 266

export function papyrusKeycode(device: Device, code: number): number | null {
  switch (device) {
    case 'keyboard':
      return code
    case 'mouse':
      return MOUSE_OFFSET + code
    case 'gamepad': {
      const i = GAMEPAD_ORDER.indexOf(code)
      return i < 0 ? null : GAMEPAD_OFFSET + i
    }
  }
}
