import type { Usage } from '../../core/analysis'
import { codeOptions, type GameProfile } from '../../core/games'
import { dropTarget } from '../../hooks/dragAssign'
import { focusKey } from './focus'

interface Props {
  profile: GameProfile
  usage: Usage
  focus: string | null
  onFocus(id: string): void
}

/** Stylised mouse with L / M / R zones plus a list of the remaining mouse inputs. */
export function MousePanel({ profile, usage, focus, onFocus }: Props) {
  const zone = (code: number, cls: string, text: string) => {
    const id = focusKey('mouse', code)
    const n = usage.get(code)?.length ?? 0
    return (
      <button
        className={['mzone', cls, n && 'bound', focus === id && 'focused'].filter(Boolean).join(' ')}
        onClick={() => onFocus(id)}
        {...dropTarget('mouse', code)}
        title={usage.get(code)?.map((e) => e.name).join('\n')}
      >
        <span>{text}</span>
        {n > 0 && <span className="key-badge">{n}</span>}
      </button>
    )
  }
  const options = codeOptions(profile, 'mouse').filter((o) => o.code > 0x2)

  return (
    <div className="mouse-panel glass">
      <div className="mouse">
        {zone(0x0, 'ml', 'L')}
        {zone(0x2, 'mm', 'M')}
        {zone(0x1, 'mr', 'R')}
        <div className="mouse-body" />
      </div>
      <div className="mouse-list">
        {options.map((o) => {
          const id = focusKey('mouse', o.code)
          const n = usage.get(o.code)?.length ?? 0
          return (
            <button
              key={o.code}
              className={['pill', 'small', n && 'bound', focus === id && 'selected'].filter(Boolean).join(' ')}
              onClick={() => onFocus(id)}
              {...dropTarget('mouse', o.code)}
            >
              {o.label}
              {n > 0 && <span className="mods"> {n}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
