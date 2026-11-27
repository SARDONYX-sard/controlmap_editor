import { LOCALE_IDS, LOCALES, useLocale, useT, type LocalePref } from '../../i18n'
import './LanguageSelect.css'

/** Compact language picker; language names are shown in their own language. */
export function LanguageSelect() {
  const t = useT()
  const pref = useLocale((s) => s.pref)
  const setPref = useLocale((s) => s.setPref)
  return (
    <label className="lang-select" title={t('titlebar.language')}>
      <span aria-hidden>🌐</span>
      <select value={pref} onChange={(e) => setPref(e.target.value as LocalePref)} aria-label={t('titlebar.language')}>
        <option value="auto">{t('titlebar.languageAuto')}</option>
        {LOCALE_IDS.map((id) => (
          <option key={id} value={id}>
            {LOCALES[id].label}
          </option>
        ))}
      </select>
    </label>
  )
}
