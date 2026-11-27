import { useCallback, useEffect, useRef, useState } from 'react'
import { captureDiff, capturePress, captureRelease, captureTap, emptyCapture, type CaptureState } from '../core/capture'
import { GAMES } from '../core/games'
import type { Device } from '../core/types'
import { codesCombo } from '../core/value'
import { useEditor } from '../store/editor'
import { useLive } from '../store/live'

/**
 * Drives an active record session: listens to keyboard / gamepad (and mouse
 * events forwarded from the record pad), and commits the chord on release.
 */
export function useRecorder() {
  const session = useEditor((s) => s.recording)
  const [capture, setCapture] = useState<CaptureState>(emptyCapture)
  const [device, setDevice] = useState<Device | null>(null)
  const stateRef = useRef({ capture, device })
  stateRef.current = { capture, device }

  const feed = useCallback((d: Device, fn: (s: CaptureState) => CaptureState) => {
    const cur = stateRef.current
    if (cur.device && cur.device !== d) return
    const next = fn(cur.capture)
    if (next === cur.capture) return
    stateRef.current = { capture: next, device: d }
    setDevice(d)
    setCapture(next)
  }, [])

  // Reset when a new session starts.
  useEffect(() => {
    setCapture(emptyCapture())
    setDevice(null)
  }, [session])

  // Commit once the chord is released.
  useEffect(() => {
    if (capture.done && device) useEditor.getState().commitRecord(device, codesCombo(capture.chord))
  }, [capture, device])

  // Keyboard.
  useEffect(() => {
    if (session?.device !== 'keyboard') return
    const profile = GAMES[useEditor.getState().game]
    const handle = (e: KeyboardEvent, press: boolean) => {
      e.preventDefault()
      e.stopPropagation()
      const code = profile.keyFromEvent(e.code)
      if (code === undefined) return
      feed('keyboard', (s) => (press ? capturePress(s, code) : captureRelease(s, code)))
    }
    const down = (e: KeyboardEvent) => handle(e, true)
    const up = (e: KeyboardEvent) => handle(e, false)
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up, true)
    return () => {
      window.removeEventListener('keydown', down, true)
      window.removeEventListener('keyup', up, true)
    }
  }, [session, feed])

  // Gamepad (diffs of the live pad state).
  useEffect(() => {
    if (session?.device !== 'gamepad') return
    let prev = new Set(useLive.getState().pad)
    return useLive.subscribe((s) => {
      if (s.pad === prev) return
      const next = s.pad
      feed('gamepad', (c) => captureDiff(c, prev, next))
      prev = next
    })
  }, [session, feed])

  const profile = GAMES[useEditor((s) => s.game)]
  const mouse = {
    down: (button: number) => {
      const code = profile.mouseFromButton(button)
      if (code !== undefined) feed('mouse', (s) => capturePress(s, code))
    },
    up: (button: number) => {
      const code = profile.mouseFromButton(button)
      if (code !== undefined) feed('mouse', (s) => captureRelease(s, code))
    },
    wheel: (deltaY: number) => feed('mouse', (s) => captureTap(s, profile.wheelCode(deltaY))),
    move: () => feed('mouse', (s) => captureTap(s, profile.codes.mouse.has(0xa) ? 0xa : 0xa00)),
  }

  return { session, capture, device, mouse }
}
