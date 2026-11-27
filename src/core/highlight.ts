import type { Usage } from './analysis'

/** Inputs to emphasise (everything else is dimmed) and the chords to draw between them. */
export interface Highlight {
  codes: Set<number>
  /** Multi-input combos, each drawn as a connected chain. */
  chords: number[][]
}

function uniqueChords(combos: number[][]): number[][] {
  const seen = new Map<string, number[]>()
  for (const c of combos) {
    if (c.length < 2) continue
    const key = [...c].sort((a, b) => a - b).join('+')
    if (!seen.has(key)) seen.set(key, c)
  }
  return [...seen.values()]
}

/**
 * Focused input wins: it lights up together with every partner it is chorded
 * with. Otherwise the selected event lights up all of its inputs.
 */
export function inputHighlight(usage: Usage, focusCode: number | null, selectedCombos: number[][]): Highlight | null {
  if (focusCode !== null) {
    const combos = (usage.get(focusCode) ?? []).map((e) => e.combo)
    return { codes: new Set([focusCode, ...combos.flat()]), chords: uniqueChords(combos) }
  }
  if (selectedCombos.length) {
    return { codes: new Set(selectedCombos.flat()), chords: uniqueChords(selectedCombos) }
  }
  return null
}
