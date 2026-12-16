import { DEFAULT_LOCALE, type Locale } from '../../../lib/i18n.ts'
import type {
  ActivityEntry,
  ActivityItem,
  ActivitySource,
  DiscoveredActivityItem,
  LocalizedText,
  StoredActivityItem,
} from '../types.ts'

export type ActivitySourceLoader = (
  _source: ActivitySource,
) => Promise<readonly DiscoveredActivityItem[]>

export type ActivitySourceFailure = {
  source: ActivitySource
  error: unknown
}

export type ActivityDiscovery = {
  items: DiscoveredActivityItem[]
  failures: ActivitySourceFailure[]
}

export function selectRecentActivity<
  Item extends { id: string; publishedAt: string },
>(items: readonly Item[], limit = 3): Item[] {
  const safeLimit = Math.max(0, Math.trunc(limit))

  return items
    .filter((item) => Number.isFinite(Date.parse(item.publishedAt)))
    .slice()
    .sort((left, right) => {
      const dateDifference =
        Date.parse(right.publishedAt) - Date.parse(left.publishedAt)

      return dateDifference || left.id.localeCompare(right.id)
    })
    .slice(0, safeLimit)
}

const SEMANTIC_VERSION = /^v?(\d+)\.(\d+)\.(\d+)$/

/** Orders two semantic versions; anything else compares as equal. */
function compareVersions(left?: string, right?: string): number {
  const a = SEMANTIC_VERSION.exec(left ?? '')
  const b = SEMANTIC_VERSION.exec(right ?? '')
  if (!a || !b) return 0

  for (const index of [1, 2, 3]) {
    const difference = Number(a[index]) - Number(b[index])
    if (difference !== 0) return difference
  }
  return 0
}

/**
 * Folds each patch release (x.y.z with z > 0) under the release that opened
 * its minor version, so the journal lists what changed rather than every tag.
 * A patch whose minor release is unknown opens the row itself. Entries come
 * back newest first, each at the date of the release that opened it.
 */
export function foldPatchReleases(
  items: readonly ActivityItem[],
): ActivityEntry[] {
  const rows = new Map<string, ActivityItem[]>()
  const entries: { item: ActivityItem; patches: ActivityItem[] }[] = []

  // Oldest first, so a minor release is met before its patches, even when
  // both carry the same date.
  const chronological = items
    .filter((item) => Number.isFinite(Date.parse(item.publishedAt)))
    .toSorted(
      (left, right) =>
        Date.parse(left.publishedAt) - Date.parse(right.publishedAt) ||
        compareVersions(left.version, right.version) ||
        left.id.localeCompare(right.id),
    )

  for (const item of chronological) {
    const version =
      item.kind === 'release' ? SEMANTIC_VERSION.exec(item.version ?? '') : null
    const key = version ? `${item.project}@${version[1]}.${version[2]}` : null
    const patches = key ? rows.get(key) : undefined

    if (version && version[3] !== '0' && patches) {
      patches.push(item)
      continue
    }

    const entry = { item, patches: [] as ActivityItem[] }
    if (key) rows.set(key, entry.patches)
    entries.push(entry)
  }

  return entries
    .reverse()
    .map(({ item, patches }) =>
      patches.length > 0 ? { ...item, patches } : { ...item },
    )
}

function definedEntries<Item extends object>(item: Item): Partial<Item> {
  return Object.fromEntries(
    Object.entries(item).filter(([, value]) => value !== undefined),
  ) as Partial<Item>
}

/**
 * Resolves an authored text for `locale`, falling back to the canonical
 * locale when no translation was written for it.
 */
export function resolveLocalizedText(
  text: LocalizedText | undefined,
  locale: Locale,
): string | undefined {
  return text?.[locale] ?? text?.[DEFAULT_LOCALE]
}

export function resolveActivityItem(
  item: StoredActivityItem,
  locale: Locale = DEFAULT_LOCALE,
): ActivityItem {
  const title = resolveLocalizedText(item.title, locale)
  const description = resolveLocalizedText(item.description, locale)

  const { title: _title, description: _description, ...facts } = item

  return {
    ...facts,
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
  }
}

/**
 * A discovered entry only ever seeds a brand new record: its upstream release
 * name lands in the canonical locale, where it can then be rewritten and
 * translated by hand.
 */
function toStoredItem(item: DiscoveredActivityItem): StoredActivityItem {
  const { title, ...facts } = item

  return title ? { ...facts, title: { [DEFAULT_LOCALE]: title } } : facts
}

/** Objective remote fields, i.e. everything an author never rewrites. */
function objectiveFields(
  item: DiscoveredActivityItem,
): Partial<StoredActivityItem> {
  const { title: _title, ...facts } = item

  return definedEntries(facts)
}

/**
 * Merge discovered activity into the canonical local history. Objective remote
 * fields update an existing item only when defined, while the manually written
 * title and description remain exclusively local. Missing remote items never
 * remove local history.
 */
export function mergeActivityItems(
  localItems: readonly StoredActivityItem[],
  discoveredItems: readonly DiscoveredActivityItem[],
): StoredActivityItem[] {
  const itemsById = new Map<string, StoredActivityItem>()

  for (const item of localItems) {
    const existing = itemsById.get(item.id)
    itemsById.set(
      item.id,
      existing ? { ...existing, ...definedEntries(item) } : item,
    )
  }

  for (const item of discoveredItems) {
    const existing = itemsById.get(item.id)
    itemsById.set(
      item.id,
      existing ? { ...existing, ...objectiveFields(item) } : toStoredItem(item),
    )
  }

  return selectRecentActivity([...itemsById.values()], Number.MAX_SAFE_INTEGER)
}

export async function discoverActivitySources(
  sources: readonly ActivitySource[],
  loadSource: ActivitySourceLoader,
): Promise<ActivityDiscovery> {
  const results = await Promise.allSettled(sources.map(loadSource))
  const items: DiscoveredActivityItem[] = []
  const failures: ActivitySourceFailure[] = []

  results.forEach((result, index) => {
    const source = sources[index]
    if (!source) return

    if (result.status === 'fulfilled') {
      items.push(...result.value)
    } else {
      failures.push({ source, error: result.reason })
    }
  })

  return { items, failures }
}
