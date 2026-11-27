import type { Atom, Binding, BindingValue, Combo, ControlMapDoc, InputContext } from './types'

let uid = 0
export const newId = (prefix: string) => `${prefix}${(++uid).toString(36)}`

export const NONE_CODE = 0xff

export function parseNumber(s: string): number {
  const t = s.trim().toLowerCase()
  if (!t) return Number.NaN
  return t.startsWith('0x') ? parseInt(t.slice(2), 16) : parseInt(t, 10)
}

const ALIAS_RE = /^!(?:(\d+),)?([^,+]*)/
const TOKEN_RE = /^[^,+]*/

/**
 * Grammar: value := combo (',' combo)* ; combo := atom ('+' atom)* ;
 * atom := '!' [ctx ','] name | number. `0xff` means unbound.
 */
export function parseValue(raw: string): BindingValue {
  const s = raw.trim()
  const combos: BindingValue = []
  let combo: Combo = []
  let i = 0
  while (i < s.length) {
    const rest = s.slice(i)
    let atom: Atom | null = null
    const alias = ALIAS_RE.exec(rest)
    if (alias) {
      atom = { kind: 'alias', context: alias[1] === undefined ? null : Number(alias[1]), name: alias[2].trim() }
      i += alias[0].length
    } else {
      const token = TOKEN_RE.exec(rest)![0]
      i += token.length
      const n = parseNumber(token)
      if (!Number.isNaN(n) && n !== NONE_CODE) atom = { kind: 'code', code: n }
    }
    if (atom) combo.push(atom)
    const sep = s[i++]
    if (sep !== '+') {
      if (combo.length) combos.push(combo)
      combo = []
    }
  }
  if (combo.length) combos.push(combo)
  return combos
}

function splitFields(line: string): string[] {
  const t = line.trim()
  const byTab = t.split(/\t+/)
  if (byTab.length >= 7) return byTab
  // Fallback for space separated files (names cannot contain spaces then).
  return t.split(/\s+/)
}

export function parseBindingLine(line: string): Binding | null {
  const f = splitFields(line)
  if (f.length < 4) return null
  return {
    id: newId('b'),
    name: f[0],
    values: {
      keyboard: parseValue(f[1] ?? ''),
      mouse: parseValue(f[2] ?? ''),
      gamepad: parseValue(f[3] ?? ''),
    },
    remap: { keyboard: f[4] === '1', mouse: f[5] === '1', gamepad: f[6] === '1' },
    flags: f[7] ? parseNumber(f[7]) : null,
    extra: f.slice(8),
  }
}

/**
 * Parses a Skyrim `controlmap.txt` or F4SE `CustomControlMap.txt`.
 * Blank lines separate input contexts; a `//` comment directly above a
 * context names it (Skyrim). Comments inside a context are dropped.
 */
export function parseControlMap(
  text: string,
  fileName: string,
  fallbackName: (index: number) => string,
): ControlMapDoc {
  const header: string[] = []
  const contexts: InputContext[] = []
  let current: InputContext | null = null
  let pending: string[] = []

  const close = () => {
    if (current) contexts.push(current)
    current = null
  }

  for (const line of text.split(/\r?\n/)) {
    const t = line.trim()
    if (!t) {
      close()
      continue
    }
    if (t.startsWith('//')) {
      if (!current) pending.push(t)
      continue
    }
    const binding = parseBindingLine(t)
    if (!binding) continue
    if (!current) {
      const nameLine = pending.pop()
      if (!contexts.length) header.push(...pending)
      pending = []
      const name = nameLine?.slice(2).trim() ?? ''
      current = {
        id: newId('c'),
        name: name || fallbackName(contexts.length),
        commented: !!name,
        bindings: [],
      }
    }
    current.bindings.push(binding)
  }
  close()
  return { fileName, header, contexts }
}
