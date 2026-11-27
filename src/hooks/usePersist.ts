import { useEffect } from 'react'
import { contextFallbackName, GAMES } from '../core/games'
import { parseControlMap } from '../core/parse'
import { printControlMap } from '../core/print'
import type { ControlMapDoc, GameId } from '../core/types'
import { useEditor, type ViewMode, type Workspace } from '../store/editor'

const STORAGE_KEY = 'controlmap-editor:v2'
const LEGACY_KEY = 'controlmap-editor:v1'

interface StoredDoc {
  fileName: string
  text: string
  original?: string
}

interface Stored {
  game: GameId
  view?: ViewMode
  docs: Partial<Record<GameId, StoredDoc>>
}

const toStored = (doc: ControlMapDoc, original: string | null): StoredDoc => ({
  fileName: doc.fileName,
  text: printControlMap(doc),
  original: original ?? undefined,
})

const parse = (game: GameId, d: StoredDoc) => parseControlMap(d.text, d.fileName, contextFallbackName(GAMES[game]))

function read(): Stored | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw) return JSON.parse(raw) as Stored
  // v1 kept a single document for the selected game.
  const v1 = localStorage.getItem(LEGACY_KEY)
  if (!v1) return null
  const s = JSON.parse(v1) as { game: GameId; view?: ViewMode; fileName?: string; text?: string; original?: string }
  const docs = s.text && s.fileName ? { [s.game]: { fileName: s.fileName, text: s.text, original: s.original } } : {}
  return { game: s.game, view: s.view, docs }
}

/** Restores / saves every game's document (as text) in localStorage. */
export function usePersist() {
  useEffect(() => {
    try {
      const s = read()
      if (s && s.game in GAMES) {
        const workspaces: Partial<Record<GameId, Workspace>> = {}
        for (const [g, d] of Object.entries(s.docs) as [GameId, StoredDoc][]) {
          if (g !== s.game && g in GAMES && d) workspaces[g] = { doc: parse(g, d), original: d.original ?? null, past: [], future: [], context: 0 }
        }
        const current = s.docs[s.game]
        useEditor.setState({ game: s.game, workspaces, ...(s.view ? { view: s.view } : {}) })
        if (current) useEditor.getState().load(parse(s.game, current), undefined, current.original)
      }
    } catch {
      /* storage unavailable or corrupt */
    }

    let timer = 0
    return useEditor.subscribe((s, prev) => {
      if (s.doc === prev.doc && s.game === prev.game && s.view === prev.view && s.workspaces === prev.workspaces) return
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        const docs: Stored['docs'] = {}
        for (const [g, w] of Object.entries(s.workspaces) as [GameId, Workspace][]) docs[g] = toStored(w.doc, w.original)
        if (s.doc) docs[s.game] = toStored(s.doc, s.original)
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ game: s.game, view: s.view, docs } satisfies Stored))
        } catch {
          /* quota exceeded / unavailable */
        }
      }, 400)
    })
  }, [])
}
