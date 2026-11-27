import { useMemo } from 'react'
import { getBinding, hasBit, toggleBit } from '../../core/edit'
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
  const { editValue, editRemap, editFlags, startRecord } = useEditor.getState()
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
          />
        ))}

        <div className="flags">
          <div className="vedit-head">
            <span className="vedit-title">{t('inspector.flags')}</span>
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
