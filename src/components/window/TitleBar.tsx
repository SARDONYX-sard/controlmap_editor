import { GAMES, GAME_IDS } from '../../core/games'
import type { GameId } from '../../core/types'
import { useEditor } from '../../store/editor'
import { Button, Icon, Segmented } from '../ui/controls'
import { SettingsMenu } from './SettingsMenu'
import { useT } from '../../i18n'
import './TitleBar.css'

interface Props {
  onOpen(): void
  onDefaults(game: GameId): void
}

export function TitleBar({ onOpen, onDefaults }: Props) {
  const game = useEditor((s) => s.game)
  const doc = useEditor((s) => s.doc)
  const canUndo = useEditor((s) => s.past.length > 0)
  const canRedo = useEditor((s) => s.future.length > 0)
  const { setGame, undo, redo } = useEditor.getState()
  const t = useT()

  return (
    <header className="titlebar">
      <div className="traffic" aria-hidden>
        <span className="tl red" />
        <span className="tl yellow" />
        <span className="tl green" />
      </div>

      <div className="title">
        <strong>{t('app.title')}</strong>
        <span className="muted">{doc ? doc.fileName : GAMES[game].label}</span>
      </div>

      <Segmented<GameId>
        value={game}
        size="sm"
        onChange={setGame}
        options={GAME_IDS.map((id) => ({ value: id, label: GAMES[id].short, title: GAMES[id].label }))}
      />

      <SettingsMenu />

      <div className="toolbar">
        <Button variant="ghost" title={t('titlebar.undo')} disabled={!canUndo} onClick={undo} icon={<Icon name="undo" />} />
        <Button variant="ghost" title={t('titlebar.redo')} disabled={!canRedo} onClick={redo} icon={<Icon name="redo" />} />
        <span className="sep" />
        <Button title={t('titlebar.defaultsTitle')} onClick={() => onDefaults(game)} icon={<Icon name="reset" />}>
          {t('titlebar.defaults')}
        </Button>
        <Button title={t('titlebar.openTitle')} onClick={onOpen} icon={<Icon name="open" />}>
          {t('titlebar.open')}
        </Button>
        <Button disabled={!doc} onClick={() => useEditor.getState().setPanel('share')} icon={<Icon name="plus" />}>
          {t('share.button')}
        </Button>
        <Button
          variant="primary"
          disabled={!doc}
          title={t('titlebar.exportTitle', { file: GAMES[game].exportName })}
          onClick={() => useEditor.getState().setPanel('export')}
          icon={<Icon name="save" />}
        >
          {t('titlebar.export')}
        </Button>
      </div>
    </header>
  )
}
