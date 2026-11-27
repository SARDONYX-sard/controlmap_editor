import { useCallback, useEffect } from 'react'
import { GAME_IDS, GAMES } from '../core/games'
import type { GameId } from '../core/types'
import { applyPatch, createPatch, isPatch, type Patch } from '../core/patch'
import { decodeShare, encodeShare, SHARE_PREFIX } from '../core/share'
import { translate } from '../i18n'
import { useEditor } from '../store/editor'
import { fetchBaseline } from './useBaseline'

/**
 * Applies a patch to the open document, or to the vanilla file of the patch's game
 * (always vanilla when `fresh`, e.g. for share links).
 */
export async function applyPatchToEditor(patch: Patch, fresh = false) {
  const s = useEditor.getState()
  if (!fresh && s.doc && GAMES[s.game].family === GAMES[patch.game].family) {
    const r = applyPatch(s.doc, patch)
    s.apply(() => r.doc)
    report(r.applied, r.missing)
    return
  }
  const base = await fetchBaseline(patch.game)
  if (!base) return s.notify(translate('share.noBase', { game: GAMES[patch.game].short }), 'error')
  const r = applyPatch(base, patch)
  s.load(r.doc, patch.game)
  report(r.applied, r.missing)
}

function report(applied: number, missing: string[]) {
  const { notify } = useEditor.getState()
  notify(
    missing.length
      ? translate('share.appliedMissing', { applied, missing: missing.length, names: missing.slice(0, 3).join(', ') })
      : translate('share.applied', { applied }),
    missing.length ? 'error' : 'info',
  )
}

export function currentPatch(name?: string): Patch | null {
  const { doc, base, game } = useEditor.getState()
  return doc && base ? createPatch(doc, base, game, name) : null
}

/** Opens `#p=...` share links once on startup. */
export function useShareLinkLoader() {
  useEffect(() => {
    if (!window.location.hash.startsWith(SHARE_PREFIX)) return
    decodeShare(window.location.hash).then((patch) => {
      if (patch) applyPatchToEditor(patch, true)
      else useEditor.getState().notify(translate('share.badLink'), 'error')
      history.replaceState(null, '', window.location.pathname + window.location.search)
    })
  }, [])
}

export function usePatchIO() {
  const copyLink = useCallback(async () => {
    const patch = currentPatch()
    if (!patch) return
    const url = `${window.location.origin}${window.location.pathname}${await encodeShare(patch)}`
    await navigator.clipboard.writeText(url)
    useEditor.getState().notify(translate('share.copied', { count: patch.entries.length }))
  }, [])

  const downloadPatch = useCallback((patch: Patch | null = currentPatch()) => {
    if (!patch) return
    const blob = new Blob([JSON.stringify(patch, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${patch.name ?? `controlmap-${patch.game}`}.patch.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }, [])

  return { copyLink, downloadPatch }
}

/** Parses a dropped / opened JSON file as a patch, if it is one. */
export function tryParsePatch(text: string): Patch | null {
  try {
    const data: unknown = JSON.parse(text)
    return isPatch(data) ? data : null
  } catch {
    return null
  }
}

/** Same-family games a document can be migrated to (e.g. SE -> AE, FO4 -> FO4 NG). */
export const migrationTargets = (game: GameId): GameId[] =>
  GAME_IDS.filter((g) => g !== game && GAMES[g].family === GAMES[game].family && !!GAMES[g].defaultFile)

/**
 * Carries the current changes (diff from vanilla) over to another version's vanilla file.
 * Cross-family migration is not offered: event names and key codes differ.
 */
export async function migrateTo(target: GameId) {
  const s = useEditor.getState()
  if (!s.doc || !s.base) return
  if (s.workspaces[target] && !window.confirm(translate('share.migrateOverwrite', { game: GAMES[target].short }))) return
  const patch = createPatch(s.doc, s.base, s.game)
  const targetBase = await fetchBaseline(target)
  if (!targetBase) return s.notify(translate('share.noBase', { game: GAMES[target].short }), 'error')
  const r = applyPatch(targetBase, patch)
  s.load({ ...r.doc, fileName: GAMES[target].exportName }, target)
  report(r.applied, r.missing)
}
