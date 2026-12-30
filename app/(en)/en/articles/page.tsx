import { ArticlesPage } from '@/features/resume/ui/articles-page'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'Research papers on test instrumentation',
  description:
    'Research papers on test instrumentation, embedded processing and data acquisition systems, with a link to the official source of each one.',
  canonical: '/articles/',
  translatedLocales: locales,
  locale: ENGLISH_LOCALE,
})

export default function EnglishArticlesRoute() {
  return (
    <FallbackContent contentLocale={ENGLISH_LOCALE}>
      <ArticlesPage locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}
