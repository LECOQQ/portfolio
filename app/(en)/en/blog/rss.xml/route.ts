import { getBlogFeed } from '@/features/blog/ui/blog-feed'
import { ENGLISH_LOCALE } from '@/lib/i18n'

export const dynamic = 'force-static'

export function GET() {
  const feed = getBlogFeed(ENGLISH_LOCALE)

  return new Response(feed.rss2(), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  })
}
