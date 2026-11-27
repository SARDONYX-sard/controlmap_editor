import { useMemo } from 'react'
import { buildUsage, findConflicts, type Usage } from '../core/analysis'
import { GAMES } from '../core/games'
import type { Device } from '../core/types'
import { resolveValue } from '../core/value'
import { diffDoc } from '../core/diff'
import { validateDoc } from '../core/validate'
import { styledProfile } from '../core/padStyles'
import { useEditor } from './editor'
import { useSettings } from './settings'

/** Current game profile, with gamepad labels in the user's controller style. */
export function useProfile() {
  const game = useEditor((s) => s.game)
  const style = useSettings((s) => s.padStyle)
  return useMemo(() => styledProfile(GAMES[game], style), [game, style])
}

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

/** Diff of the document against the vanilla baseline (null when no baseline). */
export function useDiff() {
  const doc = useEditor((s) => s.doc)
  const base = useEditor((s) => s.base)
  return useMemo(() => (doc && base ? diffDoc(doc, base) : null), [doc, base])
}

export function useIssues() {
  const doc = useEditor((s) => s.doc)
  const profile = useProfile()
  return useMemo(() => (doc ? validateDoc(doc, profile) : []), [doc, profile])
}
