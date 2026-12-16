import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import type { RepositoryStats } from '../types.ts'

const repositoryStatsSchema = z
  .object({ stars: z.number().int().nonnegative() })
  .strict()

const repositoriesSchema = z.record(z.string().min(1), repositoryStatsSchema)

export const REPOSITORIES_PATH = join(
  process.cwd(),
  'features/activity/data/repositories.json',
)

export class RepositoryStatsError extends Error {
  constructor(path: string, reason: string) {
    super(`Unable to read repository counters at ${path}: ${reason}`)
    this.name = 'RepositoryStatsError'
  }
}

/**
 * Counters last read from each source repository, keyed by project. No file
 * yet means nothing was counted: the first sync writes it.
 */
export function readRepositoryStats(
  path = REPOSITORIES_PATH,
): Record<string, RepositoryStats> {
  let raw: string
  try {
    raw = readFileSync(path, 'utf8')
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return {}
    }
    const reason = error instanceof Error ? error.message : 'unknown error'
    throw new RepositoryStatsError(path, reason)
  }

  let payload: unknown
  try {
    payload = JSON.parse(raw)
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'unknown error'
    throw new RepositoryStatsError(path, reason)
  }

  const parsed = repositoriesSchema.safeParse(payload)
  if (!parsed.success) {
    throw new RepositoryStatsError(
      path,
      'file does not hold counters per project',
    )
  }

  return parsed.data
}

/** Sorted by project, so a run that counts nothing new rewrites the same bytes. */
export function writeRepositoryStats(
  stats: Readonly<Record<string, RepositoryStats>>,
  path = REPOSITORIES_PATH,
): void {
  const sorted = Object.fromEntries(
    Object.entries(stats).sort(([left], [right]) =>
      left.localeCompare(right, 'en'),
    ),
  )
  mkdirSync(dirname(path), { recursive: true })
  const temporaryPath = `${path}.${process.pid}.tmp`
  writeFileSync(temporaryPath, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8')
  renameSync(temporaryPath, path)
}
