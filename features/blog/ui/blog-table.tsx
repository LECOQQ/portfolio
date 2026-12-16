import Link from 'next/link'
import {
  INDEX_TABLE_CELL,
  INDEX_TABLE_HEADER_CELL,
  INDEX_TABLE_ROW,
  INDEX_TABLE_WRAPPER,
} from '@/components/index-table'
import type { BlogPost } from '@/features/blog/application/posts'
import { localizePath, type Locale } from '@/lib/i18n'
import { ReaderCount } from '@/features/blog/ui/reader-count'
import { getUiMessages } from '@/lib/i18n-messages'

type BlogTableProps = {
  posts: BlogPost[]
  locale: Locale
  /** Date, title and abstract only, as the feed page lists its articles. */
  compact?: boolean
}

const headerCellClassName = INDEX_TABLE_HEADER_CELL
/** The compact list gives a phone its whole width: the date moves above the title there. */
const compactDateCellClassName = `font-identity text-site-foreground/45 hidden px-4 py-3.5 align-top whitespace-nowrap [font-variant-caps:small-caps] sm:table-cell ${INDEX_TABLE_CELL}`
const metaCellClassName = `font-identity text-site-foreground/45 px-4 py-3.5 whitespace-nowrap [font-variant-caps:small-caps] ${INDEX_TABLE_CELL}`

export function BlogTable({ posts, locale, compact }: BlogTableProps) {
  const messages = getUiMessages(locale).blog

  return (
    <div data-particle-muted className={`mt-3 ${INDEX_TABLE_WRAPPER}`}>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{messages.catalogue}</caption>
        <thead
          className={`font-identity text-site-foreground/45 text-sm tracking-[0.08em] [font-variant-caps:small-caps] ${compact ? 'hidden sm:table-header-group' : ''}`.trim()}
        >
          <tr className="border-b border-white/12">
            <th
              scope="col"
              className={`${headerCellClassName} ${compact ? 'hidden sm:table-cell' : ''}`.trim()}
            >
              {messages.tableColumns.date}
            </th>
            <th
              scope="col"
              className={`${headerCellClassName} ${compact ? 'max-sm:pl-0' : ''}`.trim()}
            >
              {messages.tableColumns.title}
            </th>
            {compact ? null : (
              <>
                <th
                  scope="col"
                  className={`${headerCellClassName} hidden sm:table-cell`}
                >
                  {messages.tableColumns.type}
                </th>
                <th
                  scope="col"
                  className={`${headerCellClassName} hidden md:table-cell`}
                >
                  {messages.tableColumns.readingTime}
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr key={post.slug} className={INDEX_TABLE_ROW}>
              <td
                className={
                  compact ? compactDateCellClassName : metaCellClassName
                }
              >
                {post.publishedAtLabel}
              </td>
              <td
                className={`${INDEX_TABLE_CELL} ${compact ? 'rounded-xl px-3 py-3.5 align-top sm:rounded-l-none sm:px-4' : 'px-4 py-3.5 max-sm:rounded-r-xl max-sm:pr-3'}`}
              >
                {compact ? (
                  <p className="font-identity text-site-foreground/45 mb-1 text-sm [font-variant-caps:small-caps] sm:hidden">
                    {post.publishedAtLabel}
                  </p>
                ) : null}
                <Link
                  href={localizePath(`/blog/${post.slug}`, locale)}
                  className="font-identity text-site-foreground hover:text-site-accent focus-visible:ring-site-accent/40 rounded font-semibold transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
                >
                  {post.title}
                </Link>
                {compact ? (
                  <p className="text-site-foreground/55 mt-1 line-clamp-3 max-w-3xl leading-relaxed sm:line-clamp-none">
                    {post.description}
                  </p>
                ) : null}
              </td>
              {compact ? null : (
                <>
                  <td
                    className={`${metaCellClassName} text-site-label hidden sm:table-cell sm:max-md:rounded-r-xl sm:max-md:pr-3`}
                  >
                    {post.typeLabel}
                  </td>
                  <td className={`${metaCellClassName} hidden md:table-cell`}>
                    {post.readingTimeLabel}
                    <ReaderCount slug={post.slug} locale={locale} />
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
