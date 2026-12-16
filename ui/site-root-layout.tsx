import localFont from 'next/font/local'
import type { ReactNode } from 'react'
import { Analytics } from '@/ui/analytics'
import { CookieNotice } from '@/ui/cookie-notice'
import { DevTools } from '@/ui/dev-tools'
import { Footer } from '@/ui/footer'
import { ParticleField } from '@/ui/particle-field'
import { SkipLink } from '@/ui/skip-link'
import { StructuredData } from '@/ui/structured-data'
import { Topbar } from '@/ui/topbar'
import { UrlSearchSync } from '@/ui/url-search-sync'
import { localeConfig, type Locale } from '@/lib/i18n'

// Two files, one family (named after the constant below): the browser fetches
// the latin-ext one only for the characters the latin one lacks (the
// superscript "e" of "XXᵉ siècle"). The latin-ext face comes first, so that
// the latin one wins where both overlap.
const _interLatinExt = localFont({
  src: './fonts/Inter-latin-ext.woff2',
  weight: '100 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'inter' },
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
})

const inter = localFont({
  src: './fonts/Inter-latin.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-inter',
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    },
  ],
})

const montserrat = localFont({
  src: './fonts/Montserrat-latin.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-montserrat',
  adjustFontFallback: false,
  fallback: ['montserratFallback'],
})

const firaCode = localFont({
  src: './fonts/FiraCode-latin.woff2',
  weight: '300 700',
  display: 'swap',
  variable: '--font-fira-code',
})

type SiteRootLayoutProps = {
  children: ReactNode
  locale: Locale
  /** False for an error page: it must not rewrite the saved language. */
  rememberLocale?: boolean
}

export function SiteRootLayout({
  children,
  locale,
  rememberLocale = true,
}: SiteRootLayoutProps) {
  return (
    <html
      lang={localeConfig[locale].htmlLang}
      className={`${inter.variable} ${montserrat.variable} ${firaCode.variable} min-h-full scheme-dark`}
    >
      <body className="bg-site-background text-site-foreground relative isolate flex min-h-svh flex-col font-sans antialiased">
        <SkipLink locale={locale} />
        <StructuredData locale={locale} />
        <Analytics />
        <ParticleField />
        <Topbar locale={locale} rememberLocale={rememberLocale} />
        <UrlSearchSync />
        {children}
        <Footer locale={locale} />
        <CookieNotice locale={locale} />
        <DevTools locale={locale} />
      </body>
    </html>
  )
}
