import {
  blogFrontmatterSchema,
  parseFrontmatter,
  type BlogPostType,
  type CoverFocus,
} from '@/lib/content-frontmatter'
import { memoizeContent, readLocalizedContent } from '@/lib/content-collection'
import { formatContentDate } from '@/lib/content-date'
import { estimateReadingTime } from '@/lib/reading-time'
import { getBlogPostTypeLabels } from '@/features/blog/application/post-types'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

const CONTENT_PATH = 'content/blog'

export type BlogPost = {
  slug: string
  type: BlogPostType
  typeLabel: string
  title: string
  displayTitle: string
  description: string
  metaDescription?: string | undefined
  cover?: string | undefined
  coverAlt?: string | undefined
  coverFocus?: CoverFocus | undefined
  publishedAt: string
  publishedAtLabel: string
  readingTimeLabel: string
  tags: string[]
  meta: string
  /** Locales this post is actually written in. Always contains
   * `DEFAULT_LOCALE`: the canonical file is the one that creates the post. */
  translatedLocales: Locale[]
  /** Locale the returned fields are written in - the requested locale when a
   * translation exists, `DEFAULT_LOCALE` otherwise. */
  contentLocale: Locale
  /** Basename (without extension) of the MDX file to render for
   * `contentLocale`, e.g. `my-post` or `my-post.en`. */
  contentBasename: string
}

function loadBlogPosts(locale: Locale = DEFAULT_LOCALE): BlogPost[] {
  return readLocalizedContent(CONTENT_PATH, locale)
    .map((entry) => {
      const frontmatter = parseFrontmatter(
        blogFrontmatterSchema,
        entry.rawFrontmatter,
        entry.sourcePath,
      )
      const readingTime = estimateReadingTime(
        entry.source,
        undefined,
        entry.contentLocale,
      )
      const dateLabel = formatContentDate(
        frontmatter.publishedAt,
        entry.contentLocale,
        { day: 'numeric', month: 'long', year: 'numeric' },
      )
      const displayTitle = frontmatter.title.trim()
      const title = displayTitle.replace(/\s+/g, ' ')

      return {
        slug: entry.slug,
        type: frontmatter.type,
        typeLabel: getBlogPostTypeLabels(entry.contentLocale)[frontmatter.type],
        title,
        displayTitle,
        description: frontmatter.description,
        metaDescription: frontmatter.metaDescription,
        cover: frontmatter.cover,
        coverAlt: frontmatter.coverAlt,
        coverFocus: frontmatter.coverFocus,
        publishedAt: frontmatter.publishedAt,
        publishedAtLabel: dateLabel,
        readingTimeLabel: readingTime.label,
        tags: frontmatter.tags,
        meta: `${dateLabel} · ${readingTime.minutes} min`,
        translatedLocales: entry.translatedLocales,
        contentLocale: entry.contentLocale,
        contentBasename: entry.contentBasename,
      }
    })
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
}

/** Every post of `locale`, newest first. Built once per locale. */
export const getBlogPosts = memoizeContent(
  (locale: Locale = DEFAULT_LOCALE) => locale,
  loadBlogPosts,
)

/** The MDX source of every post by slug, in the locale it is written in. */
export function getBlogPostSources(
  locale: Locale = DEFAULT_LOCALE,
): Map<string, string> {
  return new Map(
    readLocalizedContent(CONTENT_PATH, locale).map(({ slug, source }) => [
      slug,
      source,
    ]),
  )
}

export function getBlogPost(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): BlogPost | undefined {
  return getBlogPosts(locale).find((post) => post.slug === slug)
}

export function getAdjacentBlogPosts(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): {
  previous: BlogPost | undefined
  next: BlogPost | undefined
} {
  const posts = getBlogPosts(locale)
  const currentIndex = posts.findIndex((post) => post.slug === slug)

  if (currentIndex === -1) {
    return { previous: undefined, next: undefined }
  }

  return {
    // Posts are sorted from newest to oldest: the older post follows the
    // current one in the collection, while the newer post precedes it.
    previous: posts[currentIndex + 1],
    next: posts[currentIndex - 1],
  }
}

export function getRecentPostPreviews(
  limit = 3,
  locale: Locale = DEFAULT_LOCALE,
): BlogPost[] {
  return getBlogPosts(locale).slice(0, limit)
}
