import type { ReactNode } from 'react'
import { DEFAULT_LOCALE } from '@/lib/i18n'
import { createRootMetadata } from '@/lib/site-config'
import { SiteRootLayout } from '@/ui/site-root-layout'
import '../globals.css'

export const metadata = createRootMetadata(DEFAULT_LOCALE)

export default function FrenchRootLayout({
  children,
}: {
  children: ReactNode
}) {
  return <SiteRootLayout locale={DEFAULT_LOCALE}>{children}</SiteRootLayout>
}
