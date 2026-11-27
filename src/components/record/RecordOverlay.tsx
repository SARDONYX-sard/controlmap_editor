import { getBinding } from '../../core/edit'
import { codeLabel } from '../../core/games'
import { useRecorder } from '../../hooks/useRecorder'
import { useEditor } from '../../store/editor'
import { useLive } from '../../store/live'
import { useProfile } from '../../store/selectors'
import { Button } from '../ui/controls'
import { useT } from '../../i18n'
import './RecordOverlay.css'

/** Modal shown while recording; captures a chord and commits it on release. */
export function RecordOverlay() {
  const { session, capture, device, mouse } = useRecorder()
  const doc = useEditor((s) => s.doc)
  const stopRecord = useEditor((s) => s.stopRecord)
  const padName = useLive((s) => s.padName)
  const profile = useProfile()
  const t = useT()
  if (!session) return null

  const binding = getBinding(doc, session.ref)
  const isPad = session.device === 'gamepad'
  const shownDevice = device ?? (isPad ? 'gamepad' : 'keyboard')

  return (
    <div className="rec-backdrop" onContextMenu={(e) => e.preventDefault()}>
      <div className="rec-sheet glass" role="dialog" aria-modal>
        <div className="rec-pulse" />
        <div className="rec-title">
          <strong>{t('record.title', { name: binding?.name ?? '' })}</strong>
          <span className="muted"> · {t(session.mode === 'replace' ? 'record.replace' : 'record.append')}</span>
        </div>
        <p className="muted rec-help">
          {isPad
            ? padName
              ? t('record.padReady', { pad: padName })
              : t('record.padMissing')
            : t('record.keyboard')}
        </p>

        <div className="rec-capture">
          {capture.chord.length === 0 ? (
            <span className="muted">{t('record.waiting')}</span>
          ) : (
            capture.chord.map((c, i) => (
              <span key={c} className={`chip code ${capture.held.includes(c) ? 'held' : ''}`}>
                {i > 0 && <span className="plus">+</span>}
                {codeLabel(profile, shownDevice, c)}
              </span>
            ))
          )}
        </div>

        {!isPad && (
          <div
            className="rec-mousepad"
            onMouseDown={(e) => {
              e.preventDefault()
              mouse.down(e.button)
            }}
            onMouseUp={(e) => mouse.up(e.button)}
            onWheel={(e) => mouse.wheel(e.deltaY)}
            onDoubleClick={(e) => e.preventDefault()}
          >
            {t('record.mousepad')}
            <button
              className="rec-move"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => mouse.move()}
              title={t('record.useMoveTitle')}
            >
              {t('record.useMove')}
            </button>
          </div>
        )}

        <div className="rec-foot">
          <Button variant="plain" onClick={stopRecord}>
            {t('record.cancel')}
          </Button>
        </div>
      </div>
    </div>
  )
}
