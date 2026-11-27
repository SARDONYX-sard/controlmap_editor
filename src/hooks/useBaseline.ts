import { useEffect } from 'react'
import { contextFallbackName, GAMES } from '../core/games'
import { parseControlMap } from '../core/parse'
import type { ControlMapDoc, GameId } from '../core/types'
import { useEditor } from '../store/editor'

const cache = new Map<GameId, Promise<ControlMapDoc | null>>()

/** Fetches (once per game) the bundled vanilla control map used as the diff baseline. */
export function fetchBaseline(game: GameId): Promise<ControlMapDoc | null> {
  let p = cache.get(game)
  if (!p) {
    const profile = GAMES[game]
    p = profile.defaultFile
      ? fetch(`${import.meta.env.BASE_URL}defaults/${profile.defaultFile}`)
          .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
          .then((text) => parseControlMap(text, profile.exportName, contextFallbackName(profile)))
          .catch(() => null)
      : Promise.resolve(null)
    cache.set(game, p)
  }
  return p
}

/** Keeps `editor.base` in sync with the selected game. */
export function useBaseline() {
  const game = useEditor((s) => s.game)
  useEffect(() => {
    let alive = true
    fetchBaseline(game).then((base) => alive && useEditor.getState().setBase(base))
    return () => {
      alive = false
    }
  }, [game])
}
