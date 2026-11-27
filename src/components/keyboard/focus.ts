import type { Device } from '../../core/types'

/** Focus ids for keyboard / mouse inputs: `k:<code>` / `m:<code>`. */
export const focusKey = (device: Device, code: number) => `${device[0]}:${code}`

export function parseFocus(id: string | null): { device: Device; code: number } | null {
  const m = id && /^([km]):(\d+)$/.exec(id)
  if (!m) return null
  return { device: m[1] === 'k' ? 'keyboard' : 'mouse', code: Number(m[2]) }
}
