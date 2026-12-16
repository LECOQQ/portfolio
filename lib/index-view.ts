import { useSyncExternalStore } from 'react'

/**
 * How the blog and projects indexes lay out their entries. The choice is an
 * interface preference kept in the browser's local storage: no cookie, no
 * identifier, shared by both indexes and kept between visits.
 */
export const INDEX_VIEWS = ['cards', 'table'] as const
export type IndexView = (typeof INDEX_VIEWS)[number]
export const DEFAULT_INDEX_VIEW: IndexView = 'cards'
export const INDEX_VIEW_STORAGE_KEY = 'index-view'

export function parseIndexView(value: string | null): IndexView {
  return value === 'table' ? 'table' : DEFAULT_INDEX_VIEW
}

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  // A choice made in another tab reaches this one through `storage`: storage
  // works, so the choice kept in memory yields to it.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== INDEX_VIEW_STORAGE_KEY) return
    viewWithoutStorage = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

// The dev palette shows a layout on this page only, without changing the
// stored choice that other tabs and the next visit read.
let viewForReview: IndexView | null = null

/** Shows a layout on the current page, for the dev palette. */
export function showIndexViewForReview(view: IndexView) {
  viewForReview = view
  for (const listener of listeners) listener()
}

// The choice kept for this page when storage refuses the write (blocked, or
// full); unused while writes work, so that a choice made in another tab is
// never masked.
let viewWithoutStorage: IndexView | null = null

function readStoredView(): IndexView {
  if (viewForReview) return viewForReview
  if (viewWithoutStorage) return viewWithoutStorage
  try {
    return parseIndexView(window.localStorage.getItem(INDEX_VIEW_STORAGE_KEY))
  } catch {
    // Storage can be blocked (strict privacy settings).
    return DEFAULT_INDEX_VIEW
  }
}

// The static export always renders the cards; the stored choice applies once
// the page runs in the browser.
function readServerView(): IndexView {
  return DEFAULT_INDEX_VIEW
}

function setStoredIndexView(view: IndexView) {
  try {
    window.localStorage.setItem(INDEX_VIEW_STORAGE_KEY, view)
    viewWithoutStorage = null
  } catch {
    // Without storage the choice still applies to the current page.
    viewWithoutStorage = view
  }
  for (const listener of listeners) listener()
}

export function useIndexView(): [IndexView, (_view: IndexView) => void] {
  const view = useSyncExternalStore(subscribe, readStoredView, readServerView)

  return [view, setStoredIndexView]
}
