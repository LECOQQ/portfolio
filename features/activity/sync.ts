import {
  discoverActivitySources,
  mergeActivityItems,
  type ActivitySourceLoader,
} from './application/aggregate.ts'
import { activitySources } from './config.ts'
import {
  fetchGitHubReleases,
  fetchGitHubRepository,
} from './infrastructure/github.ts'
import {
  ACTIVITY_HISTORY_PATH,
  readActivityHistory,
  writeActivityHistory,
} from './infrastructure/history.ts'
import {
  REPOSITORIES_PATH,
  readRepositoryStats,
  writeRepositoryStats,
} from './infrastructure/repositories.ts'
import type {
  ActivitySource,
  DiscoveredActivityItem,
  RepositoryStats,
} from './types.ts'

async function loadActivitySource(
  source: ActivitySource,
): Promise<readonly DiscoveredActivityItem[]> {
  switch (source.type) {
    case 'github':
      return fetchGitHubReleases(source)
  }
}

async function loadRepository(
  source: ActivitySource,
): Promise<RepositoryStats> {
  switch (source.type) {
    case 'github':
      return fetchGitHubRepository(source)
  }
}

type SyncActivityHistoryOptions = {
  historyPath?: string
  repositoriesPath?: string
  sources?: readonly ActivitySource[]
  loadSource?: ActivitySourceLoader
  loadCounters?: (_source: ActivitySource) => Promise<RepositoryStats>
}

export async function syncActivityHistory({
  historyPath = ACTIVITY_HISTORY_PATH,
  repositoriesPath = REPOSITORIES_PATH,
  sources = activitySources,
  loadSource = loadActivitySource,
  loadCounters = loadRepository,
}: SyncActivityHistoryOptions = {}) {
  const localItems = readActivityHistory(historyPath)
  const discovery = await discoverActivitySources(sources, loadSource)
  const items = mergeActivityItems(localItems, discovery.items)

  writeActivityHistory(items, historyPath)

  // A repository that cannot be read keeps the counters it had.
  const repositories = { ...readRepositoryStats(repositoriesPath) }
  const counted = await Promise.allSettled(
    sources.map(async (source) => ({
      project: source.repo,
      stats: await loadCounters(source),
    })),
  )
  const counterFailures: { source: ActivitySource; error: unknown }[] = []
  counted.forEach((outcome, index) => {
    if (outcome.status === 'fulfilled') {
      repositories[outcome.value.project] = outcome.value.stats
    } else {
      counterFailures.push({ source: sources[index]!, error: outcome.reason })
    }
  })
  // Nothing counted yet and nothing read: no file to propose, not an empty one.
  if (Object.keys(repositories).length > 0) {
    writeRepositoryStats(repositories, repositoriesPath)
  }

  return {
    items,
    discoveredCount: discovery.items.length,
    failures: discovery.failures,
    repositories,
    counterFailures,
  }
}
