import { BlogFeedPage } from '@/features/blog/ui/blog-feed-page'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'RSS feed',
  description:
    'Address of the RSS feed of the writing, full text included, and the list of articles it carries.',
  canonical: '/blog/feed/',
  translatedLocales: locales,
  locale: ENGLISH_LOCALE,
})

export default function EnglishBlogFeedRoute() {
  return (
    <FallbackContent contentLocale={ENGLISH_LOCALE}>
      <BlogFeedPage locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}
