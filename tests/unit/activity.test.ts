import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRecentActivity } from '@/features/activity/activity'
import {
  discoverActivitySources,
  foldPatchReleases,
  mergeActivityItems,
  selectRecentActivity,
} from '@/features/activity/application/aggregate'
import {
  fetchGitHubReleases,
  fetchGitHubRepository,
  GitHubActivitySourceError,
  GitHubRepositoryError,
} from '@/features/activity/infrastructure/github'
import {
  readRepositoryStats,
  writeRepositoryStats,
} from '@/features/activity/infrastructure/repositories'
import { getRepositoryStars } from '@/features/activity/stars'
import {
  ActivityHistoryError,
  readActivityHistory,
} from '@/features/activity/infrastructure/history'
import { syncActivityHistory } from '@/features/activity/sync'
import type {
  ActivityItem,
  ActivitySource,
  DiscoveredActivityItem,
  GitHubActivitySource,
  StoredActivityItem,
} from '@/features/activity/types'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'

const githubSource = {
  type: 'github',
  owner: 'LECOQQ',
  repo: 'qbit-ops',
} as const satisfies GitHubActivitySource

function discoveredItem(
  id: string,
  publishedAt: string,
  overrides: Partial<DiscoveredActivityItem> = {},
): DiscoveredActivityItem {
  return {
    id,
    source: 'github',
    kind: 'release',
    project: 'qbit-ops',
    publishedAt,
    url: `https://example.com/${id}`,
    ...overrides,
  }
}

const temporaryDirectories: string[] = []

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

/** A counters file beside a history, `null` for one never written yet. */
function temporaryCounters(stats: Record<string, { stars: number }> | null) {
  const directory = mkdtempSync(join(tmpdir(), 'portfolio-counters-'))
  const path = join(directory, 'repositories.json')
  temporaryDirectories.push(directory)
  if (stats) writeFileSync(path, JSON.stringify(stats), 'utf8')
  return path
}

function temporaryHistory(items: readonly StoredActivityItem[]) {
  const directory = mkdtempSync(join(tmpdir(), 'portfolio-activity-'))
  const path = join(directory, 'activity.json')
  temporaryDirectories.push(directory)
  writeFileSync(path, JSON.stringify(items), 'utf8')
  return path
}

function activityItem(
  id: string,
  publishedAt: string,
  overrides: Partial<StoredActivityItem> = {},
): StoredActivityItem {
  return {
    id,
    source: 'github',
    kind: 'release',
    project: 'qbit-ops',
    publishedAt,
    url: `https://example.com/${id}`,
    ...overrides,
  }
}

function githubRelease(overrides: Record<string, unknown> = {}) {
  return {
    id: 42,
    tag_name: 'v0.4.0',
    name: 'Know Your Library',
    html_url: 'https://github.com/LECOQQ/qbit-ops/releases/tag/v0.4.0',
    draft: false,
    prerelease: false,
    published_at: '2026-08-13T19:15:13Z',
    ...overrides,
  }
}

describe('GitHub activity adapter', () => {
  it('normalizes published stable releases and filters drafts and prereleases', async () => {
    const request = vi.fn(async () =>
      Response.json([
        githubRelease(),
        githubRelease({ id: 43, draft: true }),
        githubRelease({ id: 44, prerelease: true }),
        githubRelease({ id: 45, published_at: null }),
      ]),
    )

    const items = await fetchGitHubReleases(githubSource, request)

    expect(items).toEqual([
      {
        id: 'github:LECOQQ/qbit-ops:v0.4.0',
        source: 'github',
        kind: 'release',
        project: 'qbit-ops',
        title: 'Know Your Library',
        publishedAt: '2026-08-13T19:15:13Z',
        url: 'https://github.com/LECOQQ/qbit-ops/releases/tag/v0.4.0',
        version: 'v0.4.0',
      },
    ])
    expect(request).toHaveBeenCalledWith(
      new URL(
        'https://api.github.com/repos/LECOQQ/qbit-ops/releases?per_page=10',
      ),
      expect.objectContaining({ cache: 'no-store' }),
    )
  })

  it('omits a release title when GitHub only repeats the tag', async () => {
    const request = vi.fn(async () =>
      Response.json([githubRelease({ name: 'v0.4.0' })]),
    )

    const [item] = await fetchGitHubReleases(githubSource, request)

    expect(item).not.toHaveProperty('title')
  })

  it('reads the star count of a repository', async () => {
    const request = vi.fn(async () =>
      Response.json({ stargazers_count: 17, forks_count: 2 }),
    )

    await expect(fetchGitHubRepository(githubSource, request)).resolves.toEqual(
      { stars: 17 },
    )
    expect(request).toHaveBeenCalledWith(
      new URL('https://api.github.com/repos/LECOQQ/qbit-ops'),
      expect.objectContaining({ cache: 'no-store' }),
    )
  })

  it('says which repository could not be counted', async () => {
    const request = vi.fn(async () => new Response(null, { status: 403 }))

    await expect(fetchGitHubRepository(githubSource, request)).rejects.toEqual(
      expect.objectContaining<Partial<GitHubRepositoryError>>({
        name: 'GitHubRepositoryError',
        message:
          'Unable to load the GitHub repository LECOQQ/qbit-ops: HTTP 403',
      }),
    )
  })

  it('translates an unavailable GitHub boundary into a contextual error', async () => {
    const request = vi.fn(async () => new Response(null, { status: 503 }))

    await expect(fetchGitHubReleases(githubSource, request)).rejects.toEqual(
      expect.objectContaining<Partial<GitHubActivitySourceError>>({
        name: 'GitHubActivitySourceError',
        message: 'Unable to load GitHub releases for LECOQQ/qbit-ops: HTTP 503',
      }),
    )
  })
})

