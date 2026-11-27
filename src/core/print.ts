import type { Binding, BindingValue, ControlMapDoc, InputContext } from './types'

const TAB = 4
const DIGITS = { keyboard: 2, mouse: 1, gamepad: 4 } as const

export const hex = (n: number, digits = 1) => `0x${n.toString(16).padStart(digits, '0')}`

export function formatValue(v: BindingValue, digits: number): string {
  if (!v.length) return '0xff'
  return v
    .map((combo) =>
      combo.map((a) => (a.kind === 'alias' ? (a.context === null ? `!${a.name}` : `!${a.context},${a.name}`) : hex(a.code, digits))).join('+'),
    )
    .join(',')
}

function rowFields(b: Binding): string[] {
  const fields = [
    b.name,
    formatValue(b.values.keyboard, DIGITS.keyboard),
    formatValue(b.values.mouse, DIGITS.mouse),
    formatValue(b.values.gamepad, DIGITS.gamepad),
    b.remap.keyboard ? '1' : '0',
    b.remap.mouse ? '1' : '0',
    b.remap.gamepad ? '1' : '0',
  ]
  if (b.flags !== null || b.extra.length) fields.push(hex(b.flags ?? 0))
  fields.push(...b.extra)
  return fields
}

/** Tab-aligned columns (tab width 4), like the vanilla files. */
function printRows(bindings: Binding[]): string[] {
  const rows = bindings.map(rowFields)
  const cols = Math.max(0, ...rows.map((r) => r.length))
  const widths = Array.from({ length: cols }, (_, c) => {
    const max = Math.max(0, ...rows.map((r) => (r[c] ?? '').length))
    return Math.ceil((max + 1) / TAB)
  })
  return rows.map((r) =>
    r
      .map((cell, c) => {
        if (c === r.length - 1) return cell
        const pad = Math.max(1, widths[c] - Math.floor(cell.length / TAB))
        return cell + '\t'.repeat(pad)
      })
      .join(''),
  )
}

function printContext(c: InputContext): string[] {
  return [...(c.commented ? [`// ${c.name}`] : []), ...printRows(c.bindings)]
}

export function printControlMap(doc: ControlMapDoc, eol = '\r\n'): string {
  const blocks = doc.contexts.map((c) => printContext(c).join(eol))
  const body = blocks.join(eol + eol)
  return (doc.header.length ? doc.header.join(eol) + eol : '') + body + eol
}
