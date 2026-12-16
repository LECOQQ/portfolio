import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import type { StoredActivityItem } from '../types.ts'

/** At least the canonical locale, so a stored text always resolves. */
const localizedTextSchema = z
  .object({
    'fr-FR': z.string().min(1),
    'en-US': z.string().min(1).optional(),
  })
  .strict()

const activityItemSchema = z.object({
  id: z.string().min(1),
  source: z.literal('github'),
  kind: z.literal('release'),
  project: z.string().min(1),
  title: localizedTextSchema.optional(),
  description: localizedTextSchema.optional(),
  publishedAt: z.iso.datetime(),
  url: z.url(),
  version: z.string().min(1).optional(),
  image: z.string().min(1).optional(),
})

const activityHistorySchema = z.array(activityItemSchema)

export const ACTIVITY_HISTORY_PATH = join(
  process.cwd(),
  'features/activity/data/activity.json',
)

export class ActivityHistoryError extends Error {
  constructor(path: string, reason: string) {
    super(`Unable to read activity history at ${path}: ${reason}`)
    this.name = 'ActivityHistoryError'
  }
}

export function readActivityHistory(
  path = ACTIVITY_HISTORY_PATH,
): StoredActivityItem[] {
  let payload: unknown

  try {
    payload = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'unknown error'
    throw new ActivityHistoryError(path, reason)
  }

  const parsed = activityHistorySchema.safeParse(payload)
  if (!parsed.success) {
    throw new ActivityHistoryError(
      path,
      'file does not contain normalized activity entries',
    )
  }

  return parsed.data as StoredActivityItem[]
}

export function writeActivityHistory(
  items: readonly StoredActivityItem[],
  path = ACTIVITY_HISTORY_PATH,
): void {
  mkdirSync(dirname(path), { recursive: true })
  const temporaryPath = `${path}.${process.pid}.tmp`
  writeFileSync(temporaryPath, `${JSON.stringify(items, null, 2)}\n`, 'utf8')
  renameSync(temporaryPath, path)
}
