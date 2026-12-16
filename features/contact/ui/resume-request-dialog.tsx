'use client'

import { ArrowRight, ChevronDown } from 'lucide-react'
import { lazy, Suspense, useId, useLayoutEffect, useRef, useState } from 'react'
import {
  ResumeRequestLoadBoundary,
  ResumeRequestLoadError,
  ResumeRequestLoadFailed,
  ResumeRequestLoading,
} from '@/features/contact/ui/resume-request-load'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

// The form carries zod and motion: it loads on the first opening, not with
// the page. The trigger and the dialog frame stay light.
const ResumeRequestPanel = lazy(() =>
  import('@/features/contact/ui/resume-request-panel').catch(
    (cause: unknown) => {
      throw new ResumeRequestLoadError('The resume form failed to load', {
        cause,
      })
    },
  ),
)

type ResumeRequestDialogProps = {
  analyticsLocation: 'topbar' | 'about-recent-experiences'
  variant?: 'topbar' | 'inline'
  locale?: Locale
}

export function ResumeRequestDialog({
  analyticsLocation,
  variant = 'inline',
  locale = DEFAULT_LOCALE,
}: ResumeRequestDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const id = useId()
  const dialogId = `resume-request-${id}`
  const messages = getUiMessages(locale).resumeRequest

  // A layout effect, so the dialog is open before the form, once loaded,
  // takes the focus.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (!isOpen) {
      const wasOpen = dialog.open
      if (wasOpen) {
        if (typeof dialog.close === 'function') dialog.close()
        else dialog.removeAttribute('open')
        triggerRef.current?.focus()
      }
      return
    }

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  const close = () => {
    setIsOpen(false)
  }

  const isTopbar = variant === 'topbar'

  return (
    <div>
      <button
        ref={triggerRef}
        type="button"
        aria-label={messages.trigger}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={dialogId}
        onClick={() => setIsOpen(true)}
        data-umami-event="cv-request-open"
        data-umami-event-location={analyticsLocation}
        className={
          isTopbar
            ? 'font-identity text-site-foreground/70 hover:text-site-foreground focus-visible:ring-site-accent/40 bg-site-background/50 flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-medium backdrop-blur-md transition-colors duration-300 hover:bg-white/6 focus-visible:ring-2 focus-visible:outline-none'
            : 'group/cta font-identity text-site-accent/75 hover:text-site-accent focus-visible:ring-site-accent/40 inline-flex w-fit cursor-pointer items-center gap-1.5 text-sm font-medium transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none'
        }
      >
        {isTopbar ? (
          <>
            <span>CV</span>
            <ChevronDown
              aria-hidden="true"
              className={`text-site-accent/65 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
              size={13}
              strokeWidth={1.8}
            />
          </>
        ) : (
          <>
            <span className="relative">
              {messages.trigger}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/cta:w-full motion-reduce:transition-none"
              />
            </span>
            <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
          </>
        )}
      </button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        role="dialog"
        aria-modal="true"
        aria-label={messages.title}
        className="text-site-foreground m-auto max-h-[calc(100vh-2rem)] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-black/65 backdrop:backdrop-blur-[2px]"
        onCancel={(event) => {
          event.preventDefault()
          close()
        }}
        onClose={() => {
          setIsOpen(false)
          triggerRef.current?.focus()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close()
        }}
      >
        {isOpen && (
          <ResumeRequestLoadBoundary
            fallback={
              <ResumeRequestLoadFailed locale={locale} onClose={close} />
            }
          >
            <Suspense fallback={<ResumeRequestLoading locale={locale} />}>
              <ResumeRequestPanel
                analyticsLocation={analyticsLocation}
                locale={locale}
                onClose={close}
              />
            </Suspense>
          </ResumeRequestLoadBoundary>
        )}
      </dialog>
    </div>
  )
}
