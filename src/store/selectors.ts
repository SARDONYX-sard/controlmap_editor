import { useMemo } from 'react'
import { buildUsage, findConflicts, type Usage } from '../core/analysis'
import { GAMES } from '../core/games'
import type { Device } from '../core/types'
import { resolveValue } from '../core/value'
import { useEditor } from './editor'

export const useProfile = () => GAMES[useEditor((s) => s.game)]

export function useUsage(device: Device) {
  const doc = useEditor((s) => s.doc)
  const context = useEditor((s) => s.context)
  return useMemo<Usage>(() => (doc ? buildUsage(doc, context, device) : new Map()), [doc, context, device])
}

export function useConflicts(device: Device) {
  const doc = useEditor((s) => s.doc)
  const context = useEditor((s) => s.context)
  return useMemo(() => (doc ? findConflicts(doc, context, device) : new Map<number, string[]>()), [doc, context, device])
}

export function useCurrentContext() {
  const doc = useEditor((s) => s.doc)
  const context = useEditor((s) => s.context)
  return doc?.contexts[context] ?? null
}

/** Resolved input chords of the selected event (current context only). */
export function useSelectedCombos(device: Device): number[][] {
  const doc = useEditor((s) => s.doc)
  const context = useEditor((s) => s.context)
  const selected = useEditor((s) => s.selected)
  return useMemo(() => {
    if (!doc || !selected || selected.context !== context) return []
    const b = doc.contexts[context]?.bindings[selected.index]
    return b ? resolveValue(doc, b.values[device], device).map((r) => r.codes) : []
  }, [doc, context, selected, device])
}
