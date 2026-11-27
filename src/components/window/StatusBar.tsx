import { useMemo } from 'react'
import { activeBindings } from '../../core/analysis'
import { GAMES } from '../../core/games'
import { useEditor } from '../../store/editor'
import { useLive } from '../../store/live'
import { useConflicts, useIssues } from '../../store/selectors'
import { useT } from '../../i18n'
import './StatusBar.css'

export function StatusBar() {
  const doc = useEditor((s) => s.doc)
  const context = useEditor((s) => s.context)
  const game = useEditor((s) => s.game)
  const view = useEditor((s) => s.view)
  const padName = useLive((s) => s.padName)
  const pad = useLive((s) => s.pad)
  const keys = useLive((s) => s.keys)
  const t = useT()
  const issues = useIssues()
  const errors = issues.filter((i) => i.severity === 'error').length
  const conflicts = useConflicts(view === 'gamepad' ? 'gamepad' : 'keyboard')

  const live = useMemo(() => {
    if (!doc) return []
    const idx = view === 'gamepad' ? activeBindings(doc, context, 'gamepad', pad) : activeBindings(doc, context, 'keyboard', keys)
    return idx.map((i) => doc.contexts[context].bindings[i].name)
  }, [doc, context, view, pad, keys])

  return (
    <footer className="statusbar">
      <span className={`dot ${padName ? 'on' : ''}`} />
      <span className="muted ellipsis" title={padName ?? undefined}>
        {padName ? padName.replace(/\s*\(.*$/, '') : t('status.noPad')}
      </span>
      <span className="sep" />
      <span className="muted">{GAMES[game].installPath}</span>
      <span className="grow" />
      {conflicts.size > 0 && <span className="warn-text">{t('status.conflicts', { count: conflicts.size })}</span>}
      {doc && issues.length > 0 && (
        <button className={`issues-btn ${errors ? 'error' : ''}`} onClick={() => useEditor.getState().setPanel('issues')}>
          {t('issues.summary', { errors, warnings: issues.length - errors })}
        </button>
      )}
      {live.length > 0 && <span className="live-pill">▶ {live.join(', ')}</span>}
    </footer>
  )
}
