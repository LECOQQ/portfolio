import type { ReactNode } from 'react'
import { ENGLISH_LOCALE } from '@/lib/i18n'
import { SiteRootLayout } from '@/ui/site-root-layout'
import '../globals.css'

// A root layout of its own: the English 404 is the one English page that is
// not a place of the site, so it neither declares the canonical and language
// alternates of `(en)` nor rewrites the saved language.
export default function EnglishNotFoundRootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <SiteRootLayout locale={ENGLISH_LOCALE} rememberLocale={false}>
      {children}
    </SiteRootLayout>
  )
}
