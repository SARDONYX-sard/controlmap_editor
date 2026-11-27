import { useMemo } from 'react'
import { lineDiff, normalizeLines } from '../../core/diff'
import { GAMES } from '../../core/games'
import { printControlMap } from '../../core/print'
import { hasErrors } from '../../core/validate'
import { useT } from '../../i18n'
import { useEditor } from '../../store/editor'
import { useIssues } from '../../store/selectors'
import { Button, Icon } from '../ui/controls'
import { Modal } from './Modal'

const CONTEXT_LINES = 2

/** Shows exactly which lines will change before downloading. */
export function ExportPanel({ onDownload }: { onDownload(): void }) {
  const t = useT()
  const doc = useEditor((s) => s.doc)
  const original = useEditor((s) => s.original)
  const base = useEditor((s) => s.base)
  const game = useEditor((s) => s.game)
  const { setPanel } = useEditor.getState()
  const issues = useIssues()
  const profile = GAMES[game]

  const { ops, added, removed, against } = useMemo(() => {
    if (!doc) return { ops: [], added: 0, removed: 0, against: '' }
    const before = original ?? (base ? printControlMap(base) : '')
    const ops = lineDiff(normalizeLines(before), normalizeLines(printControlMap(doc)))
    return {
      ops,
      added: ops.filter((o) => o.op === '+').length,
      removed: ops.filter((o) => o.op === '-').length,
      against: original ? 'export.openedFile' : 'export.vanilla',
    } as const
  }, [doc, original, base])

  if (!doc) return null
  const close = () => setPanel(null)
  // Only show changed lines plus a little context.
  const keep = ops.map((_, i) => ops.slice(Math.max(0, i - CONTEXT_LINES), i + CONTEXT_LINES + 1).some((x) => x.op !== ' '))

  return (
    <Modal
      wide
      title={t('export.title', { file: profile.exportName })}
      onClose={close}
      footer={
        <>
          <span className="muted grow">{t('export.installTo', { path: profile.installPath })}</span>
          <Button onClick={close}>{t('export.cancel')}</Button>
          <Button
            variant="primary"
            icon={<Icon name="save" />}
            onClick={() => {
              onDownload()
              close()
            }}
          >
            {t('export.download')}
          </Button>
        </>
      }
    >
      {hasErrors(issues) && (
        <p className="export-warn">
          <Icon name="warn" size={13} /> {t('export.hasErrors')}{' '}
          <button className="link-btn" onClick={() => setPanel('issues')}>
            {t('issues.title')}
          </button>
        </p>
      )}
      <p className="muted">
        {against && t('export.against', { what: t(against as 'export.openedFile') })} ·{' '}
        {t('export.lines', { added, removed })}
      </p>
      {added + removed === 0 ? (
        <p className="muted">{t('export.noChanges')}</p>
      ) : (
        <pre className="line-diff">
          {ops.map((o, i) =>
            keep[i] ? (
              <div key={i} className={`ld ${o.op === '+' ? 'add' : o.op === '-' ? 'del' : ''}`}>
                <span className="ld-op">{o.op}</span>
                {o.text}
              </div>
            ) : keep[i - 1] ? (
              <div key={i} className="ld gap">⋯</div>
            ) : null,
          )}
        </pre>
      )}
    </Modal>
  )
}
