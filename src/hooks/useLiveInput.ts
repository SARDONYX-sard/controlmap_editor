import { useEffect } from 'react'
import { firstConnectedPad, readPad, setsEqual } from '../core/gamepad'
import { GAMES } from '../core/games'
import { useEditor } from '../store/editor'
import { useLive } from '../store/live'

const isEditable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName))

/** Polls the Gamepad API every frame and publishes held XInput codes. */
export function useGamepadPoll() {
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const gp = firstConnectedPad()
      const next = gp ? readPad(gp) : new Set<number>()
      const live = useLive.getState()
      const name = gp?.id ?? null
      if (name !== live.padName || !setsEqual(next, live.pad)) live.setPad(name, next)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
}

/** Tracks held keyboard keys / mouse buttons (in the current game's codes) for live highlight. */
export function useKeyboardLive() {
  useEffect(() => {
    const keys = new Set<number>()
    const profile = () => GAMES[useEditor.getState().game]
    const publish = () => useLive.getState().setKeys(new Set(keys))

    const down = (e: KeyboardEvent) => {
      if (isEditable(e.target) || useEditor.getState().recording) return
      const code = profile().keyFromEvent(e.code)
      if (code === undefined || keys.has(code)) return
      keys.add(code)
      publish()
    }
    const up = (e: KeyboardEvent) => {
      const code = profile().keyFromEvent(e.code)
      if (code !== undefined && keys.delete(code)) publish()
    }
    const blur = () => {
      keys.clear()
      publish()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])
}
