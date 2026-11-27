import { setValue } from '../../core/edit'
import type { Issue } from '../../core/validate'
import { useT, type I18nKey } from '../../i18n'
import { useEditor } from '../../store/editor'
import { useIssues } from '../../store/selectors'
import { Button, Icon } from '../ui/controls'
import { Modal } from './Modal'

/** All validation problems (including cross-context conflicts) with quick fixes. */
export function IssuesPanel() {
  const t = useT()
  const doc = useEditor((s) => s.doc)
  const { setPanel, select, apply } = useEditor.getState()
  const issues = useIssues()
  if (!doc) return null

  const close = () => setPanel(null)
  const errors = issues.filter((i) => i.severity === 'error').length
  const goto = (i: Issue) => {
    select({ context: i.context, index: i.index })
    close()
  }
  const unbind = (i: Issue) => i.device && apply((d) => setValue(d, { context: i.context, index: i.index }, i.device!, []))

  return (
    <Modal
      title={
        <>
          {t('issues.title')} <span className="muted">{t('issues.summary', { errors, warnings: issues.length - errors })}</span>
        </>
      }
      onClose={close}
      wide
    >
      {issues.length === 0 ? (
        <p className="muted">{t('issues.none')}</p>
      ) : (
        <ul className="issue-list">
          {issues.map((i, n) => {
            const ctx = doc.contexts[i.context]
            const name = ctx?.bindings[i.index]?.name ?? ''
            return (
              <li key={n} className={`issue ${i.severity}`}>
                <Icon name="warn" size={13} />
                <span className="issue-where">
                  {ctx?.name} › <strong>{name}</strong>
                  {i.device && <span className="muted"> · {t(`value.${i.device}`)}</span>}
                </span>
                <span className="issue-msg">{t(`issues.${i.code}` as I18nKey, i.params)}</span>
                <span className="issue-actions">
                  {i.code === 'conflict' && (
                    <Button className="sm" variant="ghost" onClick={() => unbind(i)}>
                      {t('issues.unbind')}
                    </Button>
                  )}
                  <Button className="sm" onClick={() => goto(i)}>
                    {t('issues.goto')}
                  </Button>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}
