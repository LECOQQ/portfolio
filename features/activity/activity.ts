import {
  foldPatchReleases,
  resolveActivityItem,
  selectRecentActivity,
} from '@/features/activity/application/aggregate'
import { activitySources } from '@/features/activity/config'
import { getGitHubReleasesUrl } from '@/features/activity/infrastructure/github'
import { readActivityHistory } from '@/features/activity/infrastructure/history'
import type {
  ActivityEntry,
  ActivityItem,
  ActivitySource,
} from '@/features/activity/types'
import { memoizeContent } from '@/lib/content-collection'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

/** The release history in `locale`: read and validated once per locale. */
export const getActivityHistory = memoizeContent(
  (locale: Locale = DEFAULT_LOCALE, path?: string) => `${locale}\0${path}`,
  (locale: Locale = DEFAULT_LOCALE, path?: string): ActivityItem[] =>
    readActivityHistory(path).map((item) => resolveActivityItem(item, locale)),
)

/** The journal: every release, patches folded under their minor version. */
export function getActivityJournal(
  locale: Locale = DEFAULT_LOCALE,
  path?: string,
): ActivityEntry[] {
  return foldPatchReleases(getActivityHistory(locale, path))
}

export function getRecentActivity(
  limit = 3,
  locale: Locale = DEFAULT_LOCALE,
  path?: string,
): ActivityEntry[] {
  return selectRecentActivity(getActivityJournal(locale, path), limit)
}

/** The forge hosting a source: its name, and the page listing its releases. */
function describeForge(source: ActivitySource): {
  name: string
  releasesUrl: string
} {
  switch (source.type) {
    case 'github':
      return { name: 'GitHub', releasesUrl: getGitHubReleasesUrl(source) }
  }
}

export type ProjectReleases = {
  /** Most recent release known for the project. */
  latest: ActivityItem
  /** Name of the forge hosting the project's source. */
  forge: string
  /** Page listing every release of the project at its source. */
  url: string
  /** Releases recorded for the project, patches included. */
  count: number
  /** Publication date of the first release recorded. */
  firstPublishedAt: string
}

/**
 * Releases recorded for one project key, i.e. the `project` field the sources
 * carry. Returns nothing when the project publishes no release stream, so a
 * sheet never advertises one it does not have.
 */
export function getProjectReleases(
  project: string,
  locale: Locale = DEFAULT_LOCALE,
  path?: string,
): ProjectReleases | undefined {
  const releases = getActivityHistory(locale, path).filter(
    (item) => item.kind === 'release' && item.project === project,
  )
  const [latest] = selectRecentActivity(releases, 1)
  const source = activitySources.find((candidate) => candidate.repo === project)

  if (!latest || !source) return undefined

  const firstPublishedAt = releases
    .map((item) => item.publishedAt)
    .reduce((first, date) => (date < first ? date : first))

  const forge = describeForge(source)

  return {
    latest,
    forge: forge.name,
    url: forge.releasesUrl,
    count: releases.length,
    firstPublishedAt,
  }
}
