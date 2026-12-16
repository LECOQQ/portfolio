import type { ReactNode } from 'react'
import { DEFAULT_LOCALE, localeConfig, type Locale } from '@/lib/i18n'

type FallbackContentProps = {
  children: ReactNode
  contentLocale?: Locale
}

export function FallbackContent({
  children,
  contentLocale = DEFAULT_LOCALE,
}: FallbackContentProps) {
  return (
    <div lang={localeConfig[contentLocale].htmlLang} className="contents">
      {children}
    </div>
  )
}
