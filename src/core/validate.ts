import { findConflicts } from './analysis'
import { isUnboundCode } from './value'
import type { GameProfile } from './games'
import { DEVICES, type ControlMapDoc, type Device } from './types'

export type IssueCode = 'aliasMissing' | 'aliasContext' | 'duplicateName' | 'unknownCode' | 'conflict' | 'emptyName'
export type Severity = 'error' | 'warning'

export interface Issue {
  code: IssueCode
  severity: Severity
  context: number
  index: number
  device?: Device
  params: Record<string, string | number>
}

const SEVERITY: Record<IssueCode, Severity> = {
  aliasMissing: 'error',
  aliasContext: 'error',
  duplicateName: 'error',
  emptyName: 'error',
  unknownCode: 'warning',
  conflict: 'warning',
}

/** Problems that would make the game ignore or misread an event. */
export function validateDoc(doc: ControlMapDoc, profile: GameProfile): Issue[] {
  const issues: Issue[] = []
  const push = (code: IssueCode, context: number, index: number, params: Issue['params'] = {}, device?: Device) =>
    issues.push({ code, severity: SEVERITY[code], context, index, device, params })

  doc.contexts.forEach((ctx, ci) => {
    const seen = new Map<string, number>()
    ctx.bindings.forEach((b, bi) => {
      if (!b.name.trim()) push('emptyName', ci, bi)
      if (seen.has(b.name)) push('duplicateName', ci, bi, { name: b.name })
      else seen.set(b.name, bi)

      for (const device of DEVICES) {
        for (const combo of b.values[device]) {
          for (const atom of combo) {
            if (atom.kind === 'alias') {
              const target = doc.contexts[atom.context ?? 0]
              if (!target) push('aliasContext', ci, bi, { alias: atom.name, context: atom.context ?? 0 }, device)
              else if (!target.bindings.some((t) => t.name === atom.name)) push('aliasMissing', ci, bi, { alias: atom.name }, device)
            } else if (!profile.codes[device].has(atom.code) && !isUnboundCode(device, atom.code)) {
              push('unknownCode', ci, bi, { code: `0x${atom.code.toString(16)}` }, device)
            }
          }
        }
      }
    })
    for (const device of DEVICES) {
      for (const [bi, others] of findConflicts(doc, ci, device)) push('conflict', ci, bi, { names: others.join(', ') }, device)
    }
  })
  return issues
}

export const hasErrors = (issues: Issue[]) => issues.some((i) => i.severity === 'error')
