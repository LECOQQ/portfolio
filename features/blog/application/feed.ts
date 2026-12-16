import { Feed } from 'feed'
import {
  getBlogPostSources,
  getBlogPosts,
} from '@/features/blog/application/posts'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { siteConfig } from '@/lib/site-config'

export const BLOG_RSS_PATH = siteConfig.rssPath
export const BLOG_FEED_PAGE_PATH = '/blog/feed/'

/** What a feed entry is rendered from: one article, in the locale it is written in. */
export type FeedArticle = {
  slug: string
  source: string
  locale: Locale
  /** Absolute address of the article: relative links resolve against it. */
  pageUrl: string
  cover?: { src: string; alt: string } | undefined
}

/** Absolute address of the feed in `locale`. */
export function getBlogFeedUrl(locale: Locale = DEFAULT_LOCALE): string {
  return new URL(localizePath(BLOG_RSS_PATH, locale), siteConfig.url).toString()
}

const FEED_METADATA: Record<Locale, { title: string; language: string }> = {
  'fr-FR': { title: `Écrits de ${siteConfig.name}`, language: 'fr' },
  'en-US': { title: `${siteConfig.name}'s writing`, language: 'en' },
}

/**
 * The feed of `locale`, each entry carrying the full text of its article as
 * `content:encoded`. The HTML comes from `renderContent`: the application
 * layer holds no React, so the caller brings the renderer.
 */
export function createBlogFeed(
  locale: Locale,
  renderContent: (_article: FeedArticle) => string,
): Feed {
  const posts = getBlogPosts(locale)
  // Read once, not once per entry: each read parses the whole collection.
  const sources = getBlogPostSources(locale)
  const { title, language } = FEED_METADATA[locale]
  const { description } = getUiMessages(locale).blog
  const homePath = localizePath('/', locale)
  const homeUrl = new URL(homePath, siteConfig.url).toString()

  const feed = new Feed({
    title,
    description,
    id: homeUrl,
    link: homeUrl,
    language,
    favicon: new URL('/favicon.ico', siteConfig.url).toString(),
    copyright: `© ${new Date().getFullYear()} ${siteConfig.name}`,
    feedLinks: {
      rss: getBlogFeedUrl(locale),
    },
    author: {
      name: siteConfig.name,
      link: homeUrl,
    },
  })

  for (const post of posts) {
    // An item points at the locale it is actually written in: an untranslated
    // post belongs on its French route, which is also its canonical one.
    const link = new URL(
      localizePath(`/blog/${post.slug}/`, post.contentLocale),
      siteConfig.url,
    ).toString()

    const source = sources.get(post.slug)
    if (source === undefined) {
      throw new Error(`No MDX source found for post ${post.slug}.`)
    }

    feed.addItem({
      title: post.title,
      id: link,
      link,
      description: post.description,
      content: renderContent({
        slug: post.slug,
        source,
        locale: post.contentLocale,
        pageUrl: link,
        cover: post.cover
          ? { src: post.cover, alt: post.coverAlt ?? '' }
          : undefined,
      }),
      date: new Date(post.publishedAt),
      ...(post.cover
        ? { image: new URL(post.cover, siteConfig.url).toString() }
        : {}),
    })
  }

  return feed
}
