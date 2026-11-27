import { describe, expect, it } from 'vitest'
import { LOCALE_IDS, LOCALES, resolveLocale, translate, useLocale } from '.'

const keysOf = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([k, v]) => (typeof v === 'string' ? [prefix + k] : keysOf(v as object, `${prefix}${k}.`)))

const placeholders = (s: string) => [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort()

describe('i18n', () => {
  const base = keysOf(LOCALES['en-US'].dict)

  it.each(LOCALE_IDS)('%s has exactly the en-US keys', (id) => {
    expect(keysOf(LOCALES[id].dict).sort()).toEqual([...base].sort())
  })

  it.each(LOCALE_IDS)('%s keeps every {{placeholder}}', (id) => {
    const get = (dict: object, key: string) => key.split('.').reduce<any>((o, k) => o[k], dict) as string
    for (const key of base) expect([id, key, placeholders(get(LOCALES[id].dict, key))]).toEqual([id, key, placeholders(get(LOCALES['en-US'].dict, key))])
  })

  it('resolves browser tags', () => {
    expect(resolveLocale('ja')).toBe('ja-JP')
    expect(resolveLocale('ja-JP')).toBe('ja-JP')
    expect(resolveLocale('fr-FR')).toBe('en-US')
  })

  it('interpolates parameters', () => {
    useLocale.setState({ locale: 'en-US' })
    expect(translate('toast.opened', { file: 'a.txt', game: 'SE' })).toBe('Opened a.txt as SE')
    useLocale.setState({ locale: 'ja-JP' })
    expect(translate('actions.events', { count: 3 })).toBe('3 イベント')
  })
})
