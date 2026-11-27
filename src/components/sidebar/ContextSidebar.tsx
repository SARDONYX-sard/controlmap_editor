import { useMemo, useState } from 'react'
import { findConflicts } from '../../core/analysis'
import { useEditor } from '../../store/editor'
import { useDiff } from '../../store/selectors'
import { Icon } from '../ui/controls'
import { useT } from '../../i18n'
import './ContextSidebar.css'

/** Input contexts (blank-line separated blocks of the control map). */
export function ContextSidebar() {
  const doc = useEditor((s) => s.doc)
  const current = useEditor((s) => s.context)
  const setContext = useEditor((s) => s.setContext)
  const [q, setQ] = useState('')
  const t = useT()
  const diff = useDiff()

  const items = useMemo(() => {
    if (!doc) return []
    const needle = q.trim().toLowerCase()
    return doc.contexts
      .map((c, i) => {
        const conflicts = (['keyboard', 'mouse', 'gamepad'] as const).reduce(
          (n, d) => n + findConflicts(doc, i, d).size,
          0,
        )
        return { c, i, conflicts }
      })
      .filter(
        ({ c }) =>
          !needle || c.name.toLowerCase().includes(needle) || c.bindings.some((b) => b.name.toLowerCase().includes(needle)),
      )
  }, [doc, q])

  return (
    <aside className="sidebar">
      <div className="search">
        <Icon name="search" size={14} />
        <input placeholder={t('sidebar.filter')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="sidebar-section">{t('sidebar.section')}</div>
      <nav className="ctx-list">
        {items.map(({ c, i, conflicts }) => (
          <button key={c.id} className={`ctx ${i === current ? 'active' : ''}`} onClick={() => setContext(i)}>
            <span className="ctx-index">{i}</span>
            <span className="ctx-text">
              <span className="ctx-name">{c.name}</span>
              <span className="ctx-sub">{c.bindings.slice(0, 3).map((b) => b.name).join(' · ')}</span>
            </span>
            <span className="ctx-meta">
              {diff?.perContext.get(i) && (
                <span className="ctx-changed" title={t('diff.changed')}>
                  {diff.perContext.get(i)}
                </span>
              )}
              {conflicts > 0 && (
                <span className="ctx-warn" title={t('sidebar.conflicts', { count: conflicts })}>
                  <Icon name="warn" size={12} />
                </span>
              )}
              <span className="ctx-count">{c.bindings.length}</span>
            </span>
          </button>
        ))}
      </nav>
    </aside>
  )
}
