import { useSyncExternalStore } from 'react'

const query = () => window.matchMedia('(prefers-color-scheme: dark)')

export function useDarkMode() {
  return useSyncExternalStore(
    (cb) => {
      const m = query()
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => query().matches,
    () => false,
  )
}
