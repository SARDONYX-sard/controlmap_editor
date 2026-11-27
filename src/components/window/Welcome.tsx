import { GAMES, GAME_IDS } from '../../core/games'
import type { GameId } from '../../core/types'
import { Button, Icon } from '../ui/controls'
import { useT } from '../../i18n'
import './Welcome.css'

interface Props {
  onOpen(): void
  onDefaults(game: GameId): void
}

export function Welcome({ onOpen, onDefaults }: Props) {
  const t = useT()
  return (
    <div className="welcome">
      <div className="welcome-card glass">
        <div className="welcome-icon">
          <Icon name="pad" size={44} />
        </div>
        <h1>{t('app.title')}</h1>
        <p className="muted">{t('welcome.lead')}</p>
        <div className="welcome-games">
          {GAME_IDS.map((id) => (
            <button key={id} className="game-tile" onClick={() => onDefaults(id)} disabled={!GAMES[id].defaultFile}>
              <span className="game-short">{GAMES[id].short}</span>
              <span className="game-label">{GAMES[id].label}</span>
              <span className="game-path">{GAMES[id].installPath}</span>
              {!GAMES[id].defaultFile && <span className="game-note">{t('welcome.noDefaults')}</span>}
            </button>
          ))}
        </div>
        <Button variant="primary" onClick={onOpen} icon={<Icon name="open" />}>
          {t('welcome.open')}
        </Button>
      </div>
    </div>
  )
}
