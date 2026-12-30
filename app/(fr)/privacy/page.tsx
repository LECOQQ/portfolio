import { getLegalDocument } from '@/features/legal/application/legal'
import { LegalPage } from '@/features/legal/ui/legal-page'
import { DEFAULT_LOCALE } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'

const document = getLegalDocument('privacy')

export const metadata = createPageMetadata({
  title: document?.title ?? '',
  description: document?.metaDescription ?? document?.description ?? '',
  canonical: '/privacy/',
  ...(document ? { translatedLocales: document.translatedLocales } : {}),
})

export default async function PrivacyPage() {
  return await LegalPage({ slug: 'privacy', locale: DEFAULT_LOCALE })
}
