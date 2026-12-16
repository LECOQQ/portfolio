import type { BlogPost } from '@/features/blog/application/posts'
import type { BlogPostType } from '@/lib/content-frontmatter'
import type { Project } from '@/features/projects/application/projects'
import { localeConfig, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { siteConfig } from '@/lib/site-config'

const PERSON_ID = `${siteConfig.url}/#person`

function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url).toString()
}

/**
 * Breadcrumb from the home page down to the current document, in the locale
 * the reader is on so every URL matches the page they are actually reading.
 */
function createBreadcrumb(
  locale: Locale,
  trail: { name: string; path: string }[],
) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${absoluteUrl(localizePath(trail.at(-1)!.path, locale))}#breadcrumb`,
    itemListElement: trail.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absoluteUrl(localizePath(path, locale)),
    })),
  }
}

/**
 * Editorial types that carry instructions, commands or an engineering
 * post-mortem. They are `TechArticle` as well as `BlogPosting`: schema.org
 * allows several types, and the pair says both what the page is (a post on a
 * personal blog) and what it contains (technical material).
 */
const TECHNICAL_POST_TYPES: readonly BlogPostType[] = [
  'tutorial',
  'field-report',
]

/**
 * `BlogPosting` for one article. `inLanguage` follows the locale the article
 * is actually written in, not the shell it is served in: an untranslated post
 * on `/en` is still French prose (see ADR-008).
 */
export function createBlogPostStructuredData(post: BlogPost, locale: Locale) {
  const path = `/blog/${post.slug}/`
  const url = absoluteUrl(localizePath(path, locale))

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': TECHNICAL_POST_TYPES.includes(post.type)
          ? ['BlogPosting', 'TechArticle']
          : 'BlogPosting',
        '@id': `${url}#article`,
        headline: post.title,
        description: post.description,
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        datePublished: post.publishedAt,
        inLanguage: localeConfig[post.contentLocale].htmlLang,
        keywords: post.tags,
        author: { '@id': PERSON_ID },
        publisher: { '@id': PERSON_ID },
        isPartOf: { '@id': `${siteConfig.url}/#website` },
        ...(post.cover ? { image: absoluteUrl(post.cover) } : {}),
      },
      createBreadcrumb(locale, [
        { name: siteConfig.name, path: '/' },
        { name: getUiMessages(locale).navigation.blog, path: '/blog/' },
        { name: post.title, path },
      ]),
    ],
  }
}

/**
 * A project sheet is typed from what the frontmatter actually asserts:
 * - an open-source project with a repository is both a distributable
 *   `SoftwareApplication` and public `SoftwareSourceCode`;
 * - any other project with a repository is only source code;
 * - everything else (an infrastructure, a shop) is a plain `CreativeWork`.
 *
 * Nothing is claimed that the frontmatter does not carry: no rating, no
 * operating system, no category is invented to chase a rich result.
 */
function getProjectSchemaTypes(project: Project): string | string[] {
  if (!project.link) return 'CreativeWork'

  return project.type === 'open-source'
    ? ['SoftwareApplication', 'SoftwareSourceCode']
    : 'SoftwareSourceCode'
}

export function createProjectStructuredData(project: Project, locale: Locale) {
  const path = `/projects/${project.slug}/`
  const url = absoluteUrl(localizePath(path, locale))
  const types = getProjectSchemaTypes(project)
  const isApplication =
    Array.isArray(types) && types.includes('SoftwareApplication')

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': types,
        '@id': `${url}#project`,
        name: project.title,
        description: project.description,
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        datePublished: project.publishedAt,
        inLanguage: localeConfig[project.contentLocale].htmlLang,
        author: { '@id': PERSON_ID },
        isPartOf: { '@id': `${siteConfig.url}/#website` },
        ...(project.stack.length > 0
          ? { programmingLanguage: project.stack }
          : {}),
        ...(project.version ? { version: project.version } : {}),
        ...(isApplication && project.version
          ? { softwareVersion: project.version }
          : {}),
        ...(isApplication && project.applicationCategory
          ? { applicationCategory: project.applicationCategory }
          : {}),
        ...(isApplication && project.operatingSystem
          ? { operatingSystem: project.operatingSystem }
          : {}),
        // Open-source software is free to obtain, so the offer states a real
        // fact rather than dressing the page up for a rich result.
        ...(isApplication
          ? {
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'EUR',
              },
            }
          : {}),
        ...(project.link ? { codeRepository: project.link } : {}),
        ...(project.cover ? { image: absoluteUrl(project.cover) } : {}),
      },
      createBreadcrumb(locale, [
        { name: siteConfig.name, path: '/' },
        {
          name: getUiMessages(locale).navigation.projects,
          path: '/projects/',
        },
        { name: project.title, path },
      ]),
    ],
  }
}
