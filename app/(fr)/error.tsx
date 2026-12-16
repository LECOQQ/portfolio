'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import {
  primaryActionClassName,
  secondaryActionClassName,
  StatusPage,
} from '@/ui/status-page'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type ErrorPageProps = {
  error: Error & { digest?: string }
  reset: () => void
  locale?: Locale
}

/** The tracking script sets `umami`; `captureException` needs Umami 3.5. */
type TrackedWindow = Window & {
  umami?: { captureException?: (_error: unknown) => void }
}

export default function ErrorPage({
  error,
  reset,
  locale = DEFAULT_LOCALE,
}: ErrorPageProps) {
  const messages = getUiMessages(locale).status

  // Next.js only logs an error caught by this boundary: the tracking script
  // never sees it on its own.
  useEffect(() => {
    ;(window as TrackedWindow).umami?.captureException?.(error)
  }, [error])

  return (
    <StatusPage
      eyebrow={messages.unexpectedEyebrow}
      title={messages.unexpectedTitle}
      description={messages.unexpectedDescription}
      actions={
        <>
          <button
            type="button"
            className={`${primaryActionClassName} cursor-pointer`}
            onClick={reset}
          >
            {messages.retry}
          </button>
          <Link
            href={localizePath('/', locale)}
            className={secondaryActionClassName}
          >
            {messages.backHome}
          </Link>
        </>
      }
    />
  )
}