describe('activity aggregation', () => {
  it('keeps successful sources, sorts them by date and applies the limit', async () => {
    const sources: ActivitySource[] = [
      githubSource,
      { type: 'github', owner: 'LECOQQ', repo: 'unavailable' },
    ]
    const items: DiscoveredActivityItem[] = [
      {
        id: 'older',
        source: 'github',
        kind: 'release',
        project: 'qbit-ops',
        title: 'Older',
        publishedAt: '2026-07-01T00:00:00Z',
        url: 'https://example.com/older',
      },
      {
        id: 'newer',
        source: 'github',
        kind: 'release',
        project: 'qbit-ops',
        title: 'Newer',
        publishedAt: '2026-08-01T00:00:00Z',
        url: 'https://example.com/newer',
      },
      {
        id: 'invalid-date',
        source: 'github',
        kind: 'release',
        project: 'qbit-ops',
        title: 'Invalid',
        publishedAt: 'not-a-date',
        url: 'https://example.com/invalid',
      },
    ]
    const loadSource = vi.fn(async (source: ActivitySource) => {
      if (source.repo === 'unavailable') throw new Error('temporary outage')
      return items
    })

    const discovery = await discoverActivitySources(sources, loadSource)
    const result = selectRecentActivity(discovery.items, 2)

    expect(result.map((item) => item.id)).toEqual(['newer', 'older'])
    expect(discovery.failures).toHaveLength(1)
    expect(loadSource).toHaveBeenCalledTimes(2)
  })

  it('merges additively, deduplicates and preserves richer local metadata', () => {
    const localOnly = activityItem('local-only', '2026-06-01T00:00:00Z')
    const localDuplicate = activityItem('shared', '2026-07-01T00:00:00Z', {
      title: { 'fr-FR': 'Titre rédigé', 'en-US': 'Curated title' },
      description: { 'fr-FR': 'Contexte éditorial local' },
      version: 'v0.3.0',
    })
    const discoveredDuplicate = discoveredItem(
      'shared',
      '2026-08-01T00:00:00Z',
      {
        title: 'Upstream release name must not replace the local title',
        version: 'v0.3.1',
      },
    )
    const discoveredOnly = discoveredItem(
      'discovered',
      '2026-09-01T00:00:00Z',
      {
        title: 'Upstream release name seeds a brand new entry',
      },
    )

    const result = mergeActivityItems(
      [localOnly, localDuplicate],
      [discoveredDuplicate, discoveredOnly],
    )

    expect(result.map((item) => item.id)).toEqual([
      'discovered',
      'shared',
      'local-only',
    ])
    expect(result.find((item) => item.id === 'shared')).toMatchObject({
      title: { 'fr-FR': 'Titre rédigé', 'en-US': 'Curated title' },
      description: { 'fr-FR': 'Contexte éditorial local' },
      version: 'v0.3.1',
      publishedAt: '2026-08-01T00:00:00Z',
    })
    expect(result.find((item) => item.id === 'discovered')).toMatchObject({
      title: { 'fr-FR': 'Upstream release name seeds a brand new entry' },
    })
    expect(result.find((item) => item.id === 'discovered')).not.toHaveProperty(
      'description',
    )
  })

  it('resolves the editorial text in the requested locale, French first', () => {
    const path = temporaryHistory([
      activityItem('translated', '2026-05-01T00:00:00Z', {
        title: { 'fr-FR': 'Titre français', 'en-US': 'English title' },
        description: { 'fr-FR': 'Description française' },
      }),
    ])

    expect(getRecentActivity(1, DEFAULT_LOCALE, path)[0]).toMatchObject({
      title: 'Titre français',
      description: 'Description française',
    })
    // No English description was written, so the French one stands in.
    expect(getRecentActivity(1, ENGLISH_LOCALE, path)[0]).toMatchObject({
      title: 'English title',
      description: 'Description française',
    })
  })

  it('sorts newest first and defaults the homepage selection to three items', () => {
    const items = [
      activityItem('one', '2026-01-01T00:00:00Z'),
      activityItem('four', '2026-04-01T00:00:00Z'),
      activityItem('two', '2026-02-01T00:00:00Z'),
      activityItem('three', '2026-03-01T00:00:00Z'),
    ]

    expect(selectRecentActivity(items).map((item) => item.id)).toEqual([
      'four',
      'three',
      'two',
    ])
  })
})

