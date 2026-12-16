import { ArrowRight, Rss } from 'lucide-react'
import { MAIN_CONTENT } from '@/lib/main-content'
import Image from 'next/image'
import Link from 'next/link'
import { EndCta } from '@/components/end-cta'
import { getBlogPosts } from '@/features/blog/application/posts'
import { getCoverObjectPosition } from '@/features/blog/application/cover'
import { BLOG_FEED_PAGE_PATH } from '@/features/blog/application/feed'
import { BlogIndex } from '@/features/blog/ui/blog-index'
import { ReaderCount } from '@/features/blog/ui/reader-count'
import { DEFAULT_LOCALE, labelled, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type BlogPageProps = {
  locale?: Locale
}

/**
 * Writing index. Lives outside `app/` so the route files keep the exact
 * props contract Next.js validates for a page.
 */
export function BlogPage({ locale = DEFAULT_LOCALE }: BlogPageProps) {
  const posts = getBlogPosts(locale)
  const featuredPost = posts[0]
  const messages = getUiMessages(locale).blog

  return (
    <main
      {...MAIN_CONTENT}
      className="flex-1 px-6 pt-24 pb-[clamp(1.5rem,5vw,5rem)] sm:px-10"
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* The page header on top, then the featured article on the same
            three-column grid as the cards below it, its image as tall as its
            text (Apple HIG, Layout). */}
        <section
          data-particle-muted
          className="mb-8 border-b border-white/10 pb-8"
        >
          <header className="border-b border-white/10 pb-8">
            <div className="flex items-center justify-between gap-3">
              <p className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
                {messages.eyebrow}
              </p>
              <div className="group relative shrink-0">
                <Link
                  href={localizePath(BLOG_FEED_PAGE_PATH, locale)}
                  aria-label={messages.rssLabel}
                  aria-describedby="blog-rss-tooltip"
                  className="text-site-foreground/75 hover:text-site-accent flex size-9 items-center justify-center rounded-xl transition-colors duration-300 hover:bg-white/9 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
                  data-umami-event="social-link-click"
                  data-umami-event-channel="rss"
                  data-umami-event-location="blog-header"
                >
                  <Rss aria-hidden="true" size={18} strokeWidth={1.7} />
                </Link>
                <div
                  id="blog-rss-tooltip"
                  role="tooltip"
                  className="bg-site-background/80 pointer-events-none absolute top-[calc(100%+0.6rem)] right-0 hidden w-max max-w-[calc(100vw-2rem)] rounded-xl border border-white/7 px-3 py-2 text-right shadow-[0_12px_36px_rgb(0_0_0/0.18)] backdrop-blur-xl group-focus-within:block group-hover:block"
                >
                  <p className="font-identity text-site-foreground/50 text-xs tracking-[0.08em] whitespace-nowrap [font-variant-caps:small-caps]">
                    {getUiMessages(locale).footer.rssTooltip}
                  </p>
                </div>
              </div>
            </div>
            <h1 className="font-identity mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              {messages.title}
            </h1>
            <p className="text-site-foreground/65 mt-4 leading-relaxed">
              {messages.intro}
            </p>
          </header>

          {featuredPost ? (
            <Link
              href={localizePath(`/blog/${featuredPost.slug}`, locale)}
              aria-label={labelled(
                messages.readFeatured,
                featuredPost.title,
                locale,
              )}
              className="group/featured mt-8 block rounded-xl focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-8 focus-visible:ring-offset-transparent focus-visible:outline-none"
            >
              <article className="grid gap-x-8 gap-y-5 lg:grid-cols-3">
                <div className="relative aspect-video min-w-0 overflow-hidden rounded-xl border border-white/8 bg-white/4 transition-colors duration-300 group-hover/featured:border-white/20 lg:aspect-auto lg:min-h-56">
                  {featuredPost.cover ? (
                    <Image
                      src={featuredPost.cover}
                      alt={featuredPost.coverAlt ?? ''}
                      fill
                      priority
                      className="object-cover"
                      style={{
                        objectPosition: getCoverObjectPosition(
                          featuredPost.coverFocus,
                        ),
                      }}
                      sizes="(min-width: 1024px) 360px, calc(100vw - 3rem)"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="text-site-foreground/15 font-identity absolute inset-0 flex items-center justify-center text-5xl font-semibold"
                    >
                      {featuredPost.title[0]}
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-col lg:col-span-2">
                  <p className="font-identity text-site-label text-xs font-semibold tracking-[0.14em] uppercase">
                    {`${messages.featured} · ${featuredPost.typeLabel}`}
                  </p>
                  <h2 className="font-identity group-hover/featured:text-site-accent mt-3 text-2xl leading-tight font-semibold whitespace-pre-line transition-colors duration-300 sm:text-3xl lg:text-4xl">
                    {featuredPost.displayTitle}
                  </h2>
                  <p className="text-site-foreground/60 mt-4 line-clamp-4 max-w-2xl text-sm leading-relaxed sm:text-base">
                    {featuredPost.description}
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-4">
                    <p className="font-identity text-site-foreground/45 text-sm [font-variant-caps:small-caps]">
                      {featuredPost.meta}
                      <ReaderCount slug={featuredPost.slug} locale={locale} />
                    </p>
                    <span className="text-site-foreground/60 group-hover/featured:text-site-accent font-identity flex items-center gap-2 text-sm font-medium transition-colors">
                      {messages.readArticle}
                      <ArrowRight
                        aria-hidden="true"
                        size={18}
                        className="transition-transform duration-300 group-hover/featured:translate-x-1"
                      />
                    </span>
                  </div>
                </div>
              </article>
            </Link>
          ) : null}
        </section>

        <BlogIndex
          posts={posts}
          featuredSlug={featuredPost?.slug}
          locale={locale}
        />

        <EndCta
          eyebrow={messages.endCtaEyebrow}
          body={messages.endCtaBody}
          locale={locale}
        />
      </div>
    </main>
  )
}
