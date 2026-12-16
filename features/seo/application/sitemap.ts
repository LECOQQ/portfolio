import { getBlogPosts } from '@/features/blog/application/posts'
import { getLegalDocument } from '@/features/legal/application/legal'
import { getProjects } from '@/features/projects/application/projects'
import { DEFAULT_LOCALE, locales, localizePath, type Locale } from '@/lib/i18n'
import { STATIC_PAGES, type SitemapHint } from '@/lib/routes'
import { siteConfig } from '@/lib/site-config'

export type SitemapEntry = SitemapHint & {
  url: string
  lastModified: string
}

/** Locales a static page is published in. */
function staticPageLocales(
  path: string,
  translated: boolean,
): readonly Locale[] {
  if (translated) return locales
  // The privacy notice follows the translations its document actually has.
  if (path === '/privacy/') {
    return getLegalDocument('privacy')?.translatedLocales ?? [DEFAULT_LOCALE]
  }
  return [DEFAULT_LOCALE]
}

/** Every route the sitemap publishes, in publication order. */
export function getSitemapRoutes(): (SitemapHint & { path: string })[] {
  return [
    ...STATIC_PAGES.flatMap(({ path, translated, sitemap }) =>
      staticPageLocales(path, translated).map((locale) => ({
        path: localizePath(path, locale),
        ...sitemap,
      })),
    ),
    // One entry per locale the post is actually written in: an untranslated
    // English route is a French fallback (noindex, canonical to French) and has
    // nothing to do in the sitemap.
    ...getBlogPosts().flatMap(({ slug, translatedLocales }) =>
      translatedLocales.map((locale) => ({
        path: localizePath(`/blog/${slug}/`, locale),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      })),
    ),
    ...getProjects().flatMap(({ slug, translatedLocales }) =>
      translatedLocales.map((locale) => ({
        path: localizePath(`/projects/${slug}/`, locale),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      })),
    ),
  ]
}

function getLastModifiedByPath(paths: string[]): Record<string, string> {
  const value = process.env.SITEMAP_LASTMOD_JSON

  if (!value) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'SITEMAP_LASTMOD_JSON is required for a production sitemap build.',
      )
    }

    const now = new Date().toISOString()
    return Object.fromEntries(paths.map((path) => [path, now]))
  }

  const parsed = JSON.parse(value) as Record<string, unknown>

  return Object.fromEntries(
    paths.map((path) => {
      const lastModified = parsed[path]
      if (
        typeof lastModified !== 'string' ||
        Number.isNaN(Date.parse(lastModified))
      ) {
        throw new Error(`Missing or invalid sitemap lastmod value for ${path}.`)
      }
      return [path, lastModified]
    }),
  )
}

export function buildSitemap(): SitemapEntry[] {
  const routes = getSitemapRoutes()
  const lastModifiedByPath = getLastModifiedByPath(
    routes.map(({ path }) => path),
  )

  return routes.map(({ path, changeFrequency, priority }) => ({
    url: new URL(path, siteConfig.url).toString(),
    lastModified: lastModifiedByPath[path]!,
    changeFrequency,
    priority,
  }))
}
