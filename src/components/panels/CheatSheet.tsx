import { useMemo, useRef, useState } from 'react'
import { DEVICES } from '../../core/types'
import { valueLabel } from '../../core/value'
import { useT } from '../../i18n'
import { useEditor } from '../../store/editor'
import { useProfile } from '../../store/selectors'
import { Button, Segmented } from '../ui/controls'
import { Modal } from './Modal'
import { renderSheetPng, type SheetSection } from './sheetPng'

type Scope = 'context' | 'all'

/** Printable / downloadable binding table for mod pages and quick reference. */
export function CheatSheet() {
  const t = useT()
  const doc = useEditor((s) => s.doc)
  const context = useEditor((s) => s.context)
  const profile = useProfile()
  const [scope, setScope] = useState<Scope>('context')
  const [hideEmpty, setHideEmpty] = useState(true)
  const sheet = useRef<HTMLDivElement>(null)

  const sections: SheetSection[] = useMemo(() => {
    if (!doc) return []
    const ctxs = scope === 'all' ? doc.contexts : [doc.contexts[context]]
    return ctxs.map((c) => ({
      title: c.name,
      rows: c.bindings
        .map((b) => [b.name, ...DEVICES.map((d) => (b.values[d].length ? valueLabel(profile, d, b.values[d]) : ''))])
        .filter((r) => !hideEmpty || r.slice(1).some(Boolean)),
    }))
  }, [doc, context, scope, hideEmpty, profile])

  const headers = [t('sheet.event'), t('value.keyboard'), t('value.mouse'), t('value.gamepad')]
  const download = () => {
    const a = document.createElement('a')
    a.href = renderSheetPng(sections, headers, window.matchMedia('(prefers-color-scheme: dark)').matches)
    a.download = `controlmap-${scope === 'all' ? 'all' : sections[0]?.title ?? 'sheet'}.png`
    a.click()
  }

  return (
    <Modal
      wide
      title={t('sheet.title')}
      onClose={() => useEditor.getState().setPanel(null)}
      footer={
        <>
          <Segmented<Scope>
            size="sm"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'context', label: t('sheet.current') },
              { value: 'all', label: t('sheet.all') },
            ]}
          />
          <label className="chord-toggle">
            <input type="checkbox" checked={hideEmpty} onChange={(e) => setHideEmpty(e.target.checked)} /> {t('sheet.hideEmpty')}
          </label>
          <span className="grow" />
          <Button onClick={() => window.print()}>{t('sheet.print')}</Button>
          <Button variant="primary" onClick={download}>
            {t('sheet.png')}
          </Button>
        </>
      }
    >
      <div className="sheet print-area" ref={sheet}>
        {sections.map((s) => (
          <table key={s.title} className="sheet-table">
            <caption>{s.title}</caption>
            <thead>
              <tr>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </Modal>
  )
}
