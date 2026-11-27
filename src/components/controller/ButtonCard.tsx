import type { UsageEntry } from '../../core/analysis'
import { codeLabel, type GameProfile } from '../../core/games'
import type { PadButtonDef } from '../../core/gamepad'
import { dropTarget } from '../../hooks/dragAssign'
import { useT } from '../../i18n'
import './ButtonCard.css'

interface Props {
  def: PadButtonDef
  side: 'left' | 'right'
  entries: UsageEntry[]
  conflicts: Map<number, string[]>
  pressed: boolean
  focused: boolean
  /** Part of the current highlight (focus / chord partner / selected event). */
  lit: boolean
  /** Something else is highlighted: fade this card. */
  dim: boolean
  /** When something is highlighted, tells whether an entry belongs to it. */
  isRelated: ((e: UsageEntry) => boolean) | null
  /** Short glyph for a chord partner in the user's controller style. */
  glyphOf(code: number): string | undefined
  selectedIndex: number | null
  profile: GameProfile
  cardRef(el: HTMLElement | null): void
  onFocus(): void
  onSelectBinding(index: number): void
}

const MAX = 4

export function ButtonCard(p: Props) {
  const t = useT()
  // Related entries first so a highlighted chord is never hidden behind "+N more".
  const ordered = p.isRelated ? [...p.entries].sort((x, y) => Number(p.isRelated!(y)) - Number(p.isRelated!(x))) : p.entries
  const shown = p.focused ? ordered : ordered.slice(0, MAX)
  const hidden = p.entries.length - shown.length
  const cls = [
    'bcard',
    'glass',
    p.side,
    p.entries.length ? 'bound' : 'unbound',
    p.pressed && 'pressed',
    p.focused && 'focused',
    p.lit && 'lit',
    p.dim && 'dim',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={p.cardRef} className={cls} onClick={p.onFocus} {...dropTarget('gamepad', p.def.code)}>
      <div className="bcard-head">
        <span className="glyph" style={p.def.color ? { background: p.def.color, color: '#fff' } : undefined}>
          {p.def.glyph}
        </span>
        <span className="bcard-label">{p.def.label}</span>
        <span className="bcard-count">{p.entries.length || ''}</span>
      </div>
      {shown.length > 0 && (
        <ul className="bcard-list">
          {shown.map((e, i) => {
            const mods = e.combo.filter((c) => c !== p.def.code)
            const conflict = p.conflicts.has(e.index)
            const related = !p.isRelated || p.isRelated(e)
            return (
              <li
                key={`${e.index}-${i}`}
                className={[
                  'bcard-item',
                  conflict && 'conflict',
                  e.alias && 'alias',
                  p.selectedIndex === e.index && 'selected',
                  mods.length > 0 && 'chorded',
                  !related && 'faded',
                ]
                  .filter(Boolean)
                  .join(' ')}
                title={conflict ? t('stage.conflictsWith', { names: p.conflicts.get(e.index)!.join(', ') }) : e.alias ? t('stage.viaAlias') : undefined}
                onClick={(ev) => {
                  ev.stopPropagation()
                  p.onSelectBinding(e.index)
                }}
              >
                <span className="name">{e.name}</span>
                {mods.length > 0 && (
                  <span className="mods">
                    {mods.map((m) => (
                      <span key={m} className="mod-chip">
                        {p.glyphOf(m) ?? codeLabel(p.profile, 'gamepad', m)}
                      </span>
                    ))}
                  </span>
                )}
              </li>
            )
          })}
          {hidden > 0 && <li className="bcard-more">{t('stage.more', { count: hidden })}</li>}
        </ul>
      )}
    </div>
  )
}
