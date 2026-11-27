import { useMemo } from 'react'
import { baseBinding, diffBinding, revertTo } from '../../core/diff'
import { getBinding, hasBit, swapValues, toggleBit, updateBinding } from '../../core/edit'
import { valueLabel } from '../../core/value'
import { printControlMap } from '../../core/print'
import { DEVICES, type Device } from '../../core/types'
import { useEditor } from '../../store/editor'
import { useConflicts, useProfile } from '../../store/selectors'
import { ValueEditor } from './ValueEditor'
import { useT, type I18nKey } from '../../i18n'
import './Inspector.css'

const FLAG_HELP: I18nKey[] = [
  'flags.b0', 'flags.b1', 'flags.b2', 'flags.b3', 'flags.b4', 'flags.b5',
  'flags.b6', 'flags.b7', 'flags.b8', 'flags.b9', 'flags.b10',
]

/** Editor for the selected user event. */
export function Inspector() {
  const doc = useEditor((s) => s.doc)
  const ref = useEditor((s) => s.selected)
  const view = useEditor((s) => s.view)
  const base = useEditor((s) => s.base)
  const { editValue, editRemap, editFlags, startRecord, apply } = useEditor.getState()
  const profile = useProfile()
  const t = useT()
  const conflicts: Record<Device, Map<number, string[]>> = {
    keyboard: useConflicts('keyboard'),
    mouse: useConflicts('mouse'),
    gamepad: useConflicts('gamepad'),
  }
  const binding = getBinding(doc, ref)

  const aliasNames = useMemo(() => doc?.contexts[0]?.bindings.map((b) => b.name) ?? [], [doc])
  const rawLine = useMemo(() => {
    if (!binding) return ''
    const out = printControlMap({ fileName: '', header: [], contexts: [{ id: '', name: '', commented: false, bindings: [binding] }] })
    return out.trim()
  }, [binding])

  if (!doc || !ref || !binding) {
    return (
      <section className="panel inspector empty">
        <span className="muted">{t('inspector.empty')}</span>
      </section>
    )
  }

  const vanilla = baseBinding(base, ref.context, binding.name)
  const diff = base ? diffBinding(binding, vanilla) : null
  const swapTargets = doc.contexts[ref.context].bindings
    .map((b, index) => ({ index, name: b.name }))
    .filter((o) => o.index !== ref.index)
  const order: Device[] = view === 'gamepad' ? ['gamepad', 'keyboard', 'mouse'] : DEVICES.slice()
  const flagHelp = (bit: number) =>
    bit === 11
      ? t(profile.family === 'skyrim' ? 'flags.b11Skyrim' : 'flags.b11Fallout')
      : t(FLAG_HELP[bit] ?? 'flags.unknown')
  const flagBits = Math.max(profile.flagNames.length, binding.flags ? Math.floor(Math.log2(binding.flags)) + 1 : 0)

  return (
    <section className="panel inspector">
      <header className="panel-head">
        <span className="panel-title">{binding.name}</span>
        <span className="muted">{doc.contexts[ref.context].name}</span>
        {diff?.status === 'added' && <span className="diff-tag added">{t('diff.added')}</span>}
        {diff?.status === 'changed' && vanilla && (
          <button className="diff-tag changed" onClick={() => apply((d) => updateBinding(d, ref, (b) => revertTo(b, vanilla)))}>
            ↺ {t('diff.revert')}
          </button>
        )}
      </header>

      <div className="inspector-body">
        {order.map((d) => (
          <ValueEditor
            key={d}
            profile={profile}
            device={d}
            value={binding.values[d]}
            remap={binding.remap[d]}
            aliasNames={ref.context === 0 ? [] : aliasNames}
            conflictWith={conflicts[d].get(ref.index)}
            onChange={(v) => editValue(ref, d, v)}
            onRemap={(on) => editRemap(ref, d, on)}
            onRecord={(mode) => startRecord({ ref, device: d === 'gamepad' ? 'gamepad' : 'keyboard', mode })}
            modified={!!diff?.devices.includes(d)}
            vanilla={vanilla ? valueLabel(profile, d, vanilla.values[d]) : undefined}
            swapTargets={swapTargets}
            onSwap={(index) => apply((doc) => swapValues(doc, ref, { context: ref.context, index }, d))}
          />
        ))}

        <div className="flags">
          <div className="vedit-head">
            <span className="vedit-title">
              {diff?.flags && <span className="mod-dot" title={t('diff.changed')} />}
              {t('inspector.flags')}
            </span>
            <span className="help-dot" title={t('flags.help')}>?</span>
            <code className="flag-hex">{binding.flags === null ? t('inspector.flagsNone') : `0x${binding.flags.toString(16)}`}</code>
          </div>
          <div className="flag-grid">
            {Array.from({ length: flagBits }, (_, bit) => (
              <label key={bit} className={`flag ${hasBit(binding.flags, bit) ? 'on' : ''}`} title={flagHelp(bit)}>
                <input type="checkbox" checked={hasBit(binding.flags, bit)} onChange={() => editFlags(ref, toggleBit(binding.flags, bit))} />
                <span>{profile.flagNames[bit] ?? t('inspector.bit', { bit })}</span>
              </label>
            ))}
          </div>
        </div>

        <pre className="raw" title={t('inspector.raw')}>{rawLine}</pre>
      </div>
    </section>
  )
}
