'use client'

import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import type { FilterDropdownOption } from '@/components/filter-dropdown'
import { DEFAULT_LOCALE, labelled, type Locale } from '@/lib/i18n'
import type { DateSort } from '@/lib/index-filters'

export type { DateSort }

type SegmentedFilterProps = {
  label: string
  value: string
  options: FilterDropdownOption[]
  onChange: (_value: string) => void
}

/**
 * A few exclusive choices shown at once, as a segmented control: the current
 * one in full text, semibold and underlined like the current page of the
 * pagination, the others quieter. A named group of toggle buttons.
 */
export function SegmentedFilter({
  label,
  value,
  options,
  onChange,
}: SegmentedFilterProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-x-5 gap-y-1"
    >
      {options.map((option) => {
        const pressed = option.value === value

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(option.value)}
            className={`font-identity focus-visible:ring-site-accent/40 inline-grid cursor-pointer rounded py-1.5 text-sm transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none ${
              pressed
                ? 'text-site-foreground'
                : 'text-site-foreground/55 hover:text-site-foreground'
            }`}
          >
            <span
              className={`col-start-1 row-start-1 ${
                pressed
                  ? 'font-semibold underline decoration-2 underline-offset-[6px]'
                  : 'font-medium'
              }`}
            >
              {option.label}
            </span>
            {/* The semibold width, held from the start: choosing moves nothing. */}
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 font-semibold"
            >
              {option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

type SearchFieldProps = {
  label: string
  placeholder: string
  value: string
  onChange: (_value: string) => void
}

/**
 * A compact search field without a box: the search icon, the text on a
 * quiet bottom rule that takes the accent with the focus, and a field that
 * widens while it is in use.
 */
export function SearchField({
  label,
  placeholder,
  value,
  onChange,
}: SearchFieldProps) {
  return (
    <label className="focus-within:border-site-accent/60 flex h-9 min-w-0 flex-1 basis-full items-center gap-2 border-b border-white/12 transition-colors duration-300 sm:flex-none sm:basis-auto">
      <span className="sr-only">{label}</span>
      <Search
        aria-hidden="true"
        size={15}
        className="text-site-foreground/40 shrink-0"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        className="text-site-foreground placeholder:text-site-foreground/35 w-full min-w-0 bg-transparent text-sm outline-none motion-reduce:transition-none sm:w-44 sm:transition-[width] sm:duration-300 sm:not-placeholder-shown:w-60 sm:focus:w-60"
      />
    </label>
  )
}

type SortToggleProps = {
  label: string
  newest: string
  oldest: string
  locale?: Locale
  value: DateSort
  onChange: (_value: DateSort) => void
}

/** The two date orders as one text button: it shows the order in force. */
export function SortToggle({
  label,
  newest,
  oldest,
  locale = DEFAULT_LOCALE,
  value,
  onChange,
}: SortToggleProps) {
  const isNewest = value === 'newest'
  const current = isNewest ? newest : oldest
  const name = labelled(label, current, locale)
  const Icon = isNewest ? ArrowDown : ArrowUp

  return (
    <button
      type="button"
      onClick={() => onChange(isNewest ? 'oldest' : 'newest')}
      aria-label={name}
      title={name}
      className="font-identity text-site-foreground/70 hover:text-site-foreground focus-visible:ring-site-accent/40 inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
    >
      {current}
      <Icon aria-hidden="true" size={14} className="text-site-accent" />
    </button>
  )
}
