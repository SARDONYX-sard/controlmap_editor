import { useEffect, useRef, useState } from 'react'
import { PAD_STYLES, type PadStyle } from '../../core/padStyles'
import { LOCALE_IDS, LOCALES, useLocale, useT, type LocalePref } from '../../i18n'
import { useSettings, type KbLayout } from '../../store/settings'
import { Segmented } from '../ui/controls'
import './SettingsMenu.css'

/** Gear popover: language, controller button style, keyboard layout. */
export function SettingsMenu() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const pref = useLocale((s) => s.pref)
  const setPref = useLocale((s) => s.setPref)
  const padStyle = useSettings((s) => s.padStyle)
  const kbLayout = useSettings((s) => s.kbLayout)
  const setSettings = useSettings((s) => s.set)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className="settings" ref={root}>
      <button className="settings-btn" title={t('settings.title')} onClick={() => setOpen(!open)} aria-expanded={open}>
        ⚙
      </button>
      {open && (
        <div className="settings-pop glass">
          <label className="settings-row">
            <span>{t('titlebar.language')}</span>
            <select value={pref} onChange={(e) => setPref(e.target.value as LocalePref)}>
              <option value="auto">{t('titlebar.languageAuto')}</option>
              {LOCALE_IDS.map((id) => (
                <option key={id} value={id}>
                  {LOCALES[id].label}
                </option>
              ))}
            </select>
          </label>
          <div className="settings-row">
            <span>{t('settings.padStyle')}</span>
            <Segmented<PadStyle>
              size="sm"
              value={padStyle}
              onChange={(padStyle) => setSettings({ padStyle })}
              options={PAD_STYLES.map((s) => ({ value: s, label: t(`settings.pad_${s}`) }))}
            />
          </div>
          <div className="settings-row">
            <span>{t('settings.kbLayout')}</span>
            <Segmented<KbLayout>
              size="sm"
              value={kbLayout}
              onChange={(kbLayout) => setSettings({ kbLayout })}
              options={[
                { value: 'us', label: t('settings.kb_us') },
                { value: 'jis', label: t('settings.kb_jis') },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  )
}
