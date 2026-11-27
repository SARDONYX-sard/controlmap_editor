import { useCallback, useEffect } from 'react'
import { contextFallbackName, detectGame, GAMES } from '../core/games'
import { parseControlMap } from '../core/parse'
import { printControlMap } from '../core/print'
import type { GameId } from '../core/types'
import { useEditor } from '../store/editor'
import { translate } from '../i18n'
import { applyPatchToEditor, tryParsePatch } from './usePatchIO'

function parseFor(text: string, fileName: string, game: GameId) {
  return parseControlMap(text, fileName, contextFallbackName(GAMES[game]))
}

export function useFileIO() {
  const openText = useCallback((text: string, fileName: string) => {
    const patch = tryParsePatch(text)
    if (patch) return void applyPatchToEditor(patch)
    const { game, load, notify } = useEditor.getState()
    const guess = detectGame(text, fileName) ?? game
    const detected = guess === 'se' && game === 'le' ? 'le' : guess
    const doc = parseFor(text, fileName, detected)
    if (!doc.contexts.length) return notify(translate('toast.noBindings', { file: fileName }), 'error')
    load(doc, detected, text)
    notify(translate('toast.opened', { file: fileName, game: GAMES[detected].short }))
  }, [])

  const openFile = useCallback(
    async (file: File | null | undefined) => {
      if (file) openText(await file.text(), file.name)
    },
    [openText],
  )

  const pickFile = useCallback(() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.txt,.json,text/plain,application/json'
    input.onchange = () => openFile(input.files?.[0])
    input.click()
  }, [openFile])

  const loadDefaults = useCallback(async (game: GameId) => {
    const { load, notify } = useEditor.getState()
    const profile = GAMES[game]
    if (!profile.defaultFile) {
      return notify(translate('toast.noDefaults', { game: profile.short, file: profile.exportName }), 'error')
    }
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}defaults/${profile.defaultFile}`)
      if (!res.ok) throw new Error(`${res.status}`)
      const text = await res.text()
      load(parseFor(text, profile.exportName, game), game, text)
      notify(translate('toast.loadedDefaults', { game: profile.label }))
    } catch (e) {
      notify(translate('toast.loadFailed', { error: String(e) }), 'error')
    }
  }, [])

  const exportFile = useCallback(() => {
    const { doc, game, notify } = useEditor.getState()
    if (!doc) return
    const profile = GAMES[game]
    const blob = new Blob([printControlMap(doc)], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = profile.exportName
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    notify(translate('toast.saved', { file: profile.exportName, path: profile.installPath }))
  }, [])

  // `?load=se` (le / se / ae / fo4) opens bundled defaults directly — handy for sharing links.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const id = params.get('load')
    const view = params.get('view')
    if (view === 'gamepad' || view === 'kbm') useEditor.getState().setView(view)
    if (id && id in GAMES) loadDefaults(id as GameId)
  }, [loadDefaults])

  // Drag & drop anywhere.
  useEffect(() => {
    const over = (e: DragEvent) => e.preventDefault()
    const drop = (e: DragEvent) => {
      e.preventDefault()
      openFile(e.dataTransfer?.files?.[0])
    }
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
    }
  }, [openFile])

  return { pickFile, loadDefaults, exportFile }
}
