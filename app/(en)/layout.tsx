import type { ReactNode } from 'react'
import { ENGLISH_LOCALE } from '@/lib/i18n'
import { createRootMetadata } from '@/lib/site-config'
import { SiteRootLayout } from '@/ui/site-root-layout'
import '../globals.css'

export const metadata = createRootMetadata(ENGLISH_LOCALE)

export default function EnglishRootLayout({
  children,
}: {
  children: ReactNode
}) {
  return <SiteRootLayout locale={ENGLISH_LOCALE}>{children}</SiteRootLayout>
}
