import { ArrowUpRight } from 'lucide-react'
import {
  INDEX_TABLE_CELL,
  INDEX_TABLE_HEADER_CELL,
  INDEX_TABLE_ROW,
  INDEX_TABLE_WRAPPER,
} from '@/components/index-table'
import type { ActivityEntry } from '@/features/activity/types'
import { formatContentDate } from '@/lib/content-date'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages, pluralize } from '@/lib/i18n-messages'

const DATE_FORMAT = {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
} as const satisfies Intl.DateTimeFormatOptions

const headerCellClassName = INDEX_TABLE_HEADER_CELL
/** A phone gives the release its whole width: these cells fold above it. */
const sideCellClassName = `font-identity hidden px-4 py-3.5 align-top whitespace-nowrap sm:table-cell ${INDEX_TABLE_CELL}`
const metaCellClassName = `${sideCellClassName} text-site-foreground/45 [font-variant-caps:small-caps]`

/**
 * Release names often lead with an emoji, and upstream names may repeat the
 * version the row already shows: both read as noise in a title.
 */
export function getDisplayTitle(title: string | undefined) {
  const displayTitle = title
    ?.replace(
      /[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u200D]/gu,
      '',
    )
    .replace(/^\s*v?\d+\.\d+\.\d+\s*-\s*/, '')
    .replace(/\s+-\s+/g, ' - ')
    .replace(/\s{2,}/g, ' ')
    .trim()

  return displayTitle || undefined
}

type ActivityTableProps = {
  items: readonly ActivityEntry[]
  label: string
  locale?: Locale
  className?: string
}

/**
 * Public releases in the table of the other indexes: the date, what came out
 * with its sentence, then the project and the version. Each title links out
 * to its notes upstream. Shared by the journal and the excerpts of the home
 * and projects pages, so they never drift apart.
 */
export function ActivityTable({
  items,
  label,
  locale = DEFAULT_LOCALE,
  className = 'mt-3',
}: ActivityTableProps) {
  const messages = getUiMessages(locale).activity

  return (
    <div data-particle-muted className={`${className} ${INDEX_TABLE_WRAPPER}`}>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{label}</caption>
        <thead className="font-identity text-site-foreground/45 hidden text-sm tracking-[0.08em] [font-variant-caps:small-caps] sm:table-header-group">
          <tr className="border-b border-white/12">
            <th scope="col" className={headerCellClassName}>
              {messages.tableColumns.date}
            </th>
            <th scope="col" className={`${headerCellClassName} w-full`}>
              {messages.tableColumns.release}
            </th>
            <th scope="col" className={headerCellClassName}>
              {messages.tableColumns.project}
            </th>
            <th scope="col" className={headerCellClassName}>
              {messages.tableColumns.version}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const date = formatContentDate(
              item.publishedAt,
              locale,
              DATE_FORMAT,
            )
            const patchCount = item.patches?.length ?? 0
            const patches =
              patchCount > 0
                ? `+ ${patchCount} ${pluralize(locale, patchCount, {
                    one: messages.patchOne,
                    other: messages.patchOther,
                  })}`
                : undefined
            const displayTitle = getDisplayTitle(item.title)
            // Without a name of its own, the release is titled by its project
            // and version.
            const title =
              displayTitle ??
              [item.project, item.version].filter(Boolean).join(' ')

            return (
              <tr key={item.id} className={INDEX_TABLE_ROW}>
                <td className={metaCellClassName}>
                  <time dateTime={item.publishedAt}>{date}</time>
                </td>
                <td
                  className={`rounded-xl px-3 py-3.5 align-top sm:rounded-none sm:px-4 ${INDEX_TABLE_CELL}`}
                >
                  <p className="font-identity text-site-foreground/45 mb-1 text-sm [font-variant-caps:small-caps] sm:hidden">
                    {[date, item.project, item.version, patches]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group/activity font-identity text-site-foreground hover:text-site-accent focus-visible:ring-site-accent/40 inline-flex items-center gap-1.5 rounded font-semibold transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
                    data-umami-event="activity-item-click"
                    data-umami-event-source={item.source}
                    data-umami-event-kind={item.kind}
                    data-umami-event-project={item.project}
                  >
                    {title}
                    <ArrowUpRight
                      aria-hidden="true"
                      size={14}
                      strokeWidth={1.75}
                      className="text-site-accent/70 transition-transform duration-200 group-hover/activity:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </a>
                  {item.description ? (
                    <p className="text-site-foreground/55 mt-1 max-w-3xl leading-relaxed text-pretty">
                      {item.description}
                    </p>
                  ) : null}
                </td>
                {/* A project keeps the case of its name. */}
                <td className={`${sideCellClassName} text-site-label`}>
                  {item.project}
                </td>
                <td className={metaCellClassName}>
                  {item.version}
                  {patches ? (
                    <span className="text-site-foreground/40 mt-0.5 block text-xs [font-variant-caps:normal]">
                      {patches}
                    </span>
                  ) : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
