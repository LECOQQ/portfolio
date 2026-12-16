import { useEffect, useSyncExternalStore } from 'react'
import {
  DEFAULT_PAGE_SIZE,
  type PageSize,
  type PageSlice,
  paginate,
  parsePage,
  parsePageSize,
} from '@/lib/pagination'

/**
 * The page size is an interface preference kept in the browser's local
 * storage, shared by every index like the cards or table choice
 * (lib/index-view.ts): no cookie, no identifier.
 */
export const PAGE_SIZE_STORAGE_KEY = 'index-page-size'

/**
 * The page lives in the address, so that a link to it can be shared and the
 * browser's Back button returns to the previous page. One paginated list per
 * page, then: two would share the parameter.
 */
export const PAGE_PARAMETER = 'page'

const listeners = new Set<() => void>()

/** Tells the components that read the address or the stored size to re-read them. */
export function notify() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // A size chosen in another tab, or Back and Forward, reach this page here.
  // Storage works then, so a size kept in memory yields to the stored one.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== PAGE_SIZE_STORAGE_KEY) return
    sizeWithoutStorage = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener('popstate', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('popstate', listener)
  }
}

function readSearch(): string {
  return window.location.search
}

// The size kept for this page when storage refuses the write (blocked, or
// full); unused while writes work, so that a size chosen in another tab is
// never masked.
let sizeWithoutStorage: PageSize | null = null

function readStoredPageSize(): PageSize {
  if (sizeWithoutStorage) return sizeWithoutStorage
  try {
    return parsePageSize(window.localStorage.getItem(PAGE_SIZE_STORAGE_KEY))
  } catch {
    // Storage can be blocked (strict privacy settings).
    return DEFAULT_PAGE_SIZE
  }
}

// The static export renders the unfiltered first page at the default size;
// the address and the stored size apply once the page runs in the browser.
function readServerSearch(): string {
  return ''
}

function readServerPageSize(): PageSize {
  return DEFAULT_PAGE_SIZE
}

/**
 * Sets (or, with `null`, removes) parameters of the address in one step, as a
 * new history entry or in place, and tells the pages that read it.
 */
export function writeUrlParameters(
  changes: Record<string, string | null>,
  history: 'push' | 'replace',
) {
  const url = new URL(window.location.href)
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) url.searchParams.delete(name)
    else url.searchParams.set(name, value)
  }
  if (url.href === window.location.href) return

  if (history === 'push') window.history.pushState(null, '', url)
  else window.history.replaceState(null, '', url)
  notify()
}

/** The raw query string of the address, `''` in the static export. */
export function useUrlSearch(): string {
  return useSyncExternalStore(subscribe, readSearch, readServerSearch)
}

function writePage(page: number, history: 'push' | 'replace') {
  writeUrlParameters(
    { [PAGE_PARAMETER]: page > 1 ? String(page) : null },
    history,
  )
}

export type Pagination<T> = PageSlice<T> & {
  pageSize: PageSize
  /** Opens a page as a new history entry, so that Back returns to this one. */
  goToPage: (_page: number) => void
  setPageSize: (_size: PageSize) => void
  /** The address of a page, the other parameters of the address kept. */
  hrefForPage: (_page: number) => string
}

export function usePagination<T>(items: readonly T[]): Pagination<T> {
  const search = useUrlSearch()
  const requestedPage = parsePage(
    new URLSearchParams(search).get(PAGE_PARAMETER),
  )
  const pageSize = useSyncExternalStore(
    subscribe,
    readStoredPageSize,
    readServerPageSize,
  )
  const slice = paginate(items, requestedPage, pageSize)

  // A page past the end (an old link, a shorter list) shows the last page;
  // the address follows, without a history entry. An empty list leaves the
  // address alone: it has no page to point at.
  useEffect(() => {
    if (slice.total > 0 && requestedPage !== slice.page) {
      writePage(slice.page, 'replace')
    }
  }, [requestedPage, slice.page, slice.total])

  return {
    ...slice,
    pageSize,
    goToPage: (page) => writePage(page, 'push'),
    hrefForPage: (page) => {
      const parameters = new URLSearchParams(search)
      parameters.set(PAGE_PARAMETER, String(page))
      return `?${parameters}`
    },
    setPageSize: (size) => {
      try {
        window.localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(size))
        sizeWithoutStorage = null
      } catch {
        // Without storage the size still applies to the current page.
        sizeWithoutStorage = size
      }
      writePage(1, 'replace')
      notify()
    },
  }
}
