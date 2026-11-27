import { useMemo } from 'react'
import { findInputEverywhere } from '../../core/analysis'
import { swapInputs } from '../../core/edit'
import { codeLabel, codeOptions } from '../../core/games'
import { papyrusKeycode } from '../../core/papyrus'
import type { Device } from '../../core/types'
import { useT } from '../../i18n'
import { useEditor } from '../../store/editor'
import { useProfile } from '../../store/selectors'
import './InputTools.css'

interface Props {
  device: Device
  code: number
  /** Called with the other code after a swap so the caller can move focus. */
  onSwapped?(other: number): void
}

/** Swap-this-input control plus a reverse lookup of the input in other contexts. */
export function InputTools({ device, code, onSwapped }: Props) {
  const t = useT()
  const profile = useProfile()
  const doc = useEditor((s) => s.doc)
  const context = useEditor((s) => s.context)
  const { apply, select, notify } = useEditor.getState()

  const elsewhere = useMemo(
    () => (doc ? findInputEverywhere(doc, device, code).filter((u) => u.context !== context) : []),
    [doc, device, code, context],
  )
  if (!doc) return null

  const label = codeLabel(profile, device, code)
  const papyrus = papyrusKeycode(device, code)
  const swap = (raw: string) => {
    const other = Number(raw)
    if (!raw || other === code) return
    apply((d) => swapInputs(d, context, device, code, other))
    notify(t('tools.swapped', { a: label, b: codeLabel(profile, device, other) }))
    onSwapped?.(other)
  }

  return (
    <div className="input-tools">
      <div className="it-row">
        <select className="it-swap" value="" onChange={(e) => swap(e.target.value)}>
          <option value="">{t('tools.swapInput', { input: label })}</option>
          {codeOptions(profile, device)
            .filter((o) => o.code !== code)
            .map((o) => (
              <option key={o.code} value={o.code}>
                {o.label}
              </option>
            ))}
        </select>
        {papyrus !== null && <span className="it-papyrus">{t('tools.papyrus', { code: papyrus })}</span>}
      </div>
      <div className="it-row wrap">
        <span className="muted it-label">{elsewhere.length ? t('tools.usedIn') : t('tools.unusedElsewhere')}</span>
        {elsewhere.map((u, i) => (
          <button key={i} className="pill small" onClick={() => select({ context: u.context, index: u.index })}>
            <span className="muted">{doc.contexts[u.context].name} ›</span> {u.name}
          </button>
        ))}
      </div>
    </div>
  )
}
