import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findInputEverywhere } from './analysis'
import { diffDoc, lineDiff, revertTo } from './diff'
import { getBinding, setValue, swapInputs, swapValues, updateBinding } from './edit'
import { contextFallbackName, GAMES } from './games'
import { papyrusKeycode } from './papyrus'
import { parseControlMap } from './parse'
import { formatValue } from './print'
import { validateDoc } from './validate'
import { codesCombo } from './value'

const load = (file: string) =>
  parseControlMap(readFileSync(resolve('public/defaults', file), 'utf8'), file, contextFallbackName(GAMES.se))

const se = load('skyrim-se.txt')
const idx = (name: string, context = 0) => se.contexts[context].bindings.findIndex((b) => b.name === name)

describe('validateDoc', () => {
  it('vanilla files have no errors or unknown codes', () => {
    const files = [['skyrim-le.txt', 'se'], ['skyrim-se.txt', 'se'], ['skyrim-ae.txt', 'ae'], ['fallout4.txt', 'fo4'], ['fallout4-ng.txt', 'fo4ng']] as const
    for (const [f, g] of files) {
      const doc = parseControlMap(readFileSync(resolve('public/defaults', f), 'utf8'), f, contextFallbackName(GAMES[g]))
      expect([f, validateDoc(doc, GAMES[g]).filter((i) => i.code !== 'conflict')]).toEqual([f, []])
    }
  })

  it('does not report unbound placeholders (0xffff) as conflicts', () => {
    const doc = parseControlMap(readFileSync(resolve('public/defaults', 'fallout4.txt'), 'utf8'), 'f', contextFallbackName(GAMES.fo4))
    const ctx19 = validateDoc(doc, GAMES.fo4).filter((i) => i.context === 19)
    expect(ctx19).toEqual([])
  })

  it('reports broken aliases and duplicate names', () => {
    let doc = updateBinding(se, { context: 1, index: 0 }, (b) => ({
      ...b,
      values: { ...b.values, keyboard: [[{ kind: 'alias', context: 0, name: 'Nope' }]] },
    }))
    doc = updateBinding(doc, { context: 0, index: 1 }, (b) => ({ ...b, name: doc.contexts[0].bindings[0].name }))
    const codes = validateDoc(doc, GAMES.se).map((i) => i.code)
    expect(codes).toContain('aliasMissing')
    expect(codes).toContain('duplicateName')
  })
})

describe('diffDoc', () => {
  it('is empty against itself and reverts cleanly', () => {
    expect(diffDoc(se, se).changed.size).toBe(0)
    const ref = { context: 0, index: idx('Jump') }
    const edited = setValue(se, ref, 'gamepad', [codesCombo([0x1000])])
    const d = diffDoc(edited, se)
    expect(d.changed.get(`0:${ref.index}`)?.devices).toEqual(['gamepad'])
    const reverted = updateBinding(edited, ref, (b) => revertTo(b, getBinding(se, ref)!))
    expect(diffDoc(reverted, se).changed.size).toBe(0)
  })

  it('line diff marks only changed lines', () => {
    const ops = lineDiff(['a', 'b', 'c'], ['a', 'x', 'c'])
    expect(ops.map((o) => o.op).join('')).toBe(' -+ ')
  })
})

describe('swap', () => {
  it('swaps one device between two events', () => {
    const a = { context: 0, index: idx('Jump') }
    const b = { context: 0, index: idx('Activate') }
    const out = swapValues(se, a, b, 'gamepad')
    expect(formatValue(getBinding(out, a)!.values.gamepad, 4)).toBe('0x1000')
    expect(formatValue(getBinding(out, b)!.values.gamepad, 4)).toBe('0x8000')
  })

  it('swaps two physical inputs inside one context only', () => {
    const out = swapInputs(se, 0, 'gamepad', 0x1000, 0x8000)
    expect(formatValue(getBinding(out, { context: 0, index: idx('Activate') })!.values.gamepad, 4)).toBe('0x8000')
    expect(out.contexts[1]).toBe(se.contexts[1])
  })
})

describe('reverse lookup & papyrus', () => {
  it('finds an input in every context', () => {
    const hits = findInputEverywhere(se, 'gamepad', 0x1000)
    expect(new Set(hits.map((h) => h.context)).size).toBeGreaterThan(2)
  })

  it('maps keycodes like SKSE / F4SE', () => {
    expect(papyrusKeycode('keyboard', 0x11)).toBe(0x11)
    expect(papyrusKeycode('mouse', 0x1)).toBe(257)
    expect(papyrusKeycode('gamepad', 0x0001)).toBe(266)
    expect(papyrusKeycode('gamepad', 0x1000)).toBe(276)
    expect(papyrusKeycode('gamepad', 0x000a)).toBe(281)
    expect(papyrusKeycode('gamepad', 0x000b)).toBeNull()
  })
})

describe('patch', () => {
  it('round-trips changes through a patch onto vanilla', async () => {
    const { createPatch, applyPatch } = await import('./patch')
    const ref = { context: 0, index: idx('Jump') }
    let edited = setValue(se, ref, 'gamepad', [codesCombo([0x0200, 0x1000])])
    edited = updateBinding(edited, { context: 0, index: idx('Sneak') }, (b) => ({ ...b, flags: 0x1 }))
    const patch = createPatch(edited, se, 'se')
    expect(patch.entries.map((e) => e.name).sort()).toEqual(['Jump', 'Sneak'])
    const { doc, missing } = applyPatch(se, JSON.parse(JSON.stringify(patch)))
    expect(missing).toEqual([])
    expect(diffDoc(doc, edited).changed.size).toBe(0)
  })

  it('encodes share links', async () => {
    const { createPatch } = await import('./patch')
    const { encodeShare, decodeShare } = await import('./share')
    const patch = createPatch(setValue(se, { context: 0, index: 0 }, 'keyboard', [codesCombo([0x2c])]), se, 'se')
    const hash = await encodeShare(patch)
    expect(hash.startsWith('#p=')).toBe(true)
    expect(await decodeShare(hash)).toEqual(patch)
  })
})
