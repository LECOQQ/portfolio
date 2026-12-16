import { readRepositoryStats } from '@/features/activity/infrastructure/repositories'
import { memoizeContent } from '@/lib/content-collection'

const readStats = memoizeContent(
  (path?: string) => String(path),
  readRepositoryStats,
)

/**
 * Stars last counted on a project's repository by the weekly sync, read from
 * the stored counters: the build itself never calls a source (ADR-009).
 */
export function getRepositoryStars(
  project: string,
  path?: string,
): number | undefined {
  return readStats(path)[project]?.stars
}
