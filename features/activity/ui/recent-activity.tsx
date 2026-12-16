import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { ActivityEntry } from '@/features/activity/types'
import { ActivityTable } from '@/features/activity/ui/activity-table'
import { getUiMessages } from '@/lib/i18n-messages'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'

/** Layout classes of the surrounding section, tuned to the home grid. */
const HOME_LAYOUT_CLASSNAME = 'z-10 py-4 md:col-span-5'

type RecentActivityProps = {
  items: readonly ActivityEntry[]
  locale?: Locale
  /** Placement of the block in its host page. Defaults to the home grid. */
  className?: string
}

export function RecentActivity({
  items,
  locale = DEFAULT_LOCALE,
  className = HOME_LAYOUT_CLASSNAME,
}: RecentActivityProps) {
  if (items.length === 0) return null

  const messages = getUiMessages(locale).activity
  return (
    <section
      data-particle-muted
      aria-labelledby="recent-activity-title"
      className={className}
    >
      <header>
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="recent-activity-title"
            className="font-identity text-site-foreground/75 text-lg font-semibold tracking-widest [font-variant-caps:small-caps] sm:text-xl"
          >
            {messages.title}
          </h2>

          <Link
            href={localizePath('/activity', locale)}
            className="group/all-activity font-identity text-site-accent/75 hover:text-site-accent inline-flex shrink-0 items-center gap-1.5 text-sm font-medium transition-colors duration-300"
          >
            <span className="relative">
              {messages.allActivity}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/all-activity:w-full motion-reduce:transition-none"
              />
            </span>
            <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
          </Link>
        </div>
        <p className="text-site-foreground/40 mt-1 text-sm">
          {messages.subtitle}
        </p>
      </header>

      <ActivityTable
        items={items}
        label={messages.listLabel}
        locale={locale}
        className="mt-5"
      />
    </section>
  )
}
