import { useState } from 'react'
import { codeOptions, type GameProfile } from '../../core/games'
import { parseNumber } from '../../core/parse'
import type { Atom, BindingValue, Device } from '../../core/types'
import { papyrusKeycode } from '../../core/papyrus'
import { addCombo, atomLabel, removeAtom } from '../../core/value'
import { Button, Icon, Switch } from '../ui/controls'
import { useT } from '../../i18n'

interface Props {
  profile: GameProfile
  device: Device
  value: BindingValue
  remap: boolean
  /** Event names of context 0 usable as `!0,Name` aliases. */
  aliasNames: string[]
  conflictWith?: string[]
  onChange(v: BindingValue): void
  onRemap(on: boolean): void
  onRecord(mode: 'replace' | 'append'): void
  /** Differs from vanilla. */
  modified?: boolean
  /** Human-readable vanilla value, shown when modified. */
  vanilla?: string
  /** Other events of the context, for "swap with". */
  swapTargets: { index: number; name: string }[]
  onSwap(index: number): void
}

export function ValueEditor(p: Props) {
  const [chord, setChord] = useState(false)
  const t = useT()

  const add = (raw: string) => {
    if (!raw) return
    const atom: Atom = raw.startsWith('alias:')
      ? { kind: 'alias', context: 0, name: raw.slice(6) }
      : { kind: 'code', code: parseNumber(raw) }
    if (chord && p.value.length) {
      const last = p.value.length - 1
      p.onChange(p.value.map((c, i) => (i === last ? [...c, atom] : c)))
    } else p.onChange(addCombo(p.value, [atom]))
  }

  return (
    <div className={`vedit ${p.modified ? 'modified' : ''}`}>
      <div className="vedit-head">
        <span className="vedit-title">
          {p.modified && <span className="mod-dot" title={t('diff.changed')} />}
          {t(`value.${p.device}`)}
        </span>
        {p.conflictWith && p.conflictWith.length > 0 && (
          <span className="vedit-conflict" title={p.conflictWith.join(', ')}>
            <Icon name="warn" size={12} />{' '}
            {t('value.sharesInput', { names: p.conflictWith.slice(0, 2).join(', ') + (p.conflictWith.length > 2 ? '…' : '') })}
          </span>
        )}
        <Switch checked={p.remap} onChange={p.onRemap} label={t('value.remappable')} />
      </div>

      <div className="vedit-chips">
        {p.value.length === 0 && <span className="muted">{t('value.unbound')}</span>}
        {p.value.map((combo, ci) => (
          <span key={ci} className="combo">
            {ci > 0 && <span className="or">{t('value.or')}</span>}
            {combo.map((a, ai) => (
              <span
                key={ai}
                className={`chip ${a.kind}`}
                title={
                  a.kind === 'code' && papyrusKeycode(p.device, a.code) !== null
                    ? t('tools.papyrus', { code: papyrusKeycode(p.device, a.code)! })
                    : undefined
                }
              >
                {ai > 0 && <span className="plus">+</span>}
                {atomLabel(p.profile, p.device, a)}
                <button className="chip-x" title={t('value.remove')} onClick={() => p.onChange(removeAtom(p.value, ci, ai))}>
                  <Icon name="x" size={10} />
                </button>
              </span>
            ))}
          </span>
        ))}
      </div>

      {p.modified && p.vanilla !== undefined && <div className="vedit-vanilla">{t('diff.vanilla', { value: p.vanilla })}</div>}

      <div className="vedit-actions">
        <Button variant="danger" className="sm" onClick={() => p.onRecord('replace')} icon={<Icon name="record" size={12} />}>
          {t('value.record')}
        </Button>
        <Button className="sm" onClick={() => p.onRecord('append')} title={t('value.altTitle')} icon={<Icon name="plus" size={12} />}>
          {t('value.alt')}
        </Button>
        <select className="add-select" value="" onChange={(e) => add(e.target.value)} title={t('value.addTitle')}>
          <option value="">{t('value.add')}</option>
          <optgroup label={t('value.inputs')}>
            {codeOptions(p.profile, p.device).map((o) => (
              <option key={o.code} value={`0x${o.code.toString(16)}`}>
                {o.label}
              </option>
            ))}
          </optgroup>
          {p.aliasNames.length > 0 && (
            <optgroup label={t('value.aliasGroup')}>
              {p.aliasNames.map((n) => (
                <option key={n} value={`alias:${n}`}>
                  → {n}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {p.swapTargets.length > 0 && (
          <select className="add-select" value="" onChange={(e) => e.target.value && p.onSwap(Number(e.target.value))}>
            <option value="">{t('tools.swapWith')}</option>
            {p.swapTargets.map((o) => (
              <option key={o.index} value={o.index}>
                {o.name}
              </option>
            ))}
          </select>
        )}
        <label className="chord-toggle" title={t('value.chordTitle')}>
          <input type="checkbox" checked={chord} onChange={(e) => setChord(e.target.checked)} /> {t('value.chord')}
        </label>
        {p.value.length > 0 && (
          <Button variant="ghost" className="sm" onClick={() => p.onChange([])}>
            {t('value.clear')}
          </Button>
        )}
      </div>
    </div>
  )
}
