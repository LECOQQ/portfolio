/**
 * Pagination of the indexes: which slice of a list a page shows. Pure, so
 * that its bounds are tested without a browser; the state (the page in the
 * address, the size in the browser) lives in lib/pagination-state.ts.
 */
export const PAGE_SIZES = [6, 12, 24] as const
export type PageSize = (typeof PAGE_SIZES)[number]
export const DEFAULT_PAGE_SIZE: PageSize = 12

/**
 * Up to this many items, no page size changes what is shown: the bar stays
 * hidden rather than offer a choice that does nothing.
 */
export const SMALLEST_PAGE_SIZE: PageSize = PAGE_SIZES[0]

export function parsePageSize(value: string | null): PageSize {
  const size = Number(value)
  return PAGE_SIZES.find((candidate) => candidate === size) ?? DEFAULT_PAGE_SIZE
}

/** A page number read from the address: a whole number from 1, else 1. */
export function parsePage(value: string | null): number {
  if (!value || !/^\d+$/.test(value)) return 1
  return Math.max(1, Number.parseInt(value, 10))
}

export type PageSlice<T> = {
  items: T[]
  /** The page shown: the one asked for, brought back within the pages. */
  page: number
  pageCount: number
  /** Positions, from 1, of the first and last items shown; 0 when empty. */
  from: number
  to: number
  total: number
}

export function paginate<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number,
): PageSlice<T> {
  const total = items.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(Math.max(1, Math.trunc(requestedPage)), pageCount)
  const start = (page - 1) * pageSize
  const pageItems = items.slice(start, start + pageSize)

  return {
    items: pageItems,
    page,
    pageCount,
    from: pageItems.length > 0 ? start + 1 : 0,
    to: start + pageItems.length,
    total,
  }
}

export type PageLink = number | 'gap'

/**
 * The page links of a bar, seven entries at most: the first and the last
 * pages, the current one and its neighbours, and a gap for the pages left
 * out, so that the bar keeps its width from the first page to the last.
 */
export function pageLinks(page: number, pageCount: number): PageLink[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }

  const shown = new Set([1, pageCount, page - 1, page, page + 1])
  if (page <= 4) for (let near = 2; near <= 5; near += 1) shown.add(near)
  if (page >= pageCount - 3) {
    for (let near = pageCount - 4; near < pageCount; near += 1) shown.add(near)
  }
  const pages = [...shown]
    .filter((candidate) => candidate >= 1 && candidate <= pageCount)
    .sort((first, second) => first - second)

  return pages.flatMap((current, index): PageLink[] => {
    const previous = pages[index - 1]
    return previous !== undefined && current - previous > 1
      ? ['gap', current]
      : [current]
  })
}
