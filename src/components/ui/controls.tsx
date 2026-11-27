import type { ReactNode } from 'react'
import './controls.css'

interface SegmentedProps<T extends string> {
  value: T
  options: { value: T; label: ReactNode; title?: string }[]
  onChange(v: T): void
  size?: 'sm' | 'md'
}

/** macOS-style segmented control. */
export function Segmented<T extends string>({ value, options, onChange, size = 'md' }: SegmentedProps<T>) {
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div className={`segmented ${size}`} style={{ ['--n' as string]: options.length, ['--i' as string]: index }}>
      <span className="segmented-thumb" />
      {options.map((o) => (
        <button
          key={o.value}
          className={o.value === value ? 'active' : ''}
          title={o.title}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange(v: boolean): void; label?: ReactNode }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track">
        <span className="switch-knob" />
      </span>
      {label && <span className="switch-label">{label}</span>}
    </label>
  )
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'plain' | 'primary' | 'danger' | 'ghost'; icon?: ReactNode }

export function Button({ variant = 'plain', icon, children, className = '', ...rest }: BtnProps) {
  return (
    <button className={`btn ${variant} ${className}`} {...rest}>
      {icon && <span className="btn-icon">{icon}</span>}
      {children}
    </button>
  )
}

/** Small inline SVG icon set (SF Symbols-ish). */
const PATHS: Record<string, string> = {
  open: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  save: 'M12 3v12m0 0-4-4m4 4 4-4M5 21h14',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  redo: 'm15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',
  record: 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  pad: 'M7 9h4M9 7v4M15 10h.01M18 8h.01M6 5h12a4 4 0 0 1 4 4l1 7a3 3 0 0 1-5.5 1.6L16 16H8l-1.5 1.6A3 3 0 0 1 1 16l1-7a4 4 0 0 1 4-4z',
  keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm10 17-5-5',
  warn: 'M12 3 2 21h20zM12 10v5M12 18h.01',
  reset: 'M4 4v6h6M20 20v-6h-6M5 15a8 8 0 0 0 14 2M19 9A8 8 0 0 0 5 7',
}

export function Icon({ name, size = 16 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  )
}
