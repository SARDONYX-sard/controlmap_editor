import { create } from 'zustand'
import type { PadStyle } from '../core/padStyles'

export type KbLayout = 'us' | 'jis'

interface SettingsState {
  padStyle: PadStyle
  kbLayout: KbLayout
  set(patch: Partial<Pick<SettingsState, 'padStyle' | 'kbLayout'>>): void
}

const KEY = 'controlmap-editor:settings'

function read(): Partial<SettingsState> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

const defaults = (): Pick<SettingsState, 'padStyle' | 'kbLayout'> => {
  const s = read()
  const ja = typeof navigator !== 'undefined' && navigator.language.startsWith('ja')
  return { padStyle: s.padStyle ?? 'xbox', kbLayout: s.kbLayout ?? (ja ? 'jis' : 'us') }
}

/** Per-viewer display preferences (persisted). */
export const useSettings = create<SettingsState>((set, get) => ({
  ...defaults(),
  set: (patch) => {
    set(patch)
    try {
      const { padStyle, kbLayout } = get()
      localStorage.setItem(KEY, JSON.stringify({ padStyle, kbLayout }))
    } catch {
      /* ignore */
    }
  },
}))
