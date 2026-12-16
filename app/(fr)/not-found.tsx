import type { Metadata } from 'next'
import Link from 'next/link'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { primaryActionClassName, StatusPage } from '@/ui/status-page'

export const metadata: Metadata = {
  title: 'Page introuvable',
  description: 'La page demandée n’existe pas ou n’est plus accessible.',
  // Clear the root directive; Next.js adds the canonical `noindex` tag for
  // not-found pages during prerendering.
  robots: null,
  alternates: {},
  openGraph: null,
  twitter: null,
}

type NotFoundProps = {
  locale?: Locale
}

export default function NotFound({ locale = DEFAULT_LOCALE }: NotFoundProps) {
  const messages = getUiMessages(locale).status

  return (
    <StatusPage
      eyebrow={messages.notFoundEyebrow}
      title={messages.notFoundHeading}
      description={messages.notFoundBody}
      actions={
        <Link
          href={localizePath('/', locale)}
          className={primaryActionClassName}
        >
          {messages.backHome}
        </Link>
      }
    />
  )
}
