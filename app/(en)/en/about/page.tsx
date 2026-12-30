import { AboutPage } from '@/features/resume/ui/about-page'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Background, from embedded to product strategy',
  description:
    "Quentin Lecoq's background, publications, awards and skills: an engineer and maker, from real-time embedded systems to product strategy.",
  canonical: '/about/',
  translatedLocales: locales,
  locale: ENGLISH_LOCALE,
})

export default function EnglishAboutRoute() {
  return (
    <FallbackContent contentLocale={ENGLISH_LOCALE}>
      <AboutPage locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}
