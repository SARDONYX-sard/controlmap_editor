import type { DragEvent } from 'react'
import { applyRecorded } from '../core/edit'
import { codeLabel, GAMES } from '../core/games'
import type { BindingRef, Device } from '../core/types'
import { codesCombo } from '../core/value'
import { translate } from '../i18n'
import { useEditor } from '../store/editor'

const TYPE = 'application/x-controlmap-event'
const OVER = 'drop-over'

/** Makes an element draggable as an event reference. */
export const dragSource = (ref: BindingRef) => ({
  draggable: true,
  onDragStart: (e: DragEvent) => {
    e.dataTransfer.setData(TYPE, JSON.stringify(ref))
    e.dataTransfer.effectAllowed = 'copy'
  },
})

const accepts = (e: DragEvent) => e.dataTransfer.types.includes(TYPE)

/** Makes an element a drop target that binds the dropped event to `code` (Shift = add alternative). */
export const dropTarget = (device: Device, code: number) => ({
  onDragOver: (e: DragEvent) => {
    if (!accepts(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    ;(e.currentTarget as HTMLElement).classList.add(OVER)
  },
  onDragLeave: (e: DragEvent) => (e.currentTarget as HTMLElement).classList.remove(OVER),
  onDrop: (e: DragEvent) => {
    ;(e.currentTarget as HTMLElement).classList.remove(OVER)
    if (!accepts(e)) return
    e.preventDefault()
    const ref = JSON.parse(e.dataTransfer.getData(TYPE)) as BindingRef
    const s = useEditor.getState()
    if (!s.doc) return
    const name = s.doc.contexts[ref.context]?.bindings[ref.index]?.name ?? ''
    s.apply((d) => applyRecorded(d, ref, device, codesCombo([code]), e.shiftKey ? 'append' : 'replace'))
    s.select(ref)
    s.notify(translate('dnd.assigned', { input: codeLabel(GAMES[s.game], device, code), name }))
  },
})
