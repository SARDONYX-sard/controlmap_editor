import { create } from 'zustand'
import type { Patch } from '../core/patch'

export interface Preset {
  id: string
  name: string
  patch: Patch
  savedAt: number
}

interface PresetState {
  presets: Preset[]
  save(name: string, patch: Patch): void
  remove(id: string): void
}

const KEY = 'controlmap-editor:presets'

function read(): Preset[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

function write(presets: Preset[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(presets))
  } catch {
    /* ignore */
  }
}

/** Named change sets kept in this browser; apply them on top of any control map. */
export const usePresets = create<PresetState>((set, get) => ({
  presets: read(),
  save: (name, patch) => {
    const presets = [...get().presets, { id: crypto.randomUUID(), name, patch: { ...patch, name }, savedAt: Date.now() }]
    write(presets)
    set({ presets })
  },
  remove: (id) => {
    const presets = get().presets.filter((p) => p.id !== id)
    write(presets)
    set({ presets })
  },
}))
