import { formatValue } from './print'
import { DEVICES, type Binding, type ControlMapDoc, type Device } from './types'

export type BindingStatus = 'same' | 'changed' | 'added'

export interface BindingDiff {
  status: BindingStatus
  /** Devices whose value or remap flag differ. */
  devices: Device[]
  flags: boolean
  base: Binding | null
}

/** Finds the baseline counterpart: same context index, same event name. */
export function baseBinding(base: ControlMapDoc | null, context: number, name: string): Binding | null {
  return base?.contexts[context]?.bindings.find((b) => b.name === name) ?? null
}

export function diffBinding(b: Binding, base: Binding | null): BindingDiff {
  if (!base) return { status: 'added', devices: [], flags: false, base: null }
  const devices = DEVICES.filter(
    (d) => formatValue(b.values[d], 1) !== formatValue(base.values[d], 1) || b.remap[d] !== base.remap[d],
  )
  const flags = (b.flags ?? 0) !== (base.flags ?? 0)
  return { status: devices.length || flags ? 'changed' : 'same', devices, flags, base }
}

export interface DocDiff {
  /** `${context}:${index}` -> diff, only for non-`same` bindings. */
  changed: Map<string, BindingDiff>
  /** Baseline events missing from the document, per context. */
  removed: Map<number, string[]>
  /** Number of changed/added events per context. */
  perContext: Map<number, number>
}

export const refKey = (context: number, index: number) => `${context}:${index}`

export function diffDoc(doc: ControlMapDoc, base: ControlMapDoc): DocDiff {
  const changed = new Map<string, BindingDiff>()
  const removed = new Map<number, string[]>()
  const perContext = new Map<number, number>()
  doc.contexts.forEach((ctx, ci) => {
    let n = 0
    ctx.bindings.forEach((b, bi) => {
      const d = diffBinding(b, baseBinding(base, ci, b.name))
      if (d.status !== 'same') {
        changed.set(refKey(ci, bi), d)
        n++
      }
    })
    const names = new Set(ctx.bindings.map((b) => b.name))
    const gone = (base.contexts[ci]?.bindings ?? []).filter((b) => !names.has(b.name)).map((b) => b.name)
    if (gone.length) removed.set(ci, gone)
    if (n || gone.length) perContext.set(ci, n + gone.length)
  })
  return { changed, removed, perContext }
}

/** Restores a binding to its baseline values (keeps identity). */
export function revertTo(b: Binding, base: Binding): Binding {
  return { ...b, values: base.values, remap: base.remap, flags: base.flags, extra: base.extra }
}

export type LineOp = { op: ' ' | '+' | '-'; text: string }

/** Minimal LCS line diff; control maps are a few hundred lines, so O(n·m) is fine. */
export function lineDiff(a: string[], b: string[]): LineOp[] {
  const n = a.length
  const m = b.length
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: LineOp[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ op: ' ', text: a[i] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ op: '-', text: a[i++] })
    else out.push({ op: '+', text: b[j++] })
  }
  while (i < n) out.push({ op: '-', text: a[i++] })
  while (j < m) out.push({ op: '+', text: b[j++] })
  return out
}

/** Normalises whitespace so tab alignment changes do not show up as edits. */
export const normalizeLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim().split(/\s+/).join(' '))
    .filter(Boolean)
