import { useEffect } from 'react'
import { contextFallbackName, GAMES } from '../core/games'
import { parseControlMap } from '../core/parse'
import { printControlMap } from '../core/print'
import type { GameId } from '../core/types'
import { useBaseline } from './useBaseline'
import { useShareLinkLoader } from './usePatchIO'
import { useGamepadPoll, useKeyboardLive } from './useLiveInput'
import { useEditor } from '../store/editor'

const STORAGE_KEY = 'controlmap-editor:v1'

interface Stored {
  game: GameId
  fileName?: string
  text?: string
  view?: 'gamepad' | 'kbm'
  original?: string
}

/** Restores / saves the open document (as text) in localStorage. */
export function usePersist() {
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const s = JSON.parse(raw) as Stored
        const { load, setGame, setView } = useEditor.getState()
        if (s.game in GAMES) setGame(s.game)
        if (s.view) setView(s.view)
        if (s.text && s.fileName)
          load(parseControlMap(s.text, s.fileName, contextFallbackName(GAMES[s.game])), s.game, s.original)
      }
    } catch {
      /* storage unavailable */
    }
    let timer = 0
    return useEditor.subscribe((s, prev) => {
      if (s.doc === prev.doc && s.game === prev.game && s.view === prev.view) return
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        const data: Stored = {
          game: s.game,
          view: s.view,
          fileName: s.doc?.fileName,
          text: s.doc ? printControlMap(s.doc) : undefined,
          original: s.original ?? undefined,
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
        } catch {
          /* ignore */
        }
      }, 400)
    })
  }, [])
}

/** Global shortcuts: undo/redo, open, save, escape. */
export function useShortcuts(actions: { open(): void; save(): void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useEditor.getState()
      if (s.recording) return
      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      if (mod && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) s.redo()
        else s.undo()
      } else if (mod && key === 'y') {
        e.preventDefault()
        s.redo()
      } else if (mod && key === 'o') {
        e.preventDefault()
        actions.open()
      } else if (mod && key === 's') {
        e.preventDefault()
        actions.save()
      } else if (key === 'escape') {
        s.select(null)
        s.setFocusInput(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [actions])
}

/** Auto-dismisses toasts. */
export function useToastTimer() {
  const toast = useEditor((s) => s.toast)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => useEditor.setState({ toast: null }), 3500)
    return () => clearTimeout(t)
  }, [toast])
}

/** All app-wide side effects in one place. */
export function useAppEffects(actions: { open(): void; save(): void }) {
  usePersist()
  useShortcuts(actions)
  useToastTimer()
  useGamepadPoll()
  useKeyboardLive()
  useBaseline()
  useShareLinkLoader()
}
