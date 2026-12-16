'use client'

import { SegmentedFilter } from '@/components/index-controls'
import { Pagination } from '@/components/pagination'
import type { ActivityEntry } from '@/features/activity/types'
import { ActivityTable } from '@/features/activity/ui/activity-table'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages, pluralize } from '@/lib/i18n-messages'
import { ALL_CHOICES, useChoiceParameter } from '@/lib/index-filters'
import { usePagination } from '@/lib/pagination-state'

const PROJECT_PARAMETER = 'project'

type ActivityLogProps = {
  items: readonly ActivityEntry[]
  locale?: Locale
}

/**
 * The journal of public releases, laid out as the other indexes: a filter by
 * project, the count, then one page of the table.
 */
export function ActivityLog({
  items,
  locale = DEFAULT_LOCALE,
}: ActivityLogProps) {
  const messages = getUiMessages(locale).activity
  const projectOptions = [
    { value: ALL_CHOICES, label: messages.allProjects },
    ...[...new Set(items.map((item) => item.project))].map((name) => ({
      value: name,
      label: name,
    })),
  ]
  const [project, setProject] = useChoiceParameter(
    PROJECT_PARAMETER,
    projectOptions.map((option) => option.value),
    ALL_CHOICES,
  )
  const shown = items.filter(
    (item) => project === ALL_CHOICES || item.project === project,
  )
  const pagination = usePagination(shown)

  if (items.length === 0) {
    return (
      <p className="text-site-foreground/50 text-sm">{messages.indexEmpty}</p>
    )
  }

  return (
    <>
      <search data-particle-muted className="mt-8">
        <SegmentedFilter
          label={messages.filterByProject}
          value={project}
          options={projectOptions}
          onChange={setProject}
        />
      </search>

      <p
        aria-live="polite"
        className="font-identity text-site-label mt-4 text-sm font-medium tracking-[0.08em] [font-variant-caps:small-caps]"
      >
        {`${shown.length} ${pluralize(locale, shown.length, {
          one: messages.countOne,
          other: messages.countOther,
        })}`}
      </p>

      <ActivityTable
        items={pagination.items}
        label={messages.catalogue}
        locale={locale}
      />

      <Pagination
        pagination={pagination}
        itemsLabel={messages.countOther}
        locale={locale}
      />
    </>
  )
}
