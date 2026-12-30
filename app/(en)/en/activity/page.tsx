import { ActivityIndex } from '@/features/activity/ui/activity-index'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Workshop releases, the versions of my projects',
  description:
    'The latest published versions of my projects, gathered in a single log: the date, what each one brings and the link to its release notes.',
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
