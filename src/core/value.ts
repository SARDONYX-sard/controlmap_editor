import { codeLabel, type GameProfile } from './games'
import type { Atom, BindingValue, Combo, ControlMapDoc, Device } from './types'

/**
 * Codes some files use to mean "unbound" besides 0xff: gamepad `0` and `0xffff` (Fallout 4).
 * They are kept verbatim for export but ignored by usage / conflict analysis.
 */
export const isUnboundCode = (device: Device, code: number) => device === 'gamepad' && (code === 0 || code === 0xffff)

export const atomKey = (a: Atom) => (a.kind === 'code' ? `c${a.code}` : `a${a.context ?? 0}:${a.name}`)
/** Order-insensitive key: `a+b` and `b+a` are the same chord. */
export const comboKey = (c: Combo) => c.map(atomKey).sort().join('+')

export function atomLabel(profile: GameProfile, device: Device, a: Atom): string {
  return a.kind === 'code' ? codeLabel(profile, device, a.code) : `→ ${a.name}`
}

export const comboLabel = (profile: GameProfile, device: Device, c: Combo) =>
  c.map((a) => atomLabel(profile, device, a)).join(' + ')

export function valueLabel(profile: GameProfile, device: Device, v: BindingValue): string {
  return v.length ? v.map((c) => comboLabel(profile, device, c)).join(' / ') : '—'
}

export function removeAtom(v: BindingValue, ci: number, ai: number): BindingValue {
  return v.map((c, i) => (i === ci ? c.filter((_, j) => j !== ai) : c)).filter((c) => c.length > 0)
}

export const removeCombo = (v: BindingValue, ci: number): BindingValue => v.filter((_, i) => i !== ci)

export function addCombo(v: BindingValue, combo: Combo): BindingValue {
  if (!combo.length) return v
  const key = comboKey(combo)
  return v.some((c) => comboKey(c) === key) ? v : [...v, combo]
}

export const codesCombo = (codes: number[]): Combo => codes.map((code) => ({ kind: 'code', code }))

/**
 * Expands aliases (`!0,Activate`) into concrete code combos for `device`.
 * Returns each combo together with whether it came through an alias.
 */
export function resolveValue(
  doc: ControlMapDoc,
  v: BindingValue,
  device: Device,
  depth = 0,
): { codes: number[]; alias: boolean }[] {
  if (depth > 4) return []
  const out: { codes: number[]; alias: boolean }[] = []
  for (const combo of v) {
    let partials: { codes: number[]; alias: boolean }[] = [{ codes: [], alias: false }]
    for (const atom of combo) {
      let alts: { codes: number[]; alias: boolean }[]
      if (atom.kind === 'code') alts = isUnboundCode(device, atom.code) ? [] : [{ codes: [atom.code], alias: false }]
      else {
        const target = doc.contexts[atom.context ?? 0]?.bindings.find((b) => b.name === atom.name)
        alts = target ? resolveValue(doc, target.values[device], device, depth + 1).map((r) => ({ ...r, alias: true })) : []
      }
      partials = partials.flatMap((p) => alts.map((a) => ({ codes: [...p.codes, ...a.codes], alias: p.alias || a.alias })))
    }
    out.push(...partials.filter((p) => p.codes.length))
  }
  return out
}
