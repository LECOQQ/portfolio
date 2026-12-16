import { activitySources } from '../features/activity/config.ts'
import { syncActivityHistory } from '../features/activity/sync.ts'

function sourceLabel(source: { type: string; owner?: string; repo?: string }) {
  return source.type === 'github'
    ? `GitHub ${source.owner}/${source.repo}`
    : source.type
}

try {
  const result = await syncActivityHistory()

  for (const failure of result.failures) {
    const reason =
      failure.error instanceof Error
        ? failure.error.message
        : 'unknown source error'
    console.warn(
      `[activity] ${sourceLabel(failure.source)} is unavailable; local history was preserved. ${reason}`,
    )
  }

  for (const failure of result.counterFailures) {
    const reason =
      failure.error instanceof Error
        ? failure.error.message
        : 'unknown source error'
    console.warn(
      `[activity] Stars of ${sourceLabel(failure.source)} are unavailable; the stored count was kept. ${reason}`,
    )
  }

  console.info(
    `[activity] Sync complete: ${result.items.length} stored item(s), ${result.discoveredCount} discovered item(s), ${result.failures.length} unavailable source(s), ${Object.keys(result.repositories).length} star count(s).`,
  )

  // A source down keeps the local history; every source down at once means
  // the sync learnt nothing, which a scheduled run must not report as a calm
  // week.
  if (result.failures.length === activitySources.length) {
    console.error('[activity] Every source is unavailable.')
    process.exitCode = 1
  }
} catch (error) {
  const reason = error instanceof Error ? error.message : 'unknown error'
  console.error(`[activity] Sync failed: ${reason}`)
  process.exitCode = 1
}
