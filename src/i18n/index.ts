import { useCallback } from 'react'
import { create } from 'zustand'
import enUS from './locales/en-US.json'
import jaJP from './locales/ja-JP.json'

/** `en-US` is the source of truth for keys. */
type Dict = typeof enUS

/** Same shape as `T`, every leaf a string: other locales must provide every key. */
type DictShape<T> = { [K in keyof T]: T[K] extends string ? string : DictShape<T[K]> }

type FlattenKeys<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : FlattenKeys<T[K], `${P}${K}.`>
}[keyof T & string]

/** Every translation key, e.g. `'titlebar.open'`. */
export type I18nKey = FlattenKeys<Dict>
export type I18nParams = Record<string, string | number>

const ja: DictShape<Dict> = jaJP

/** BCP-47 tags. `label` is the language's own name, shown untranslated. */
export const LOCALES = {
  'en-US': { label: 'English', dict: enUS as DictShape<Dict> },
  'ja-JP': { label: '日本語', dict: ja },
} as const

export type Locale = keyof typeof LOCALES
export type LocalePref = 'auto' | Locale
export const LOCALE_IDS = Object.keys(LOCALES) as Locale[]

const STORAGE_KEY = 'controlmap-editor:locale'
const FALLBACK: Locale = 'en-US'

function flatten(obj: object, prefix = '', out = new Map<string, string>()) {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') out.set(prefix + k, v)
    else flatten(v as object, `${prefix}${k}.`, out)
  }
  return out
}

const TABLES = Object.fromEntries(LOCALE_IDS.map((id) => [id, flatten(LOCALES[id].dict)])) as Record<Locale, Map<string, string>>

/** Resolves `auto` (or an unknown tag) from the browser language. */
export function resolveLocale(pref: string | null | undefined): Locale {
  const tag = !pref || pref === 'auto' ? (typeof navigator === 'undefined' ? FALLBACK : navigator.language) : pref
  if (tag in LOCALES) return tag as Locale
  const lang = tag.split('-')[0]
  return LOCALE_IDS.find((id) => id.startsWith(`${lang}-`)) ?? FALLBACK
}

function readPref(): LocalePref {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v && (v === 'auto' || v in LOCALES) ? (v as LocalePref) : 'auto'
  } catch {
    return 'auto'
  }
}

interface LocaleState {
  pref: LocalePref
  locale: Locale
  setPref(pref: LocalePref): void
}

export const useLocale = create<LocaleState>((set) => {
  const pref = readPref()
  return {
    pref,
    locale: resolveLocale(pref),
    setPref: (next) => {
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        /* storage unavailable */
      }
      set({ pref: next, locale: resolveLocale(next) })
    },
  }
})

const interpolate = (s: string, params?: I18nParams) =>
  params ? s.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k: string) => (k in params ? String(params[k]) : m)) : s

/** Translates with the current locale; usable outside React (toasts, stores). */
export function translate(key: I18nKey, params?: I18nParams): string {
  const locale = useLocale.getState().locale
  return interpolate(TABLES[locale].get(key) ?? TABLES[FALLBACK].get(key) ?? key, params)
}

/** Hook form: re-renders the caller when the locale changes. */
export function useT() {
  const locale = useLocale((s) => s.locale)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback((key: I18nKey, params?: I18nParams) => translate(key, params), [locale])
}

// Keep <html lang> in sync for screen readers / fonts.
if (typeof document !== 'undefined') {
  document.documentElement.lang = useLocale.getState().locale
  useLocale.subscribe((s) => (document.documentElement.lang = s.locale))
}
