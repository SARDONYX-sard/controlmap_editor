import { create } from 'zustand'
import { applyRecorded, setFlags, setRemap, setValue } from '../core/edit'
import type { BindingRef, BindingValue, Combo, ControlMapDoc, Device, GameId, RecordMode } from '../core/types'

export type ViewMode = 'gamepad' | 'kbm'

/** Modal panels. */
export type Panel = 'issues' | 'export' | 'share' | 'inputlog' | 'sheet' | null

export interface RecordSession {
  ref: BindingRef
  /** `keyboard` sessions also accept mouse input (whichever comes first wins). */
  device: 'keyboard' | 'gamepad'
  mode: RecordMode
}

/** Everything that belongs to one game's open document. */
export interface Workspace {
  doc: ControlMapDoc
  original: string | null
  past: ControlMapDoc[]
  future: ControlMapDoc[]
  context: number
}

interface EditorState {
  game: GameId
  doc: ControlMapDoc | null
  context: number
  selected: BindingRef | null
  /** Highlighted physical input (pad button id or keyboard/mouse code key). */
  focusInput: string | null
  view: ViewMode
  recording: RecordSession | null
  past: ControlMapDoc[]
  future: ControlMapDoc[]
  toast: { text: string; kind: 'info' | 'error' } | null
  /** Vanilla control map of the current game (for diffs / revert), if available. */
  base: ControlMapDoc | null
  /** Text of the file as opened, for the export preview. */
  original: string | null
  panel: Panel
  /** Documents of the games that are not currently shown. */
  workspaces: Partial<Record<GameId, Workspace>>

  /** Switches game; each game keeps its own document (no reinterpretation across games). */
  setGame(game: GameId): void
  load(doc: ControlMapDoc, game?: GameId, original?: string): void
  setBase(base: ControlMapDoc | null): void
  setPanel(panel: Panel): void
  /** Applies an arbitrary document transform as one undoable step. */
  apply(fn: (doc: ControlMapDoc) => ControlMapDoc): void
  close(): void
  setContext(i: number): void
  select(ref: BindingRef | null): void
  setFocusInput(id: string | null): void
  setView(v: ViewMode): void
  editValue(ref: BindingRef, device: Device, value: BindingValue): void
  editRemap(ref: BindingRef, device: Device, on: boolean): void
  editFlags(ref: BindingRef, flags: number | null): void
  startRecord(s: RecordSession): void
  stopRecord(): void
  commitRecord(device: Device, combo: Combo): void
  undo(): void
  redo(): void
  notify(text: string, kind?: 'info' | 'error'): void
}

const HISTORY = 100

export const useEditor = create<EditorState>((set, get) => {
  /** Pushes the current doc to history and replaces it. */
  /** Moves the shown document into `workspaces` and shows `game`'s one (or none). */
  const switchTo = (game: GameId) => {
    const s = get()
    if (game === s.game) return
    const workspaces = { ...s.workspaces }
    if (s.doc) workspaces[s.game] = { doc: s.doc, original: s.original, past: s.past, future: s.future, context: s.context }
    else delete workspaces[s.game]
    const next = workspaces[game]
    delete workspaces[game]
    set({
      game,
      workspaces,
      doc: next?.doc ?? null,
      original: next?.original ?? null,
      past: next?.past ?? [],
      future: next?.future ?? [],
      context: next?.context ?? 0,
      selected: null,
      focusInput: null,
      base: null,
    })
  }

  const commit = (next: ControlMapDoc) => {
    const { doc, past } = get()
    if (!doc || next === doc) return
    set({ doc: next, past: [...past, doc].slice(-HISTORY), future: [] })
  }

  return {
    game: 'se',
    doc: null,
    context: 0,
    selected: null,
    focusInput: null,
    view: 'gamepad',
    recording: null,
    past: [],
    future: [],
    toast: null,
    base: null,
    original: null,
    panel: null,
    workspaces: {},

    setGame: switchTo,
    load: (doc, game, original) => {
      if (game) switchTo(game)
      set({
        doc,
        original: original ?? null,
        context: 0,
        selected: null,
        focusInput: null,
        past: [],
        future: [],
      })
    },
    setBase: (base) => set({ base }),
    setPanel: (panel) => set({ panel }),
    apply: (fn) => {
      const doc = get().doc
      if (doc) commit(fn(doc))
    },
    close: () => set({ doc: null, original: null, selected: null, past: [], future: [] }),
    setContext: (context) => set({ context, selected: null, focusInput: null }),
    select: (selected) => set(selected ? { selected, context: selected.context } : { selected }),
    setFocusInput: (focusInput) => set({ focusInput }),
    setView: (view) => set({ view, focusInput: null }),

    editValue: (ref, device, value) => commit(setValue(get().doc!, ref, device, value)),
    editRemap: (ref, device, on) => commit(setRemap(get().doc!, ref, device, on)),
    editFlags: (ref, flags) => commit(setFlags(get().doc!, ref, flags)),

    startRecord: (recording) => set({ recording, selected: recording.ref }),
    stopRecord: () => set({ recording: null }),
    commitRecord: (device, combo) => {
      const { recording, doc } = get()
      if (!recording || !doc) return
      commit(applyRecorded(doc, recording.ref, device, combo, recording.mode))
      set({ recording: null })
    },

    undo: () => {
      const { past, doc, future } = get()
      if (!past.length || !doc) return
      set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future] })
    },
    redo: () => {
      const { past, doc, future } = get()
      if (!future.length || !doc) return
      set({ doc: future[0], past: [...past, doc], future: future.slice(1) })
    },
    notify: (text, kind = 'info') => set({ toast: { text, kind } }),
  }
})
