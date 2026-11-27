import { addCombo } from './value'
import type { Binding, BindingRef, BindingValue, Combo, ControlMapDoc, Device, RecordMode } from './types'

/** Immutable update of one binding. */
export function updateBinding(doc: ControlMapDoc, ref: BindingRef, fn: (b: Binding) => Binding): ControlMapDoc {
  return {
    ...doc,
    contexts: doc.contexts.map((c, ci) =>
      ci !== ref.context ? c : { ...c, bindings: c.bindings.map((b, bi) => (bi === ref.index ? fn(b) : b)) },
    ),
  }
}

export const setValue = (doc: ControlMapDoc, ref: BindingRef, device: Device, value: BindingValue) =>
  updateBinding(doc, ref, (b) => ({ ...b, values: { ...b.values, [device]: value } }))

export const setRemap = (doc: ControlMapDoc, ref: BindingRef, device: Device, on: boolean) =>
  updateBinding(doc, ref, (b) => ({ ...b, remap: { ...b.remap, [device]: on } }))

export const setFlags = (doc: ControlMapDoc, ref: BindingRef, flags: number | null) =>
  updateBinding(doc, ref, (b) => ({ ...b, flags }))

export const toggleBit = (flags: number | null, bit: number) => (flags ?? 0) ^ (1 << bit)
export const hasBit = (flags: number | null, bit: number) => ((flags ?? 0) & (1 << bit)) !== 0

export function applyRecorded(
  doc: ControlMapDoc,
  ref: BindingRef,
  device: Device,
  combo: Combo,
  mode: RecordMode,
): ControlMapDoc {
  return updateBinding(doc, ref, (b) => {
    const next = mode === 'replace' ? [combo] : addCombo(b.values[device], combo)
    return { ...b, values: { ...b.values, [device]: next } }
  })
}

export const getBinding = (doc: ControlMapDoc | null, ref: BindingRef | null): Binding | null =>
  (doc && ref && doc.contexts[ref.context]?.bindings[ref.index]) || null

/** Exchanges one device's bindings between two events. */
export function swapValues(doc: ControlMapDoc, a: BindingRef, b: BindingRef, device: Device): ControlMapDoc {
  const va = getBinding(doc, a)?.values[device]
  const vb = getBinding(doc, b)?.values[device]
  if (!va || !vb) return doc
  return setValue(setValue(doc, a, device, vb), b, device, va)
}

/**
 * Exchanges two physical inputs (e.g. A <-> B) in every event of a context.
 * Aliases are left alone: they follow their targets automatically.
 */
export function swapInputs(doc: ControlMapDoc, context: number, device: Device, x: number, y: number): ControlMapDoc {
  const swap = (code: number) => (code === x ? y : code === y ? x : code)
  return {
    ...doc,
    contexts: doc.contexts.map((c, ci) =>
      ci !== context
        ? c
        : {
            ...c,
            bindings: c.bindings.map((b) => ({
              ...b,
              values: {
                ...b.values,
                [device]: b.values[device].map((combo) =>
                  combo.map((a) => (a.kind === 'code' ? { kind: 'code' as const, code: swap(a.code) } : a)),
                ),
              },
            })),
          },
    ),
  }
}
