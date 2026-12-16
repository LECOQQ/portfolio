'use client'

import { Check, ChevronDown } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  createLocaleCookie,
  localeConfig,
  locales,
  localizePath,
  readLocaleCookie,
  type Locale,
} from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

// Module scope: writing a browser global from inside the component is a
// mutation the React Compiler refuses, even in an event handler.
function persistLocale(locale: Locale) {
  document.cookie = createLocaleCookie(
    locale,
    window.location.protocol === 'https:',
  )
}

type LocaleSwitcherProps = {
  locale: Locale
  /** False on a page that is not a place of the site (an error page): the
   * visitor's saved choice stays as it is, only an explicit pick changes it. */
  rememberLocale?: boolean
}

export function LocaleSwitcher({
  locale,
  rememberLocale = true,
}: LocaleSwitcherProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const messages = getUiMessages(locale)

  useEffect(() => {
    if (!rememberLocale || readLocaleCookie(document.cookie) === locale) return

    persistLocale(locale)
  }, [locale, rememberLocale])

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const changeLocale = (nextLocale: Locale) => {
    persistLocale(nextLocale)
    setIsOpen(false)

    if (nextLocale !== locale) {
      router.push(localizePath(pathname, nextLocale))
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={messages.localeSwitcher.label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls="locale-options"
        onClick={() => setIsOpen((open) => !open)}
        className="text-site-foreground/70 hover:text-site-foreground focus-visible:ring-site-accent/40 bg-site-background/50 flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-medium backdrop-blur-md transition-colors duration-300 hover:bg-white/6 focus-visible:ring-2 focus-visible:outline-none"
      >
        <span className="font-identity">{localeConfig[locale].shortLabel}</span>
        <ChevronDown
          aria-hidden="true"
          size={13}
          strokeWidth={1.8}
          className={`text-site-accent/65 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen ? (
        <ul
          id="locale-options"
          role="listbox"
          aria-label={messages.localeSwitcher.label}
          className="bg-site-background absolute top-[calc(100%+0.5rem)] right-0 z-30 min-w-32 overflow-hidden rounded-xl border border-white/10 p-1 shadow-[0_18px_45px_rgb(0_0_0/0.45)]"
        >
          {locales.map((optionLocale) => {
            const selected = optionLocale === locale

            return (
              <li key={optionLocale}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  lang={localeConfig[optionLocale].htmlLang}
                  onClick={() => changeLocale(optionLocale)}
                  className={`font-identity flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    selected
                      ? 'bg-site-accent/12 text-site-accent'
                      : 'text-site-foreground/65 hover:text-site-foreground hover:bg-white/7'
                  }`}
                >
                  {localeConfig[optionLocale].label}
                  {selected ? (
                    <Check aria-hidden="true" size={14} strokeWidth={2} />
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
