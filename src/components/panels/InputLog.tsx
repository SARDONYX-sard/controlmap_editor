import { useEffect, useState } from 'react'
import { activeBindings } from '../../core/analysis'
import { codeLabel } from '../../core/games'
import type { Device } from '../../core/types'
import { useT } from '../../i18n'
import { useEditor } from '../../store/editor'
import { useLive } from '../../store/live'
import { useProfile } from '../../store/selectors'
import { Button, Icon } from '../ui/controls'

interface Entry {
  id: number
  time: number
  device: Device
  held: number[]
  events: string[]
}

const MAX = 60
let seq = 0

/** Floating log: every new press with the events it triggers in the current context. */
export function InputLog() {
  const t = useT()
  const profile = useProfile()
  const [log, setLog] = useState<Entry[]>([])
  const close = () => useEditor.getState().setPanel(null)

  useEffect(() => {
    const record = (device: Device, prev: Set<number>, next: Set<number>) => {
      if (![...next].some((c) => !prev.has(c))) return // only on new presses
      const { doc, context } = useEditor.getState()
      if (!doc) return
      const events = activeBindings(doc, context, device, next).map((i) => doc.contexts[context].bindings[i].name)
      const entry: Entry = { id: ++seq, time: Date.now(), device, held: [...next], events }
      setLog((l) => [entry, ...l].slice(0, MAX))
    }
    return useLive.subscribe((s, p) => {
      if (s.pad !== p.pad) record('gamepad', p.pad, s.pad)
      if (s.keys !== p.keys) record('keyboard', p.keys, s.keys)
    })
  }, [])

  return (
    <aside className="input-log glass">
      <header className="modal-head">
        <span className="modal-title">{t('log.title')}</span>
        <Button className="sm" variant="ghost" onClick={() => setLog([])}>
          {t('log.clear')}
        </Button>
        <button className="modal-x" onClick={close} aria-label="close">
          <Icon name="x" size={14} />
        </button>
      </header>
      <ol className="log-list">
        {log.length === 0 && <li className="muted">{t('log.hint')}</li>}
        {log.map((e) => (
          <li key={e.id} className="log-entry">
            <span className="log-time">{new Date(e.time).toLocaleTimeString()}</span>
            <span className="log-keys">{e.held.map((c) => codeLabel(profile, e.device, c)).join(' + ')}</span>
            <span className={`log-events ${e.events.length ? '' : 'muted'}`}>
              {e.events.length ? e.events.join(', ') : t('log.none')}
            </span>
          </li>
        ))}
      </ol>
    </aside>
  )
}
