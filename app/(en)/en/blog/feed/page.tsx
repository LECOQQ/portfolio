import { BlogFeedPage } from '@/features/blog/ui/blog-feed-page'
import { ENGLISH_LOCALE, locales } from '@/lib/i18n'
import { createPageMetadata } from '@/lib/site-config'
import { FallbackContent } from '@/ui/fallback-content'

export const metadata = createPageMetadata({
  title: 'RSS feed of the writing, in full text',
  description:
    'The address of the RSS feed to paste into your reader, to get every new piece in full text, and the list of the articles it already carries.',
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
