import {
  projectFrontmatterSchema,
  parseFrontmatter,
  type CoverFocus,
  type ProjectDecision,
  type ProjectDemo,
  type ProjectGalleryItem,
  type ProjectGuide,
  type ProjectHighlight,
  type ProjectIllustration,
  type ProjectIndicator,
  type ProjectScreen,
  type ProjectStatus,
  type ProjectType,
} from '@/lib/content-frontmatter'
import { getProjectReleases } from '@/features/activity/activity'
import { getRepositoryStars } from '@/features/activity/stars'
import { memoizeContent, readLocalizedContent } from '@/lib/content-collection'
import { formatContentDate } from '@/lib/content-date'
import { prepareProjectStack } from '@/features/projects/application/tech-catalog'
import { getProjectTypeLabels } from '@/features/projects/application/project-types'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

const CONTENT_PATH = 'content/projects'

export type Project = {
  slug: string
  title: string
  metaTitle?: string | undefined
  description: string
  metaDescription?: string | undefined
  cover?: string | undefined
  coverAlt?: string | undefined
  coverFocus?: CoverFocus | undefined
  coverBackdrop?: string | undefined
  publishedAt: string
  publishedAtLabel: string
  /** First release, or the publication date of a project without any. */
  startedAt: string
  /** The month of `startedAt`, written for the content locale. */
  startedAtLabel: string
  stack: string[]
  type: ProjectType
  typeLabel: string
  status: ProjectStatus
  statusLabel?: string | undefined
  version?: string | undefined
  featured: boolean
  spotlight: boolean
  link?: string | undefined
  site?: string | undefined
  /** Page listing every release, when the project publishes a stream. */
  releasesUrl?: string | undefined
  /** Name of the forge hosting the project's source, when it has releases. */
  forge?: string | undefined
  applicationCategory?: string | undefined
  operatingSystem?: string | undefined
  indicators: ProjectIndicator[]
  relatedPosts: string[]
  /** Key of the project in the activity journal, when it publishes releases. */
  releaseProject?: string | undefined
  /** Releases recorded for the project, patches included. */
  releaseCount?: number | undefined
  /** Stars last counted on the repository by the weekly sync. */
  stars?: number | undefined
  mentions: { label: string; href: string }[]
  logo?: ProjectGalleryItem | undefined
  illustration?: ProjectIllustration | undefined
  why?: string | undefined
  whyAnswer?: string | undefined
  demo?: ProjectDemo | undefined
  screens: ProjectScreen[]
  guides: ProjectGuide[]
  decisionsIntro?: string | undefined
  decisions: ProjectDecision[]
  highlights: ProjectHighlight[]
  /** Locales this project sheet is actually written in. Always contains
   * `DEFAULT_LOCALE`: the canonical file is the one that creates the sheet. */
  translatedLocales: Locale[]
  /** Locale the returned fields are written in - the requested locale when a
   * translation exists, `DEFAULT_LOCALE` otherwise. */
  contentLocale: Locale
  /** Basename (without extension) of the MDX file to render for
   * `contentLocale`, e.g. `qbit-ops` or `qbit-ops.en`. */
  contentBasename: string
  /** Whether the MDX file has a body to show behind the scenes. */
  hasBody: boolean
}

function loadProjects(locale: Locale = DEFAULT_LOCALE): Project[] {
  const projects = readLocalizedContent(CONTENT_PATH, locale)
    .map((entry): Project | undefined => {
      const frontmatter = parseFrontmatter(
        projectFrontmatterSchema,
        entry.rawFrontmatter,
        entry.sourcePath,
      )
      if (frontmatter.draft) return undefined
      // A released project reads its version from the release history, so the
      // sheet can never fall behind a version that already shipped.
      const releases = frontmatter.releaseProject
        ? getProjectReleases(frontmatter.releaseProject, entry.contentLocale)
        : undefined
      const version =
        releases?.latest.version?.replace(/^v/, '') ?? frontmatter.version
      const formatMonth = (date: string) =>
        formatContentDate(date, entry.contentLocale, {
          month: 'long',
          year: 'numeric',
        })
      const dateLabel = formatMonth(frontmatter.publishedAt)

      return {
        slug: entry.slug,
        title: frontmatter.title,
        metaTitle: frontmatter.metaTitle,
        description: frontmatter.description,
        metaDescription: frontmatter.metaDescription,
        cover: frontmatter.cover,
        coverAlt: frontmatter.coverAlt,
        coverFocus: frontmatter.coverFocus,
        coverBackdrop: frontmatter.coverBackdrop,
        publishedAt: frontmatter.publishedAt,
        publishedAtLabel: dateLabel,
        startedAt: releases?.firstPublishedAt ?? frontmatter.publishedAt,
        startedAtLabel: formatMonth(
          releases?.firstPublishedAt ?? frontmatter.publishedAt,
        ),
        stack: prepareProjectStack(frontmatter.stack, entry.sourcePath),
        type: frontmatter.type,
        typeLabel: getProjectTypeLabels(entry.contentLocale)[frontmatter.type],
        status: frontmatter.status,
        statusLabel: frontmatter.statusLabel,
        version,
        releasesUrl: releases?.url,
        forge: releases?.forge,
        featured: frontmatter.featured,
        spotlight: frontmatter.spotlight,
        link: frontmatter.link,
        site: frontmatter.site,
        applicationCategory: frontmatter.applicationCategory,
        operatingSystem: frontmatter.operatingSystem,
        indicators: frontmatter.indicators,
        relatedPosts: frontmatter.relatedPosts,
        releaseProject: releases ? frontmatter.releaseProject : undefined,
        releaseCount: releases?.count,
        stars:
          releases && frontmatter.releaseProject
            ? getRepositoryStars(frontmatter.releaseProject)
            : undefined,
        mentions: frontmatter.mentions,
        logo: frontmatter.logo,
        illustration: frontmatter.illustration,
        why: frontmatter.why,
        whyAnswer: frontmatter.whyAnswer,
        demo: frontmatter.demo,
        screens: frontmatter.screens,
        guides: frontmatter.guides,
        decisionsIntro: frontmatter.decisionsIntro,
        decisions: frontmatter.decisions,
        highlights: frontmatter.highlights,
        translatedLocales: entry.translatedLocales,
        contentLocale: entry.contentLocale,
        contentBasename: entry.contentBasename,
        hasBody: entry.body.trim().length > 0,
      }
    })
    .filter((project): project is Project => project !== undefined)
    // Cards show when a project started, so the catalogue runs in that order.
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))

  const spotlights = projects.filter((project) => project.spotlight)
  if (spotlights.length > 1) {
    const files = spotlights
      .map(({ contentBasename }) => `${CONTENT_PATH}/${contentBasename}.mdx`)
      .sort()
    throw new Error(
      `At most one project can set "spotlight: true", but ${files.length} do: ${files.join(', ')}.`,
    )
  }

  return projects
}

/** Every published project of `locale`, newest start first. Built once per locale. */
export const getProjects = memoizeContent(
  (locale: Locale = DEFAULT_LOCALE) => locale,
  loadProjects,
)

export function getProject(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): Project | undefined {
  return getProjects(locale).find((project) => project.slug === slug)
}

/**
 * Projects to highlight on the home dashboard. Curated via `featured` in
 * frontmatter rather than recency, so an older project can stay pinned
 * while newer, less noteworthy ones don't bump it off the card.
 */
export function getFeaturedProjects(
  limit = 2,
  locale: Locale = DEFAULT_LOCALE,
): Project[] {
  return getProjects(locale)
    .filter((project) => project.featured)
    .slice(0, limit)
}
