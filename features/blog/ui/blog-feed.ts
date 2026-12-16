import { createBlogFeed } from '@/features/blog/application/feed'
import { renderFeedContent } from '@/features/blog/ui/feed-content'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

/** The blog feed of `locale`, with the full text of every article. */
export function getBlogFeed(locale: Locale = DEFAULT_LOCALE) {
  return createBlogFeed(locale, renderFeedContent)
}
