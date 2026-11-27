import { useMemo, useState } from 'react'
import { GAMES } from '../../core/games'
import { useT } from '../../i18n'
import { applyPatchToEditor, currentPatch, migrateTo, migrationTargets, usePatchIO } from '../../hooks/usePatchIO'
import { useEditor } from '../../store/editor'
import { usePresets } from '../../store/presets'
import { Button, Icon } from '../ui/controls'
import { Modal } from './Modal'

/** Share link, patch files and locally saved presets. */
export function SharePanel({ onOpenFile }: { onOpenFile(): void }) {
  const t = useT()
  const doc = useEditor((s) => s.doc)
  const base = useEditor((s) => s.base)
  const game = useEditor((s) => s.game)
  const { setPanel } = useEditor.getState()
  const { copyLink, downloadPatch } = usePatchIO()
  const presets = usePresets((s) => s.presets)
  const { save, remove } = usePresets.getState()
  const [name, setName] = useState('')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const patch = useMemo(() => currentPatch(), [doc, base])
  const close = () => setPanel(null)
  const count = patch?.entries.length ?? 0

  return (
    <Modal title={t('share.title')} onClose={close} wide>
      <section className="share-sec">
        <h3>{t('share.changes', { count })}</h3>
        <p className="muted">{t('share.explain')}</p>
        <div className="share-actions">
          <Button variant="primary" disabled={!count} onClick={copyLink} icon={<Icon name="open" />}>
            {t('share.copyLink')}
          </Button>
          <Button disabled={!count} onClick={() => downloadPatch()} icon={<Icon name="save" />}>
            {t('share.downloadPatch')}
          </Button>
          <Button onClick={onOpenFile}>{t('share.applyFile')}</Button>
        </div>
      </section>

      {migrationTargets(game).length > 0 && (
        <section className="share-sec">
          <h3>{t('share.migrate')}</h3>
          <p className="muted">{t('share.migrateExplain')}</p>
          <div className="share-actions">
            {migrationTargets(game).map((g) => (
              <Button key={g} disabled={!base} onClick={() => migrateTo(g).then(close)}>
                {GAMES[game].short} → {GAMES[g].short}
              </Button>
            ))}
          </div>
        </section>
      )}

      <section className="share-sec">
        <h3>{t('share.presets')}</h3>
        <form
          className="share-actions"
          onSubmit={(e) => {
            e.preventDefault()
            if (patch && name.trim()) save(name.trim(), patch)
            setName('')
          }}
        >
          <input className="share-input" placeholder={t('share.presetName')} value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" disabled={!count || !name.trim()}>
            {t('share.savePreset')}
          </Button>
        </form>
        {presets.length === 0 ? (
          <p className="muted">{t('share.noPresets')}</p>
        ) : (
          <ul className="preset-list">
            {presets.map((p) => (
              <li key={p.id} className="preset">
                <span className="preset-name">{p.name}</span>
                <span className="muted">
                  {GAMES[p.patch.game]?.short} · {t('share.changes', { count: p.patch.entries.length })}
                </span>
                <Button className="sm" onClick={() => applyPatchToEditor(p.patch).then(close)}>
                  {t('share.apply')}
                </Button>
                <Button className="sm" variant="ghost" onClick={() => downloadPatch(p.patch)} icon={<Icon name="save" size={12} />} />
                <Button className="sm" variant="ghost" onClick={() => remove(p.id)} icon={<Icon name="x" size={12} />} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Modal>
  )
}
