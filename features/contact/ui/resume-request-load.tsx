'use client'

import { ArrowRight, RotateCw, X } from 'lucide-react'
import Link from 'next/link'
import { Component, type ReactNode } from 'react'
import { localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const cardClassName =
  'bg-site-background/97 rounded-[1.3rem] border border-white/8 p-5 shadow-[0_18px_52px_rgb(0_0_0/0.32)] backdrop-blur-xl'

type LoadProps = {
  locale: Locale
}

/** Shown in the dialog while the form is being fetched. */
export function ResumeRequestLoading({ locale }: LoadProps) {
  const messages = getUiMessages(locale).resumeRequest

  return (
    <div data-particle-foreground className={cardClassName}>
      <p
        role="status"
        className="font-identity text-site-foreground/60 text-sm leading-relaxed"
      >
        {messages.loading}
      </p>
    </div>
  )
}

type LoadFailedProps = LoadProps & {
  onClose: () => void
}

/**
 * Shown when the form could not be fetched (network cut, page older than the
 * deployed files). A failed import stays failed for the page, so the way out
 * is a reload or the contact page.
 */
export function ResumeRequestLoadFailed({ locale, onClose }: LoadFailedProps) {
  const messages = getUiMessages(locale).resumeRequest

  return (
    <div data-particle-foreground className={cardClassName}>
      <div className="flex items-start justify-between gap-4">
        <p
          role="alert"
          className="text-site-foreground/70 text-sm leading-relaxed"
        >
          {messages.loadFailed}
        </p>
        <button
          type="button"
          aria-label={messages.close}
          onClick={onClose}
          className="text-site-foreground/45 hover:text-site-foreground focus-visible:ring-site-accent/40 -mt-1 -mr-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-white/8 focus-visible:ring-2 focus-visible:outline-none"
        >
          <X aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
        <Link
          href={localizePath('/contact', locale)}
          onClick={onClose}
          className="font-identity text-site-accent/75 hover:text-site-accent focus-visible:ring-site-accent/40 inline-flex shrink-0 items-center gap-1.5 rounded text-sm font-medium whitespace-nowrap transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
        >
          {messages.contactPage}
          <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
        </Link>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="font-identity bg-site-accent text-site-background ml-auto inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-sm font-semibold whitespace-nowrap transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        >
          {messages.reload}
          <RotateCw aria-hidden="true" size={14} strokeWidth={1.9} />
        </button>
      </div>
    </div>
  )
}

type LoadBoundaryProps = {
  fallback: ReactNode
  children: ReactNode
}

/**
 * What the import of the form rejects with, wrapped where it is made: the
 * name and text of a chunk error change with the browser and the bundler.
 */
export class ResumeRequestLoadError extends Error {}

type LoadBoundaryState = { caught: boolean; error?: unknown }

/**
 * Keeps a failed fetch of the form inside the dialog instead of the page.
 * Any other error thrown while the form renders goes on to the page boundary.
 */
export class ResumeRequestLoadBoundary extends Component<
  LoadBoundaryProps,
  LoadBoundaryState
> {
  state: LoadBoundaryState = { caught: false }

  static getDerivedStateFromError(error: unknown): LoadBoundaryState {
    return { caught: true, error }
  }

  render() {
    const { caught, error } = this.state
    if (!caught) return this.props.children
    if (error instanceof ResumeRequestLoadError) return this.props.fallback
    throw error
  }
}
