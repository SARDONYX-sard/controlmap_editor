import type { UsageEntry } from '../../core/analysis'
import { codeLabel } from '../../core/games'
import { JIS_LABELS, KEY_BY_CODE, KEYBOARD_LAYOUT, KEYBOARD_LAYOUT_JIS } from '../../core/keys'
import { useSettings } from '../../store/settings'
import { useEditor } from '../../store/editor'
import { useLive } from '../../store/live'
import { useConflicts, useProfile, useSelectedCombos, useUsage } from '../../store/selectors'
import { inputHighlight } from '../../core/highlight'
import { focusKey, parseFocus } from './focus'
import { InputTools } from '../shared/InputTools'
import { KeyCap } from './KeyCap'
import { MousePanel } from './MousePanel'
import { useT } from '../../i18n'
import './KeyboardView.css'

/** Numpad keys are obvious from their block: drop the "Num " prefix there. */
const shortLabel = (block: string, label: string) => (block === 'numpad' && label !== 'Num' ? label.replace(/^Num /, '') : label)

export function KeyboardView() {
  const profile = useProfile()
  const jis = useSettings((s) => s.kbLayout) === 'jis'
  const layout = jis ? KEYBOARD_LAYOUT_JIS : KEYBOARD_LAYOUT
  const t = useT()
  const kbUsage = useUsage('keyboard')
  const mouseUsage = useUsage('mouse')
  const kbConflicts = useConflicts('keyboard')
  const mouseConflicts = useConflicts('mouse')
  const held = useLive((s) => s.keys)
  const focus = useEditor((s) => s.focusInput)
  const context = useEditor((s) => s.context)
  const selected = useEditor((s) => s.selected)
  const { setFocusInput, select } = useEditor.getState()

  const toggle = (id: string) => setFocusInput(focus === id ? null : id)
  const f = parseFocus(focus)
  const detail: UsageEntry[] = f ? ((f.device === 'keyboard' ? kbUsage : mouseUsage).get(f.code) ?? []) : []
  const selectedCombos = useSelectedCombos('keyboard')
  const highlight = inputHighlight(kbUsage, f?.device === 'keyboard' ? f.code : null, f ? [] : selectedCombos)
  const detailConflicts = f?.device === 'mouse' ? mouseConflicts : kbConflicts

  return (
    <div className="kbview">
      <div className="kb-row">
        <div className="keyboard glass">
          {layout.map((block) => (
            <div key={block.id} className={`kb-block ${block.id}`}>
              {block.rows.map((row, ri) => (
                <div key={ri} className="kb-line">
                  {row.map(([id, w], ci) => {
                    if (!id) return <div key={ci} className="kb-gap" style={{ flexGrow: w }} />
                    const code = profile.keyFromEvent(id)
                    const entries = code === undefined ? [] : (kbUsage.get(code) ?? [])
                    const fid = code === undefined ? '' : focusKey('keyboard', code)
                    return (
                      <KeyCap
                        key={id}
                        width={w}
                        label={shortLabel(block.id, (jis && JIS_LABELS[id]) || (KEY_BY_CODE.get(id)?.label ?? id))}
                        entries={entries}
                        disabled={code === undefined}
                        pressed={code !== undefined && held.has(code)}
                        focused={!!fid && focus === fid}
                        lit={!!highlight && code !== undefined && highlight.codes.has(code)}
                        dim={!!highlight && (code === undefined || !highlight.codes.has(code))}
                        conflict={entries.some((e) => kbConflicts.has(e.index))}
                        onClick={() => fid && toggle(fid)}
                        code={code}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
        <MousePanel profile={profile} usage={mouseUsage} focus={focus} onFocus={toggle} />
      </div>

      <div className="kb-detail glass">
        {f ? (
          <>
            <div className="kb-detail-title">
              <span className="keychip">{codeLabel(profile, f.device, f.code)}</span>
              <span className="muted">
                {detail.length ? t('keyboard.bindings', { count: detail.length }) : t('keyboard.unbound')}
              </span>
            </div>
            <div className="kb-detail-list">
              {detail.map((e, i) => (
                <button
                  key={`${e.index}-${i}`}
                  className={[
                    'pill',
                    detailConflicts.has(e.index) && 'conflict',
                    selected?.context === context && selected.index === e.index && 'selected',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => select({ context, index: e.index })}
                >
                  {e.name}
                  {e.combo.length > 1 && (
                    <span className="mods">
                      {' '}
                      ({e.combo.map((c) => codeLabel(profile, f.device, c)).join(' + ')})
                    </span>
                  )}
                  {e.alias && <span className="mods"> · {t('keyboard.alias')}</span>}
                </button>
              ))}
            </div>
            <InputTools device={f.device} code={f.code} onSwapped={(other) => setFocusInput(focusKey(f.device, other))} />
          </>
        ) : (
          <span className="muted">{t('keyboard.hint')}</span>
        )}
      </div>
    </div>
  )
}
