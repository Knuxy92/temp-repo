import { useEffect, useState } from 'react'
import { getTheme, setTheme, THEME_CHANGE_EVENT, type Theme } from '@/lib/theme'

export function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme>(getTheme)

  useEffect(() => {
    function sync(event: Event) {
      setThemeState((event as CustomEvent<Theme>).detail)
    }
    window.addEventListener(THEME_CHANGE_EVENT, sync)
    return () => window.removeEventListener(THEME_CHANGE_EVENT, sync)
  }, [])

  function toggle() {
    setTheme(theme === 'dark' ? 'white' : 'dark')
  }

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={isDark ? 'สลับเป็น Theme White' : 'สลับเป็น Theme Dark'}
      title={isDark ? 'สลับเป็น Theme White' : 'สลับเป็น Theme Dark'}
      className="relative size-[22px] shrink-0 overflow-hidden rounded-full border border-line outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className="absolute inset-0 bg-[linear-gradient(135deg,var(--surface)_0%,var(--surface)_50%,var(--accent)_50%,var(--accent)_100%)]" />
    </button>
  )
}