import { useEffect } from 'react'
import { useBaseline } from './useBaseline'
import { usePersist } from './usePersist'
import { useShareLinkLoader } from './usePatchIO'
import { useGamepadPoll, useKeyboardLive } from './useLiveInput'
import { useEditor } from '../store/editor'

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
