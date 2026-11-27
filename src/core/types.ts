export type GameId = 'le' | 'se' | 'ae' | 'fo4' | 'fo4ng'
export type GameFamily = 'skyrim' | 'fallout4'

export type Device = 'keyboard' | 'mouse' | 'gamepad'
export const DEVICES: readonly Device[] = ['keyboard', 'mouse', 'gamepad']

/** A single input: a raw device code or a reference to another event (`!ctx,Name` / `!Name`). */
export type Atom =
  | { kind: 'code'; code: number }
  /** `context` is null for the F4SE short form `!Name` (refers to context 0). */
  | { kind: 'alias'; context: number | null; name: string }

/** Atoms that must be held together (`a+b`). */
export type Combo = Atom[]

/** Alternative combos (`a,b`). An empty array means "unbound" (0xff). */
export type BindingValue = Combo[]

export interface Binding {
  id: string
  name: string
  values: Record<Device, BindingValue>
  remap: Record<Device, boolean>
  /** `null` when the optional 8th column is absent. */
  flags: number | null
  /** Unknown trailing columns, preserved verbatim. */
  extra: string[]
}

export interface InputContext {
  id: string
  name: string
  /** Whether the name came from (and should be written as) a `//` comment. */
  commented: boolean
  bindings: Binding[]
}

export interface ControlMapDoc {
  fileName: string
  header: string[]
  contexts: InputContext[]
}

export interface BindingRef {
  context: number
  index: number
}

export type RecordMode = 'replace' | 'append'
