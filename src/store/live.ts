import { create } from 'zustand'

/** Live, high-frequency input state. Kept separate so editor state stays calm. */
interface LiveState {
  padName: string | null
  pad: Set<number>
  keys: Set<number>
  mouse: Set<number>
  setPad(name: string | null, pad: Set<number>): void
  setKeys(keys: Set<number>): void
  setMouse(mouse: Set<number>): void
}

export const useLive = create<LiveState>((set) => ({
  padName: null,
  pad: new Set(),
  keys: new Set(),
  mouse: new Set(),
  setPad: (padName, pad) => set({ padName, pad }),
  setKeys: (keys) => set({ keys }),
  setMouse: (mouse) => set({ mouse }),
}))
