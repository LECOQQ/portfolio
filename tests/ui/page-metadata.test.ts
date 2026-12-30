import type { Metadata } from 'next'
import { describe, expect, it } from 'vitest'
import { metadata as englishAbout } from '@/app/(en)/en/about/page'
import { metadata as englishActivity } from '@/app/(en)/en/activity/page'
import { metadata as englishArticles } from '@/app/(en)/en/articles/page'
import { metadata as englishFeed } from '@/app/(en)/en/blog/feed/page'
import { metadata as englishBlog } from '@/app/(en)/en/blog/page'
import { metadata as englishContact } from '@/app/(en)/en/contact/page'
import { metadata as englishPrivacy } from '@/app/(en)/en/privacy/page'
import { metadata as englishProjects } from '@/app/(en)/en/projects/page'
import { metadata as about } from '@/app/(fr)/about/page'
import { metadata as activity } from '@/app/(fr)/activity/page'
import { metadata as articles } from '@/app/(fr)/articles/page'
import { metadata as feed } from '@/app/(fr)/blog/feed/page'
import { metadata as blog } from '@/app/(fr)/blog/page'
import { metadata as contact } from '@/app/(fr)/contact/page'
import { metadata as privacy } from '@/app/(fr)/privacy/page'
import { metadata as projects } from '@/app/(fr)/projects/page'
import { createBlogPostMetadata } from '@/features/blog/application/post-metadata'
import { getBlogPosts } from '@/features/blog/application/posts'
import { createProjectMetadata } from '@/features/projects/application/project-metadata'
import { getProjects } from '@/features/projects/application/projects'
import { getSitemapRoutes } from '@/features/seo/application/sitemap'
import { ENGLISH_LOCALE, locales, localizePath } from '@/lib/i18n'
import { createRootMetadata, siteConfig } from '@/lib/site-config'

/**
 * What a search result has room for. Bing reports a site whose titles and
 * descriptions are too short, without giving its figures: these are the ones
 * the pages are written to.
 */
const TITLE_LENGTH = { min: 30, max: 72 }
const DESCRIPTION_LENGTH = { min: 110, max: 160 }

const staticPages: Record<string, readonly [Metadata, Metadata]> = {
  '/about/': [about, englishAbout],
  '/activity/': [activity, englishActivity],
  '/articles/': [articles, englishArticles],
  '/blog/': [blog, englishBlog],
  '/blog/feed/': [feed, englishFeed],
  '/contact/': [contact, englishContact],
  '/privacy/': [privacy, englishPrivacy],
  '/projects/': [projects, englishProjects],
}

/** The title the browser and the search results show, suffix included. */
function fullTitle({ title }: Metadata): string {
  if (typeof title === 'string') return `${title} - ${siteConfig.name}`
  return title && 'default' in title ? title.default : ''
}

const pages = new Map<string, Metadata>(
  locales.flatMap((locale) => [
    [localizePath('/', locale), createRootMetadata(locale)] as const,
    ...Object.entries(staticPages).map(
      ([path, [french, english]]) =>
        [
          localizePath(path, locale),
          locale === ENGLISH_LOCALE ? english : french,
        ] as const,
    ),
    ...getBlogPosts().map(
      ({ slug }) =>
        [
          localizePath(`/blog/${slug}/`, locale),
          createBlogPostMetadata(slug, locale),
        ] as const,
    ),
    ...getProjects().map(
      ({ slug }) =>
        [
          localizePath(`/projects/${slug}/`, locale),
          createProjectMetadata(slug, locale),
        ] as const,
    ),
  ]),
)

describe('Title and description of the indexed pages', () => {
  it.each(getSitemapRoutes().map(({ path }) => path))(
    'says enough about %s in a search result',
    (path) => {
      const metadata = pages.get(path)
      expect(metadata, 'missing from this test').toBeDefined()

      const title = fullTitle(metadata!)
      expect(title.length, title).toBeGreaterThanOrEqual(TITLE_LENGTH.min)
      expect(title.length, title).toBeLessThanOrEqual(TITLE_LENGTH.max)

      const description = metadata!.description ?? ''
      expect(description.length, description).toBeGreaterThanOrEqual(
        DESCRIPTION_LENGTH.min,
      )
      expect(description.length, description).toBeLessThanOrEqual(
        DESCRIPTION_LENGTH.max,
      )
    },
  )
})
