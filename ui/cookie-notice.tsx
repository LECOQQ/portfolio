'use client'

import { X } from 'lucide-react'
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from 'motion/react'
import {
  type FocusEvent,
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  createCookieNoticeCookie,
  isCookieNoticeDismissed,
} from '@/lib/cookie-notice'
import type { Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

/** How long the notice stays when nobody is on it. */
export const COOKIE_NOTICE_AUTO_DISMISS_MS = 8000

// The dismissal lives in document.cookie. A small external store lets React
// read it in the browser, while the static export renders no notice at all:
// a returning visitor never sees it flash.
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// The dev palette shows the notice again on this page only: the cookie that
// other tabs, frames and the next visit read stays as it is.
let shownForReview = false

function readDismissed() {
  return !shownForReview && isCookieNoticeDismissed(document.cookie)
}

function readDismissedOnServer() {
  return true
}

function dismiss() {
  shownForReview = false
  document.cookie = createCookieNoticeCookie(
    window.location.protocol === 'https:',
  )
  for (const listener of listeners) listener()
}

/** Brings the notice back on the current page, for the dev palette. */
export function showCookieNoticeAgain() {
  shownForReview = true
  for (const listener of listeners) listener()
}

type CookieNoticeProps = {
  locale: Locale
}

type CookieNoticeCardProps = {
  locale: Locale
  titleId: string
  onClose: () => void
  /** h3 where the card sits under a section of its own (the dev catalogue). */
  headingLevel?: 2 | 3
}

/** The card itself, without its placement, its timer or its cookie: the dev
 * catalogue shows it in place. */
export function CookieNoticeCard({
  locale,
  titleId,
  onClose,
  headingLevel = 2,
}: CookieNoticeCardProps) {
  const messages = getUiMessages(locale).cookieNotice
  const Heading = headingLevel === 3 ? 'h3' : 'h2'

  return (
    <div className="bg-site-background/97 relative rounded-[1.3rem] border border-white/8 p-5 shadow-[0_18px_52px_rgb(0_0_0/0.32)] backdrop-blur-xl">
      <Heading
        id={titleId}
        className="font-identity text-site-label pr-10 text-xs font-semibold tracking-widest uppercase"
      >
        {messages.title}
      </Heading>
      <p className="text-site-foreground/70 mt-3 text-sm leading-relaxed text-balance">
        {messages.text}
      </p>
      <button
        type="button"
        onClick={onClose}
        aria-label={messages.close}
        className="text-site-foreground/45 hover:text-site-foreground focus-visible:ring-site-accent/40 absolute top-3 right-3 grid size-8 cursor-pointer place-items-center rounded-full transition-colors duration-300 hover:bg-white/6 focus-visible:ring-2 focus-visible:outline-none"
      >
        <X aria-hidden="true" size={16} strokeWidth={2} />
      </button>
    </div>
  )
}

function usePageVisible() {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === 'visible')
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  return visible
}

// Its own component, so that the hover and focus it tracks start afresh each
// time the notice comes back.
function CookieNoticePanel({ locale }: CookieNoticeProps) {
  const reduceMotion = useReducedMotion()
  const isPresent = useIsPresent()
  const pageVisible = usePageVisible()
  const titleId = useId()
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const waiting = hovered || focused || !pageVisible

  // Left alone, the notice leaves by itself and counts as seen: the privacy
  // page keeps what it says. It waits while the mouse or the focus is on it,
  // and while the tab is hidden, so it never goes unseen.
  useEffect(() => {
    if (!isPresent || waiting) return
    const timer = window.setTimeout(dismiss, COOKIE_NOTICE_AUTO_DISMISS_MS)
    return () => window.clearTimeout(timer)
  }, [isPresent, waiting])

  function handleBlur(event: FocusEvent<HTMLElement>) {
    const next = event.relatedTarget
    if (!(next instanceof Node && event.currentTarget.contains(next))) {
      setFocused(false)
    }
  }

  return (
    <motion.section
      aria-labelledby={titleId}
      data-particle-foreground
      inert={!isPresent}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      transition={{ duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40 sm:left-auto sm:w-[min(19rem,calc(100vw-2rem))]"
    >
      <CookieNoticeCard locale={locale} titleId={titleId} onClose={dismiss} />
    </motion.section>
  )
}

export function CookieNotice({ locale }: CookieNoticeProps) {
  const dismissed = useSyncExternalStore(
    subscribe,
    readDismissed,
    readDismissedOnServer,
  )

  return (
    <AnimatePresence>
      {dismissed ? null : <CookieNoticePanel key="notice" locale={locale} />}
    </AnimatePresence>
  )
}
