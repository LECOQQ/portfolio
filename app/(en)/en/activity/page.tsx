import { ActivityIndex } from '@/features/activity/ui/activity-index'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Workshop releases',
  description:
    'Recent public releases from my projects, gathered in a single log.',
  canonical: '/activity/',
  translatedLocales: locales,
  locale: ENGLISH_LOCALE,
})

export default function EnglishActivityRoute() {
  return (
    <FallbackContent contentLocale={ENGLISH_LOCALE}>
      <ActivityIndex locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}
