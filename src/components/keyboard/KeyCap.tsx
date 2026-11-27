import type { UsageEntry } from '../../core/analysis'
import { dropTarget } from '../../hooks/dragAssign'

interface Props {
  width: number
  label: string
  entries: UsageEntry[]
  disabled: boolean
  pressed: boolean
  focused: boolean
  /** In the current highlight (focused key, chord partner or selected event). */
  lit: boolean
  dim: boolean
  conflict: boolean
  onClick(): void
  /** Keyboard code for drag & drop assignment. */
  code?: number
}

export function KeyCap({ width, label, entries, disabled, pressed, focused, lit, dim, conflict, onClick, code }: Props) {
  const cls = [
    'key',
    entries.length ? 'bound' : '',
    entries.length > 2 ? 'hot' : '',
    pressed && 'pressed',
    focused && 'focused',
    lit && !focused && 'lit',
    dim && 'dim',
    conflict && 'conflict',
    disabled && 'disabled',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button
      className={cls}
      style={{ flexGrow: width, flexBasis: 0 }}
      onClick={onClick}
      {...(code !== undefined ? dropTarget('keyboard', code) : {})}
      disabled={disabled}
      title={entries.map((e) => e.name).join('\n') || undefined}
    >
      <span className="key-label">{label}</span>
      {entries.length > 0 && <span className="key-action">{entries[0].name}</span>}
      {entries.length > 1 && <span className="key-badge">{entries.length}</span>}
    </button>
  )
}
