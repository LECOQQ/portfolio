import type { Locale } from '../../lib/i18n.ts'

export type ActivitySourceName = 'github'

export type ActivityKind = 'release'

/**
 * Editorial text authored per locale. The canonical locale is the one that
 * makes the text exist; a missing translation falls back to it (ADR-008).
 */
export type LocalizedText = Partial<Record<Locale, string>>

type ActivityFacts = {
  id: string
  source: ActivitySourceName
  kind: ActivityKind
  project: string
  publishedAt: string
  url: string
  version?: string | undefined
  image?: string | undefined
}

/** Public counters of a source repository. */
export type RepositoryStats = {
  stars: number
}

/** One entry as stored in the local history file. */
export type StoredActivityItem = ActivityFacts & {
  /** Manually authored headline, per locale. */
  title?: LocalizedText | undefined
  /** Manually authored context, per locale. Never filled by a sync. */
  description?: LocalizedText | undefined
}

/** One entry as returned by a remote source, before any editorial work. */
export type DiscoveredActivityItem = ActivityFacts & {
  /** Release name as published upstream, used only to seed a new entry. */
  title?: string | undefined
}

/** One entry resolved for a locale, as the interface renders it. */
export type ActivityItem = ActivityFacts & {
  title?: string | undefined
  description?: string | undefined
}

/**
 * One row of the journal: a release, with the patch releases of its minor
 * version folded under it.
 */
export type ActivityEntry = ActivityItem & {
  patches?: readonly ActivityItem[] | undefined
}

export type GitHubActivitySource = {
  type: 'github'
  owner: string
  repo: string
}

export type ActivitySource = GitHubActivitySource
