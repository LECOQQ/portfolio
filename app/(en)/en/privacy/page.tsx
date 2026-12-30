import { getLegalDocument } from '@/features/legal/application/legal'
import { LegalPage } from '@/features/legal/ui/legal-page'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

const document = getLegalDocument('privacy', ENGLISH_LOCALE)

export const metadata = createPageMetadata({
  title: document?.title ?? '',
  description: document?.metaDescription ?? document?.description ?? '',
  canonical: '/privacy/',
  locale: ENGLISH_LOCALE,
  ...(document ? { translatedLocales: document.translatedLocales } : {}),
})

export default async function EnglishPrivacyPage() {
  return (
    <FallbackContent contentLocale={document?.contentLocale ?? DEFAULT_LOCALE}>
      {await LegalPage({ slug: 'privacy', locale: ENGLISH_LOCALE })}
    </FallbackContent>
  )
}
