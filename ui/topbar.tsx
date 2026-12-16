'use client'

import { ChevronRight, Menu, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type FocusEvent } from 'react'
import { ResumeRequestDialog } from '@/features/contact/ui/resume-request-dialog'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { LocaleSwitcher } from '@/ui/locale-switcher'

const linkClassName =
  'relative isolate flex items-center justify-center gap-0.5 rounded-xl py-1.5 font-identity text-xs font-medium transition-colors duration-300 hover:text-site-foreground focus-visible:text-site-foreground focus-visible:ring-2 focus-visible:ring-site-accent/60 focus-visible:outline-none sm:text-sm'

function Highlight() {
  const reduceMotion = useReducedMotion()

  return (
    <motion.span
      layoutId="topbar-highlight"
      data-testid="topbar-highlight"
      className="bg-site-accent/10 absolute inset-x-0.5 inset-y-0.5 z-0 rounded-xl"
      transition={
        reduceMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 280, damping: 30, mass: 0.8 }
      }
    />
  )
}

type TopbarProps = {
  locale?: Locale
  rememberLocale?: boolean
}

export function Topbar({
  locale = DEFAULT_LOCALE,
  rememberLocale = true,
}: TopbarProps) {
  const pathname = usePathname()
  const normalizePath = (path: string) =>
    path === '/' ? path : path.replace(/\/$/, '')
  const currentPath = normalizePath(pathname)
  const [hoveredPath, setHoveredPath] = useState<string | null>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const highlightedPath = hoveredPath ?? currentPath
  const messages = getUiMessages(locale)
  const homeHref = localizePath('/', locale)
  const homePath = normalizePath(homeHref)
  const navigationItems = [
    {
      label: messages.navigation.projects,
      href: localizePath('/projects', locale),
    },
    {
      label: messages.navigation.blog,
      href: localizePath('/blog', locale),
    },
    {
      label: messages.navigation.about,
      href: localizePath('/about', locale),
    },
    {
      label: messages.navigation.contact,
      href: localizePath('/contact', locale),
    },
  ]

  useEffect(() => {
    if (!isMenuOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !navRef.current?.contains(event.target)
      )
        setIsMenuOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMenuOpen])

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHoveredPath(null)
  }

  return (
    <header className="fixed top-[max(1rem,env(safe-area-inset-top))] right-0 left-0 z-50 flex justify-center px-4">
      <nav
        ref={navRef}
        data-particle-foreground
        aria-label={messages.navigation.label}
        className="relative rounded-[1.1rem] border border-white/7 bg-white/4.5 p-0.5 shadow-[0_12px_36px_rgb(0_0_0/0.16)] backdrop-blur-lg"
        onPointerLeave={() => setHoveredPath(null)}
        onBlur={handleBlur}
      >
        <ul className="flex items-center">
          <li>
            <Link
              href={homeHref}
              aria-label={messages.navigation.home}
              aria-current={currentPath === homePath ? 'page' : undefined}
              onPointerEnter={() => setHoveredPath(homePath)}
              onFocus={() => setHoveredPath(homePath)}
              className={`${linkClassName} flex w-8 justify-center px-0 ${
                currentPath === homePath
                  ? 'text-site-accent font-semibold'
                  : 'text-site-foreground/45'
              }`}
            >
              {highlightedPath === homePath && <Highlight />}
              <span
                aria-hidden="true"
                className="font-identity relative z-10 flex items-baseline gap-px"
              >
                <span className="text-sm sm:text-base">Q</span>
                <span>L</span>
              </span>
            </Link>
          </li>

          <li
            aria-hidden="true"
            className="text-site-foreground/20 select-none"
          >
            |
          </li>

          {navigationItems.map((item) => (
            <li key={item.href} className="hidden sm:block">
              <Link
                href={item.href}
                aria-current={currentPath === item.href ? 'page' : undefined}
                onPointerEnter={() => setHoveredPath(item.href)}
                onFocus={() => setHoveredPath(item.href)}
                className={`${linkClassName} w-[clamp(3.5rem,15vw,5.25rem)] px-1.5 text-center whitespace-nowrap sm:px-2 ${
                  currentPath === item.href
                    ? 'text-site-accent font-semibold'
                    : 'text-site-foreground/45'
                }`}
              >
                {highlightedPath === item.href && <Highlight />}
                <span className="relative z-10">{item.label}</span>
              </Link>
            </li>
          ))}

          <li className="sm:hidden">
            <button
              type="button"
              aria-label={
                isMenuOpen
                  ? messages.navigation.closeMenu
                  : messages.navigation.openMenu
              }
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
              className="text-site-foreground/60 hover:text-site-foreground focus-visible:text-site-accent focus-visible:ring-site-accent/60 flex size-8 items-center justify-center rounded-xl transition-colors duration-300 hover:bg-white/9 focus-visible:ring-2 focus-visible:outline-none"
              onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
            >
              {isMenuOpen ? (
                <X aria-hidden="true" size={16} strokeWidth={1.8} />
              ) : (
                <Menu aria-hidden="true" size={16} strokeWidth={1.8} />
              )}
            </button>
          </li>
        </ul>

        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              id="mobile-navigation"
              data-testid="mobile-navigation"
              className="bg-site-background/95 absolute top-[calc(100%+0.5rem)] left-1/2 w-44 -translate-x-1/2 rounded-[1.1rem] border border-white/[0.07] p-1.5 shadow-[0_16px_40px_rgb(0_0_0/0.22)] backdrop-blur-xl sm:hidden"
              initial={
                reduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -4, scale: 0.98 }
              }
              transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            >
              <ul className="grid gap-0.5">
                {navigationItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={
                        currentPath === item.href ? 'page' : undefined
                      }
                      className={`hover:text-site-foreground font-identity focus-visible:ring-site-accent/60 flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-200 hover:bg-white/9 focus-visible:ring-2 focus-visible:outline-none ${
                        currentPath === item.href
                          ? 'text-site-accent bg-site-accent/10 font-semibold'
                          : 'text-site-foreground/48'
                      }`}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {item.label}
                      <ChevronRight
                        aria-hidden="true"
                        className={
                          currentPath === item.href
                            ? 'text-site-accent/65'
                            : 'text-site-foreground/35'
                        }
                        size={14}
                        strokeWidth={1.8}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <div
        data-particle-foreground
        className="absolute right-[max(1rem,env(safe-area-inset-right))] flex items-center gap-2"
      >
        <LocaleSwitcher locale={locale} rememberLocale={rememberLocale} />
        <ResumeRequestDialog
          analyticsLocation="topbar"
          variant="topbar"
          locale={locale}
        />
      </div>
    </header>
  )
}
