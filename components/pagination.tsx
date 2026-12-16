'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { FilterDropdown } from '@/components/filter-dropdown'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { formatMessage, getUiMessages } from '@/lib/i18n-messages'
import {
  PAGE_SIZES,
  pageLinks,
  parsePageSize,
  SMALLEST_PAGE_SIZE,
} from '@/lib/pagination'
import type { Pagination as PaginationState } from '@/lib/pagination-state'

/** What the bar needs from usePagination: everything but the items. */
export type PaginationView = Pick<
  PaginationState<unknown>,
  | 'page'
  | 'pageCount'
  | 'total'
  | 'from'
  | 'to'
  | 'pageSize'
  | 'goToPage'
  | 'hrefForPage'
  | 'setPageSize'
>

type PaginationProps = {
  pagination: PaginationView
  /** Plural noun of the items, as the index counts them (« articles »). */
  itemsLabel: string
  locale?: Locale
}

// Room for the fixed top bar when a new page brings the list back into view.
const TOP_BAR_OFFSET = 96

const stepClassName =
  'flex size-9 items-center justify-center rounded-xl text-site-foreground/55 transition-colors hover:bg-white/5 hover:text-site-accent focus-visible:ring-2 focus-visible:ring-site-accent/40 focus-visible:outline-none'

/**
 * The bar under an index: the pages in the middle when there are several,
 * the page size on the right, in the site's own dropdown. Each page is a
 * real link (open in a new tab, share); a plain click stays on the page and
 * changes the list.
 */
export function Pagination({
  pagination,
  itemsLabel,
  locale = DEFAULT_LOCALE,
}: PaginationProps) {
  const { page, pageCount, total, pageSize } = pagination
  const messages = getUiMessages(locale).common.pagination
  const sizeId = useId()
  const barRef = useRef<HTMLDivElement>(null)
  const sizeRef = useRef<HTMLDivElement>(null)
  const [sizeOpen, setSizeOpen] = useState(false)

  // The dropdown closes on a click elsewhere or on Escape, as a menu does.
  useEffect(() => {
    if (!sizeOpen) return

    const closeOutside = (event: PointerEvent) => {
      if (!sizeRef.current?.contains(event.target as Node)) setSizeOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSizeOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [sizeOpen])

  if (total <= SMALLEST_PAGE_SIZE) return null

  const follow = (event: MouseEvent<HTMLAnchorElement>, target: number) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    pagination.goToPage(target)

    // Back to the top of the list when it starts above the screen.
    const list = barRef.current?.closest('section')
    const top = list?.getBoundingClientRect().top ?? 0
    if (list && top < 0) {
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches
      window.scrollTo({
        top: window.scrollY + top - TOP_BAR_OFFSET,
        behavior: reduceMotion ? 'auto' : 'smooth',
      })
    }
  }

  return (
    <div
      ref={barRef}
      className="mt-8 flex flex-col items-center gap-4 sm:grid sm:grid-cols-[1fr_auto_1fr]"
    >
      {/* Empty first column: it keeps the pages centred on the list. */}
      <span aria-hidden="true" className="hidden sm:block" />

      {pageCount > 1 ? (
        <nav aria-label={messages.label}>
          <ul className="flex items-center gap-1">
            <li>
              {page > 1 ? (
                <a
                  href={pagination.hrefForPage(page - 1)}
                  aria-label={messages.previous}
                  onClick={(event) => follow(event, page - 1)}
                  className={stepClassName}
                >
                  <ChevronLeft aria-hidden="true" size={16} />
                </a>
              ) : (
                <span
                  aria-hidden="true"
                  className="text-site-foreground/20 flex size-9 items-center justify-center"
                >
                  <ChevronLeft size={16} />
                </span>
              )}
            </li>

            {pageLinks(page, pageCount).map((link, index) =>
              link === 'gap' ? (
                <li
                  key={`gap-${index}`}
                  aria-hidden="true"
                  className="text-site-foreground/35 w-6 text-center text-sm"
                >
                  …
                </li>
              ) : (
                <li key={link}>
                  <a
                    href={pagination.hrefForPage(link)}
                    aria-label={formatMessage(messages.page, { page: link })}
                    aria-current={link === page ? 'page' : undefined}
                    onClick={(event) => follow(event, link)}
                    className={`font-identity ${stepClassName} aria-[current=page]:text-site-foreground text-sm aria-[current=page]:font-semibold aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[6px] aria-[current=page]:hover:bg-transparent`}
                  >
                    {link}
                  </a>
                </li>
              ),
            )}

            <li>
              {page < pageCount ? (
                <a
                  href={pagination.hrefForPage(page + 1)}
                  aria-label={messages.next}
                  onClick={(event) => follow(event, page + 1)}
                  className={stepClassName}
                >
                  <ChevronRight aria-hidden="true" size={16} />
                </a>
              ) : (
                <span
                  aria-hidden="true"
                  className="text-site-foreground/20 flex size-9 items-center justify-center"
                >
                  <ChevronRight size={16} />
                </span>
              )}
            </li>
          </ul>
        </nav>
      ) : (
        <span aria-hidden="true" className="hidden sm:block" />
      )}

      <div
        ref={sizeRef}
        className="flex items-center gap-1.5 sm:justify-self-end"
      >
        {/* Seen label; the dropdown carries the full name for assistive tech. */}
        <span
          aria-hidden="true"
          className="font-identity text-site-foreground/50 text-sm tracking-[0.08em] [font-variant-caps:small-caps]"
        >
          {messages.pageSizeLabel}
        </span>
        <FilterDropdown
          id={sizeId}
          label={formatMessage(messages.pageSize, { items: itemsLabel })}
          value={String(pageSize)}
          options={PAGE_SIZES.map((size) => ({
            value: String(size),
            label: String(size),
          }))}
          open={sizeOpen}
          compact
          onToggle={() => setSizeOpen((open) => !open)}
          onChange={(value) => {
            setSizeOpen(false)
            pagination.setPageSize(parsePageSize(value))
          }}
        />
      </div>
    </div>
  )
}
