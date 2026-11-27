import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildUsage, findConflicts } from './analysis'
import { captureDiff, capturePress, captureRelease, emptyCapture } from './capture'
import { applyRecorded } from './edit'
import { contextFallbackName, detectGame, GAMES } from './games'
import { parseControlMap, parseValue } from './parse'
import { formatValue, printControlMap } from './print'
import { codesCombo, resolveValue } from './value'

const read = (f: string) => readFileSync(resolve('public/defaults', f), 'utf8')

/** Strips whitespace differences so we compare semantics, not tab alignment. */
const normalize = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim().split(/\s+/).join(' '))
    .filter((l) => l && !l.startsWith('//'))
    // Compare numbers by value: `0`, `0x0` and `0x0000` are the same code.
    .map((l) => l.replace(/0x([0-9a-f]+)/gi, (_, h: string) => String(parseInt(h, 16))))

describe('parseValue', () => {
  it('handles none, codes, chords, alternatives and aliases', () => {
    expect(parseValue('0xff')).toEqual([])
    expect(parseValue('0x02,0x4f')).toEqual([[{ kind: 'code', code: 2 }], [{ kind: 'code', code: 0x4f }]])
    expect(parseValue('0x1d+0xb7,0x9d+0xb7')).toEqual([
      [{ kind: 'code', code: 0x1d }, { kind: 'code', code: 0xb7 }],
      [{ kind: 'code', code: 0x9d }, { kind: 'code', code: 0xb7 }],
    ])
    expect(parseValue('!0,Activate')).toEqual([[{ kind: 'alias', context: 0, name: 'Activate' }]])
    expect(parseValue('!Jump')).toEqual([[{ kind: 'alias', context: null, name: 'Jump' }]])
  })

  it('round-trips through formatValue', () => {
    for (const s of ['0xff', '0x2,0x4f', '0x1d+0xb7,0x9d+0xb7', '!0,Activate', '!Jump', '0x0,0x900'])
      expect(formatValue(parseValue(s), 1)).toBe(s)
  })
})

describe.each([
  ['skyrim-le.txt', 'se'],
  ['skyrim-se.txt', 'se'],
  ['skyrim-ae.txt', 'ae'],
  ['fallout4.txt', 'fo4'],
  ['fallout4-ng.txt', 'fo4ng'],
] as const)('%s', (file, game) => {
  const text = read(file)
  const doc = parseControlMap(text, file, contextFallbackName(GAMES[game]))

  it('detects the game', () => expect(detectGame(text, 'controlmap.txt')).toBe(game))

  it('round-trips every binding line', () => {
    const printed = printControlMap(doc)
    expect(normalize(printed)).toEqual(normalize(text))
    // Re-parsing the output yields the same structure.
    const again = parseControlMap(printed, file, contextFallbackName(GAMES[game]))
    expect(again.contexts.map((c) => [c.name, c.bindings.length])).toEqual(doc.contexts.map((c) => [c.name, c.bindings.length]))
  })

  it('keeps context names', () => {
    expect(doc.contexts[0].name).toBe('Main Gameplay')
  })
})

describe('Skyrim SE semantics', () => {
  const doc = parseControlMap(read('skyrim-se.txt'), 'x', contextFallbackName(GAMES.se))

  it('preserves the header comment block', () => {
    expect(doc.header[0]).toMatch(/^\/\/ 1st field/)
    expect(doc.header.some((l) => l.includes('Main Gameplay'))).toBe(false)
  })

  it('resolves aliases into codes', () => {
    const menu = doc.contexts.findIndex((c) => c.name === 'Menu Mode')
    const accept = doc.contexts[menu].bindings.find((b) => b.name === 'Accept')!
    expect(resolveValue(doc, accept.values.keyboard, 'keyboard')).toEqual([{ codes: [0x12], alias: true }])
  })

  it('indexes usage and records', () => {
    const usage = buildUsage(doc, 0, 'gamepad')
    expect(usage.get(0x1000)?.map((u) => u.name)).toContain('Activate')
    const next = applyRecorded(doc, { context: 0, index: 0 }, 'gamepad', codesCombo([0x1000]), 'replace')
    expect(findConflicts(next, 0, 'gamepad').get(0)).toContain('Activate')
  })
})

describe('capture', () => {
  it('commits a chord after every input is released', () => {
    let s = capturePress(emptyCapture(), 1)
    s = capturePress(s, 2)
    s = captureRelease(s, 1)
    expect(s.done).toBe(false)
    s = captureRelease(s, 2)
    expect(s).toMatchObject({ chord: [1, 2], done: true })
  })

  it('diffs gamepad snapshots', () => {
    const s = captureDiff(captureDiff(emptyCapture(), new Set(), new Set([0x1000])), new Set([0x1000]), new Set())
    expect(s).toMatchObject({ chord: [0x1000], done: true })
  })
})