describe('patch releases', () => {
  const release = (
    project: string,
    version: string,
    publishedAt: string,
  ): ActivityItem => ({
    id: `github:LECOQQ/${project}:${version}`,
    source: 'github',
    kind: 'release',
    project,
    version,
    publishedAt,
    url: `https://github.com/LECOQQ/${project}/releases/tag/${version}`,
  })

  it('folds each patch under the release that opened its minor version', () => {
    const entries = foldPatchReleases([
      release('qbit-ops', 'v0.7.2', '2026-12-07T10:00:00Z'),
      release('Waitarr', 'v0.4.0', '2026-12-06T10:00:00Z'),
      release('qbit-ops', 'v0.7.1', '2026-10-30T10:00:00Z'),
      release('qbit-ops', 'v0.7.0', '2026-10-27T10:00:00Z'),
      release('qbit-ops', 'v0.6.0', '2026-09-04T10:00:00Z'),
    ])

    expect(entries.map(({ version }) => version)).toEqual([
      'v0.4.0',
      'v0.7.0',
      'v0.6.0',
    ])
    expect(entries[1]?.patches?.map(({ version }) => version)).toEqual([
      'v0.7.1',
      'v0.7.2',
    ])
    expect(entries[0]).not.toHaveProperty('patches')
  })

  it('folds a patch published in the same second as its minor release', () => {
    const entries = foldPatchReleases([
      release('qbit-ops', 'v0.7.1', '2026-10-27T10:00:00Z'),
      release('qbit-ops', 'v0.7.0', '2026-10-27T10:00:00Z'),
    ])

    expect(entries.map(({ version }) => version)).toEqual(['v0.7.0'])
    expect(entries[0]?.patches?.map(({ version }) => version)).toEqual([
      'v0.7.1',
    ])
  })

  it('keeps a patch whose minor release is unknown on its own row', () => {
    const entries = foldPatchReleases([
      release('qbit-ops', 'v0.8.1', '2026-12-08T10:00:00Z'),
      release('qbit-ops', 'v0.7.0', '2026-10-27T10:00:00Z'),
    ])

    expect(entries.map(({ version }) => version)).toEqual(['v0.8.1', 'v0.7.0'])
  })

  it('never folds the same version number of two projects together', () => {
    const entries = foldPatchReleases([
      release('Waitarr', 'v0.1.1', '2026-10-30T10:00:00Z'),
      release('qbit-ops', 'v0.1.0', '2026-10-29T10:00:00Z'),
      release('Waitarr', 'v0.1.0', '2026-10-28T10:00:00Z'),
    ])

    expect(
      entries.map(({ project, version }) => `${project} ${version}`),
    ).toEqual(['qbit-ops v0.1.0', 'Waitarr v0.1.0'])
    expect(entries[1]?.patches).toHaveLength(1)
  })
})

