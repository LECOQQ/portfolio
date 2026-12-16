import type { Metadata } from 'next'
import FrenchNotFound from '@/app/(fr)/not-found'
import { DEFAULT_LOCALE } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { SiteRootLayout } from '@/ui/site-root-layout'
import './globals.css'

const messages = getUiMessages(DEFAULT_LOCALE).status

export const metadata: Metadata = {
  title: messages.notFoundTitle,
  description: messages.notFoundDescription,
}

export default function GlobalNotFound() {
  return (
    <SiteRootLayout locale={DEFAULT_LOCALE} rememberLocale={false}>
      <FrenchNotFound />
    </SiteRootLayout>
  )
}
