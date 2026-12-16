import { z } from 'zod'
import type {
  DiscoveredActivityItem,
  GitHubActivitySource,
  RepositoryStats,
} from '../types.ts'

const GITHUB_HEADERS = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'quentinlecoq-portfolio',
  'X-GitHub-Api-Version': '2026-03-10',
}

const githubReleaseSchema = z.object({
  id: z.number(),
  tag_name: z.string().min(1),
  name: z.string().nullable(),
  html_url: z.string().url(),
  draft: z.boolean(),
  prerelease: z.boolean(),
  published_at: z.string().datetime().nullable(),
})

const githubReleasesSchema = z.array(githubReleaseSchema)

type FetchReleases = typeof fetch

export class GitHubActivitySourceError extends Error {
  constructor(source: GitHubActivitySource, reason: string) {
    super(
      `Unable to load GitHub releases for ${source.owner}/${source.repo}: ${reason}`,
    )
    this.name = 'GitHubActivitySourceError'
  }
}

const githubRepositorySchema = z.object({
  stargazers_count: z.number().int().nonnegative(),
})

export class GitHubRepositoryError extends Error {
  constructor(source: GitHubActivitySource, reason: string) {
    super(
      `Unable to load the GitHub repository ${source.owner}/${source.repo}: ${reason}`,
    )
    this.name = 'GitHubRepositoryError'
  }
}

/** The public counters of a repository, its stars for now. */
export async function fetchGitHubRepository(
  source: GitHubActivitySource,
  request: FetchReleases = fetch,
): Promise<RepositoryStats> {
  const endpoint = new URL(
    `/repos/${source.owner}/${source.repo}`,
    'https://api.github.com',
  )

  let response: Response
  try {
    response = await request(endpoint, {
      cache: 'no-store',
      headers: GITHUB_HEADERS,
    })
  } catch {
    throw new GitHubRepositoryError(source, 'network request failed')
  }

  if (!response.ok) {
    throw new GitHubRepositoryError(source, `HTTP ${response.status}`)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new GitHubRepositoryError(source, 'response is not valid JSON')
  }

  const parsed = githubRepositorySchema.safeParse(payload)
  if (!parsed.success) {
    throw new GitHubRepositoryError(
      source,
      'response does not carry a star count',
    )
  }

  return { stars: parsed.data.stargazers_count }
}

/** Page listing every release of a repository. */
export function getGitHubReleasesUrl(source: GitHubActivitySource): string {
  return `https://github.com/${source.owner}/${source.repo}/releases`
}

export async function fetchGitHubReleases(
  source: GitHubActivitySource,
  request: FetchReleases = fetch,
): Promise<DiscoveredActivityItem[]> {
  const endpoint = new URL(
    `/repos/${source.owner}/${source.repo}/releases`,
    'https://api.github.com',
  )
  endpoint.searchParams.set('per_page', '10')

  let response: Response
  try {
    response = await request(endpoint, {
      cache: 'no-store',
      headers: GITHUB_HEADERS,
    })
  } catch {
    throw new GitHubActivitySourceError(source, 'network request failed')
  }

  if (!response.ok) {
    throw new GitHubActivitySourceError(source, `HTTP ${response.status}`)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new GitHubActivitySourceError(source, 'response is not valid JSON')
  }

  const parsed = githubReleasesSchema.safeParse(payload)
  if (!parsed.success) {
    throw new GitHubActivitySourceError(
      source,
      'response does not match the expected release schema',
    )
  }

  return parsed.data
    .filter(
      (release) =>
        !release.draft && !release.prerelease && release.published_at !== null,
    )
    .map((release) => {
      const releaseName = release.name?.trim()
      const title =
        releaseName &&
        releaseName.localeCompare(release.tag_name, undefined, {
          sensitivity: 'accent',
        }) !== 0
          ? releaseName
          : undefined

      return {
        id: `github:${source.owner}/${source.repo}:${release.tag_name}`,
        source: 'github' as const,
        kind: 'release' as const,
        project: source.repo,
        ...(title ? { title } : {}),
        publishedAt: release.published_at!,
        url: release.html_url,
        version: release.tag_name,
      }
    })
}
