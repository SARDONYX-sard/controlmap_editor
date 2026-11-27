import { diffDoc } from './diff'
import { newId, parseValue } from './parse'
import { formatValue } from './print'
import { DEVICES, type Binding, type ControlMapDoc, type Device, type GameId } from './types'

/**
 * A portable set of changes relative to the vanilla control map.
 * Values use the control map syntax (`0x1d+0xb7,!0,Activate`) so patches stay readable.
 */
export interface PatchEntry {
  context: number
  name: string
  values?: Partial<Record<Device, string>>
  /** keyboard/mouse/gamepad remappable bits, e.g. "110". */
  remap?: string
  flags?: number | null
  /** Event does not exist in vanilla: append it to the context. */
  add?: boolean
}

export interface Patch {
  format: 'controlmap-patch'
  version: 1
  game: GameId
  name?: string
  entries: PatchEntry[]
}

const DIGITS: Record<Device, number> = { keyboard: 2, mouse: 1, gamepad: 4 }
const remapBits = (b: Binding) => DEVICES.map((d) => (b.remap[d] ? '1' : '0')).join('')

export function createPatch(doc: ControlMapDoc, base: ControlMapDoc, game: GameId, name?: string): Patch {
  const { changed } = diffDoc(doc, base)
  const entries: PatchEntry[] = []
  for (const [key, d] of changed) {
    const [context, index] = key.split(':').map(Number)
    const b = doc.contexts[context].bindings[index]
    const added = d.status === 'added'
    const devices = added ? [...DEVICES] : d.devices
    const entry: PatchEntry = { context, name: b.name }
    if (devices.length) entry.values = Object.fromEntries(devices.map((dv) => [dv, formatValue(b.values[dv], DIGITS[dv])]))
    if (added || (d.base && remapBits(b) !== remapBits(d.base))) entry.remap = remapBits(b)
    if (added || d.flags) entry.flags = b.flags
    if (added) entry.add = true
    entries.push(entry)
  }
  return { format: 'controlmap-patch', version: 1, game, name, entries }
}

export function isPatch(x: unknown): x is Patch {
  return !!x && typeof x === 'object' && (x as Patch).format === 'controlmap-patch' && Array.isArray((x as Patch).entries)
}

export interface ApplyResult {
  doc: ControlMapDoc
  applied: number
  /** `context › name` of entries whose target was not found. */
  missing: string[]
}

function applyEntry(b: Binding, e: PatchEntry): Binding {
  const values = { ...b.values }
  for (const d of DEVICES) if (e.values?.[d] !== undefined) values[d] = parseValue(e.values[d]!)
  const remap = e.remap
    ? { keyboard: e.remap[0] === '1', mouse: e.remap[1] === '1', gamepad: e.remap[2] === '1' }
    : b.remap
  return { ...b, values, remap, flags: e.flags !== undefined ? e.flags : b.flags }
}

/** Applies a patch on top of any document (vanilla or already modified). */
export function applyPatch(doc: ControlMapDoc, patch: Patch): ApplyResult {
  const missing: string[] = []
  let applied = 0
  const contexts = doc.contexts.map((c) => ({ ...c, bindings: [...c.bindings] }))
  for (const e of patch.entries) {
    const ctx = contexts[e.context]
    const i = ctx?.bindings.findIndex((b) => b.name === e.name) ?? -1
    if (ctx && i >= 0) {
      ctx.bindings[i] = applyEntry(ctx.bindings[i], e)
      applied++
    } else if (ctx && e.add) {
      const blank: Binding = {
        id: newId('b'),
        name: e.name,
        values: { keyboard: [], mouse: [], gamepad: [] },
        remap: { keyboard: false, mouse: false, gamepad: false },
        flags: null,
        extra: [],
      }
      ctx.bindings.push(applyEntry(blank, e))
      applied++
    } else missing.push(`${ctx?.name ?? `#${e.context}`} › ${e.name}`)
  }
  return { doc: { ...doc, contexts }, applied, missing }
}
