import { resolveValue } from './value'
import type { ControlMapDoc, Device } from './types'

export interface UsageEntry {
  index: number
  name: string
  /** All codes of the chord (length > 1 means a modifier combo). */
  combo: number[]
  alias: boolean
}

/** code -> bindings in this context that use it (directly, in a chord or via alias). */
export type Usage = Map<number, UsageEntry[]>

export function buildUsage(doc: ControlMapDoc, contextIndex: number, device: Device): Usage {
  const usage: Usage = new Map()
  const ctx = doc.contexts[contextIndex]
  if (!ctx) return usage
  ctx.bindings.forEach((b, index) => {
    for (const r of resolveValue(doc, b.values[device], device)) {
      for (const code of new Set(r.codes)) {
        const list = usage.get(code) ?? []
        list.push({ index, name: b.name, combo: r.codes, alias: r.alias })
        usage.set(code, list)
      }
    }
  })
  return usage
}

/**
 * Binding indices in a context whose exact chord is shared with another
 * binding on the same device. Aliased bindings are excluded because they are
 * intentional duplicates.
 */
export function findConflicts(doc: ControlMapDoc, contextIndex: number, device: Device): Map<number, string[]> {
  const ctx = doc.contexts[contextIndex]
  const byChord = new Map<string, number[]>()
  ctx?.bindings.forEach((b, index) => {
    for (const r of resolveValue(doc, b.values[device], device)) {
      if (r.alias) continue
      const key = [...r.codes].sort((x, y) => x - y).join('+')
      const list = byChord.get(key) ?? []
      if (!list.includes(index)) list.push(index)
      byChord.set(key, list)
    }
  })
  const out = new Map<number, string[]>()
  for (const list of byChord.values()) {
    if (list.length < 2) continue
    for (const i of list) {
      const others = list.filter((j) => j !== i).map((j) => ctx!.bindings[j].name)
      out.set(i, [...new Set([...(out.get(i) ?? []), ...others])])
    }
  }
  return out
}

/** Names of bindings whose full chord is currently held. */
export function activeBindings(doc: ControlMapDoc, contextIndex: number, device: Device, held: Set<number>): number[] {
  if (!held.size) return []
  const ctx = doc.contexts[contextIndex]
  if (!ctx) return []
  const out: number[] = []
  ctx.bindings.forEach((b, i) => {
    if (resolveValue(doc, b.values[device], device).some((r) => r.codes.every((c) => held.has(c)))) out.push(i)
  })
  return out
}

export interface GlobalUsage extends UsageEntry {
  context: number
}

/** Every event, in any context, that uses `code` on `device` (reverse lookup). */
export function findInputEverywhere(doc: ControlMapDoc, device: Device, code: number): GlobalUsage[] {
  return doc.contexts.flatMap((_, context) =>
    (buildUsage(doc, context, device).get(code) ?? []).map((e) => ({ ...e, context })),
  )
}
