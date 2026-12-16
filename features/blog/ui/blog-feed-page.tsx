import { getBlogFeedUrl } from '@/features/blog/application/feed'
import { MAIN_CONTENT } from '@/lib/main-content'
import { getBlogPosts } from '@/features/blog/application/posts'
import { BlogTable } from '@/features/blog/ui/blog-table'
import { FeedAddress } from '@/features/blog/ui/feed-address'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type BlogFeedPageProps = {
  locale?: Locale
}

/**
 * The page of the RSS feed: its address to copy, and the writings it carries.
 * The metadata of the page declares the feed for auto-discovery, so that the
 * address of the page itself works in a reader. Lives outside `app/` so the
 * route files keep the exact props contract Next.js validates for a page.
 */
export function BlogFeedPage({ locale = DEFAULT_LOCALE }: BlogFeedPageProps) {
  const messages = getUiMessages(locale).blog

  return (
    <main
      {...MAIN_CONTENT}
      className="flex-1 px-6 pt-24 pb-[clamp(1.5rem,5vw,5rem)] sm:px-10"
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* The title on the left, the address beside it on the bottom line
            of the title; the list opens with its own hairline. */}
        <header
          data-particle-muted
          className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <p className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
              {messages.feedPage.eyebrow}
            </p>
            <h1 className="font-identity mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              {messages.title}
            </h1>
          </div>
          <div className="sm:max-w-sm">
            <FeedAddress address={getBlogFeedUrl(locale)} locale={locale} />
          </div>
        </header>

        <div className="mt-10">
          <BlogTable posts={getBlogPosts(locale)} locale={locale} compact />
        </div>
      </div>
    </main>
  )
}
