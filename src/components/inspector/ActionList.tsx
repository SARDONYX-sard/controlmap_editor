import { useMemo, useState } from 'react'
import { activeBindings } from '../../core/analysis'
import type { Device } from '../../core/types'
import { valueLabel } from '../../core/value'
import { useEditor } from '../../store/editor'
import { useLive } from '../../store/live'
import { refKey } from '../../core/diff'
import { dragSource } from '../../hooks/dragAssign'
import { useConflicts, useCurrentContext, useDiff, useProfile } from '../../store/selectors'
import { Icon } from '../ui/controls'
import { useT } from '../../i18n'
import './ActionList.css'

/** All user events of the current context with their bindings for the active view. */
export function ActionList() {
  const ctx = useCurrentContext()
  const doc = useEditor((s) => s.doc)
  const context = useEditor((s) => s.context)
  const view = useEditor((s) => s.view)
  const selected = useEditor((s) => s.selected)
  const { select, startRecord } = useEditor.getState()
  const profile = useProfile()
  const pad = useLive((s) => s.pad)
  const keys = useLive((s) => s.keys)
  const padConflicts = useConflicts('gamepad')
  const kbConflicts = useConflicts('keyboard')
  const [q, setQ] = useState('')
  const [changedOnly, setChangedOnly] = useState(false)
  const diff = useDiff()
  const t = useT()

  const devices: Device[] = view === 'gamepad' ? ['gamepad'] : ['keyboard', 'mouse']
  const conflicts = view === 'gamepad' ? padConflicts : kbConflicts

  const active = useMemo(() => {
    if (!doc) return new Set<number>()
    return new Set(view === 'gamepad' ? activeBindings(doc, context, 'gamepad', pad) : activeBindings(doc, context, 'keyboard', keys))
  }, [doc, context, view, pad, keys])

  if (!ctx) return null
  const needle = q.trim().toLowerCase()

  return (
    <section className="panel actions">
      <header className="panel-head">
        <span className="panel-title">{ctx.name}</span>
        <span className="muted">{t('actions.events', { count: ctx.bindings.length })}</span>
      </header>
      <div className="search compact">
        <Icon name="search" size={13} />
        <input placeholder={t('actions.filter')} value={q} onChange={(e) => setQ(e.target.value)} />
        {diff && (
          <label className="changed-toggle" title={t('diff.changedOnly')}>
            <input type="checkbox" checked={changedOnly} onChange={(e) => setChangedOnly(e.target.checked)} />
            {t('diff.changedOnly')}
          </label>
        )}
      </div>
      {diff?.removed.get(context) && (
        <div className="removed-note">{t('diff.removed', { names: diff.removed.get(context)!.join(', ') })}</div>
      )}
      <ul className="action-list" title={t('dnd.hint')}>
        {ctx.bindings.map((b, index) => {
          if (needle && !b.name.toLowerCase().includes(needle)) return null
          const d = diff?.changed.get(refKey(context, index))
          if (changedOnly && !d) return null
          const isSel = selected?.context === context && selected.index === index
          const cls = ['action', isSel && 'selected', active.has(index) && 'live', conflicts.has(index) && 'conflict']
            .filter(Boolean)
            .join(' ')
          return (
            <li key={b.id} className={cls} onClick={() => select({ context, index })} {...dragSource({ context, index })}>
              <span className="action-name">
                {conflicts.has(index) && (
                  <span className="warn" title={t('actions.sameInput', { names: conflicts.get(index)!.join(', ') })}>
                    <Icon name="warn" size={12} />
                  </span>
                )}
                {d && <span className={`diff-dot ${d.status}`} title={t(d.status === 'added' ? 'diff.added' : 'diff.changed')} />}
                {b.name}
              </span>
              <span className="action-binds">
                {devices.map((d) => (
                  <span key={d} className={`bind ${b.values[d].length ? '' : 'none'}`}>
                    {valueLabel(profile, d, b.values[d])}
                  </span>
                ))}
              </span>
              <button
                className="rec-mini"
                title={t('actions.record')}
                onClick={(e) => {
                  e.stopPropagation()
                  startRecord({ ref: { context, index }, device: view === 'gamepad' ? 'gamepad' : 'keyboard', mode: 'replace' })
                }}
              >
                <Icon name="record" size={12} />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
