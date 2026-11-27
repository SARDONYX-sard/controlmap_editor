/**
 * Pure chord capture state machine used by Record mode.
 * Inputs pressed together form one chord; the chord is committed once every
 * input has been released.
 */
export interface CaptureState {
  held: number[]
  chord: number[]
  done: boolean
}

export const emptyCapture = (): CaptureState => ({ held: [], chord: [], done: false })

export function capturePress(s: CaptureState, code: number): CaptureState {
  if (s.done || s.held.includes(code)) return s
  return {
    held: [...s.held, code],
    chord: s.chord.includes(code) ? s.chord : [...s.chord, code],
    done: false,
  }
}

export function captureRelease(s: CaptureState, code: number): CaptureState {
  if (s.done || !s.held.includes(code)) return s
  const held = s.held.filter((c) => c !== code)
  return { held, chord: s.chord, done: held.length === 0 && s.chord.length > 0 }
}

/** Momentary inputs (mouse wheel) press and release at once. */
export const captureTap = (s: CaptureState, code: number) => captureRelease(capturePress(s, code), code)

/** Diff two sets of held codes into press/release transitions. */
export function captureDiff(s: CaptureState, prev: Set<number>, next: Set<number>): CaptureState {
  let out = s
  for (const c of next) if (!prev.has(c)) out = capturePress(out, c)
  for (const c of prev) if (!next.has(c)) out = captureRelease(out, c)
  return out
}
