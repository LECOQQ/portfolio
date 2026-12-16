import { useSyncExternalStore } from 'react'
import { z } from 'zod'

// The Content-Security-Policy forbids eval: zod would probe `new Function`
// before its first parse, and the browser would report a violation.
z.config({ jitless: true })

/**
 * Reader counts of the articles, published as a static file that an hourly
 * job refreshes outside the image (ADR-014). The browser reads it once per
 * page load; a missing, unreachable or malformed file means no count at all.
 */
export const READER_COUNTS_URL = '/stats/readers.json'

export type ReaderCounts = Readonly<Record<string, number>>

const NO_COUNTS: ReaderCounts = {}

const readerCountsSchema = z.object({
  readers: z.record(z.string(), z.number().int().nonnegative()),
})

export function parseReaderCounts(value: unknown): ReaderCounts {
  const parsed = readerCountsSchema.safeParse(value)
  return parsed.success ? parsed.data.readers : NO_COUNTS
}

let counts: ReaderCounts = NO_COUNTS
let requested = false
const listeners = new Set<() => void>()

async function loadReaderCounts() {
  try {
    const response = await fetch(READER_COUNTS_URL)
    if (!response.ok) return
    counts = parseReaderCounts(await response.json())
  } catch {
    // No file, no network or invalid JSON: the pages simply show no count.
    return
  }
  for (const listener of listeners) listener()
}

// The first component that mounts starts the single read of the page.
function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!requested) {
    requested = true
    void loadReaderCounts()
  }
  return () => {
    listeners.delete(listener)
  }
}

function readCounts(): ReaderCounts {
  return counts
}

// The static export never carries a count: it appears once the page runs.
function readServerCounts(): ReaderCounts {
  return NO_COUNTS
}

/** The number of readers of an article, or null while there is nothing to show. */
export function useReaderCount(slug: string): number | null {
  const all = useSyncExternalStore(subscribe, readCounts, readServerCounts)
  return all[slug] ?? null
}