describe('persistent activity history', () => {
  it('reads normalized activity entries from local history', () => {
    const localItem = activityItem('stored', '2026-08-01T00:00:00Z', {
      description: { 'fr-FR': 'Contexte de release écrit à la main' },
    })
    const path = temporaryHistory([localItem])

    expect(readActivityHistory(path)).toEqual([localItem])
  })

  it('rejects a malformed local history with a contextual error', () => {
    const path = temporaryHistory([])
    writeFileSync(path, '{invalid', 'utf8')

    expect(() => readActivityHistory(path)).toThrow(ActivityHistoryError)
  })

  it('adds discovered activity and persists the merged history', async () => {
    const localItem = activityItem('stored', '2026-07-01T00:00:00Z')
    const discovered = discoveredItem('new', '2026-08-01T00:00:00Z')
    const path = temporaryHistory([localItem])

    const result = await syncActivityHistory({
      historyPath: path,
      repositoriesPath: temporaryCounters(null),
      sources: [githubSource],
      loadSource: vi.fn(async () => [discovered]),
      loadCounters: vi.fn(async () => ({ stars: 17 })),
    })

    expect(result.items.map((item) => item.id)).toEqual(['new', 'stored'])
    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual(result.items)
  })

  it('preserves every local item when GitHub is unavailable', async () => {
    const localItems = [
      activityItem('known', '2026-08-01T00:00:00Z'),
      activityItem('older', '2026-07-01T00:00:00Z'),
    ]
    const path = temporaryHistory(localItems)

    const result = await syncActivityHistory({
      historyPath: path,
      repositoriesPath: temporaryCounters(null),
      sources: [githubSource],
      loadSource: vi.fn(async () => {
        throw new Error('GitHub unavailable')
      }),
      loadCounters: vi.fn(async () => ({ stars: 17 })),
    })

    expect(result.failures).toHaveLength(1)
    expect(readActivityHistory(path)).toEqual(localItems)
  })

  it('counts the stars of each repository beside its releases', async () => {
    const countersPath = temporaryCounters(null)

    const result = await syncActivityHistory({
      historyPath: temporaryHistory([]),
      repositoriesPath: countersPath,
      sources: [githubSource],
      loadSource: vi.fn(async () => []),
      loadCounters: vi.fn(async () => ({ stars: 17 })),
    })

    expect(result.repositories).toEqual({ 'qbit-ops': { stars: 17 } })
    expect(readRepositoryStats(countersPath)).toEqual({
      'qbit-ops': { stars: 17 },
    })
    expect(getRepositoryStars('qbit-ops', countersPath)).toBe(17)
  })

  it('keeps the stored count of a repository it cannot read', async () => {
    const countersPath = temporaryCounters({ 'qbit-ops': { stars: 12 } })

    const result = await syncActivityHistory({
      historyPath: temporaryHistory([]),
      repositoriesPath: countersPath,
      sources: [githubSource],
      loadSource: vi.fn(async () => []),
      loadCounters: vi.fn(async () => {
        throw new Error('GitHub unavailable')
      }),
    })

    expect(result.counterFailures).toHaveLength(1)
    expect(getRepositoryStars('qbit-ops', countersPath)).toBe(12)
  })

  it('writes no counters file when the first sync reads nothing', async () => {
    const countersPath = temporaryCounters(null)

    await syncActivityHistory({
      historyPath: temporaryHistory([]),
      repositoriesPath: countersPath,
      sources: [githubSource],
      loadSource: vi.fn(async () => []),
      loadCounters: vi.fn(async () => {
        throw new Error('GitHub unavailable')
      }),
    })

    expect(() => readFileSync(countersPath, 'utf8')).toThrow()
  })

  it('writes the counters in the same order whatever order they come in', () => {
    const countersPath = temporaryCounters(null)

    writeRepositoryStats(
      { Waitarr: { stars: 2 }, 'qbit-ops': { stars: 17 } },
      countersPath,
    )

    expect(readFileSync(countersPath, 'utf8')).toBe(
      `${JSON.stringify({ 'qbit-ops': { stars: 17 }, Waitarr: { stars: 2 } }, null, 2)}\n`,
    )
  })

  it('reads no count before the first sync', () => {
    const countersPath = temporaryCounters(null)

    expect(readRepositoryStats(countersPath)).toEqual({})
    expect(getRepositoryStars('qbit-ops', countersPath)).toBeUndefined()
  })

  it('build-facing reads use only local history and keep the three newest', () => {
    const request = vi.spyOn(globalThis, 'fetch')
    const path = temporaryHistory([
      activityItem('one', '2026-01-01T00:00:00Z'),
      activityItem('four', '2026-04-01T00:00:00Z'),
      activityItem('two', '2026-02-01T00:00:00Z'),
      activityItem('three', '2026-03-01T00:00:00Z'),
    ])

    expect(
      getRecentActivity(3, DEFAULT_LOCALE, path).map((item) => item.id),
    ).toEqual(['four', 'three', 'two'])
    expect(request).not.toHaveBeenCalled()
    request.mockRestore()
  })

  it('resolves under plain Node, the way make activity-sync runs it', () => {
    // The sync entrypoint runs outside the bundler, so the `@/` alias it
    // resolves under Vitest is not available to it.
    expect(() =>
      execFileSync(
        process.execPath,
        [
          '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
          '-e',
          "import('./features/activity/sync.ts')",
        ],
        { cwd: process.cwd(), stdio: 'pipe' },
      ),
    ).not.toThrow()
  })
})

describe('published activity history', () => {
  it('describes every release in French and English', () => {
    // The sync stores a new release with no text: its description is written
    // in the sync PR from the release notes, and this keeps that PR red until
    // it is.
    const undescribed = readActivityHistory()
      .filter(
        ({ description }) =>
          !description?.[DEFAULT_LOCALE]?.trim() ||
          !description[ENGLISH_LOCALE]?.trim(),
      )
      .map(({ id }) => id)

    expect(undescribed).toEqual([])
  })
})
