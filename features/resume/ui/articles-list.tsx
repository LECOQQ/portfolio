'use client'

import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import {
  INDEX_TABLE_CELL,
  INDEX_TABLE_HEADER_CELL,
  INDEX_TABLE_ROW,
  INDEX_TABLE_WRAPPER,
} from '@/components/index-table'
import {
  SegmentedFilter,
  SortToggle,
  type DateSort,
} from '@/components/index-controls'
import { publications } from '@/features/resume/application/publications'
import { type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const ALL_CONFERENCES = 'all'

const headerCellClassName = INDEX_TABLE_HEADER_CELL

type ArticlesListProps = {
  locale: Locale
}

/**
 * The papers with the bar of the other index pages: a filter by conference
 * on the left, the date order on the right, then one row per paper, the year
 * in its own column and the title leading.
 */
export function ArticlesList({ locale }: ArticlesListProps) {
  const messages = getUiMessages(locale).articles
  const aboutMessages = getUiMessages(locale).about
  const [conference, setConference] = useState(ALL_CONFERENCES)
  const [sort, setSort] = useState<DateSort>('newest')

  const conferenceOptions = [
    { value: ALL_CONFERENCES, label: messages.allConferences },
    ...[...new Set(publications.map((entry) => entry.conferenceAbbr))].map(
      (abbr) => ({ value: abbr, label: abbr }),
    ),
  ]
  const shown = publications
    .filter(
      (entry) =>
        conference === ALL_CONFERENCES || entry.conferenceAbbr === conference,
    )
    .toSorted((first, second) =>
      sort === 'newest' ? second.year - first.year : first.year - second.year,
    )

  return (
    <section aria-label={messages.title} className="mt-10">
      <search
        data-particle-muted
        className="flex flex-wrap items-center gap-x-8 gap-y-4"
      >
        <SegmentedFilter
          label={messages.filterByConference}
          value={conference}
          options={conferenceOptions}
          onChange={setConference}
        />
        <div className="ml-auto">
          <SortToggle
            label={messages.sortByYear}
            newest={messages.newest}
            oldest={messages.oldest}
            locale={locale}
            value={sort}
            onChange={setSort}
          />
        </div>
      </search>

      <div data-particle-muted className={`mt-6 ${INDEX_TABLE_WRAPPER}`}>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{messages.title}</caption>
          <thead className="font-identity text-site-foreground/45 hidden text-sm tracking-[0.08em] [font-variant-caps:small-caps] sm:table-header-group">
            <tr className="border-b border-white/12">
              <th scope="col" className={headerCellClassName}>
                {messages.yearColumn}
              </th>
              <th scope="col" className={headerCellClassName}>
                {messages.paperColumn}
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((publication) => (
              <tr key={publication.id} className={INDEX_TABLE_ROW}>
                <td
                  className={`font-identity text-site-foreground/45 hidden px-4 py-4 align-top whitespace-nowrap tabular-nums sm:table-cell ${INDEX_TABLE_CELL}`}
                >
                  {publication.year}
                </td>
                <td
                  className={`rounded-xl px-3 py-4 align-top sm:rounded-l-none sm:px-4 ${INDEX_TABLE_CELL}`}
                >
                  <p className="font-identity text-site-foreground/45 mb-1 text-sm tabular-nums sm:hidden">
                    {publication.year}
                  </p>
                  <p className="font-identity text-site-foreground max-w-3xl text-base leading-snug font-semibold text-pretty">
                    {publication.title}
                  </p>
                  <p className="text-site-foreground/50 mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[0.8125rem]">
                    {publication.conference} ({publication.conferenceAbbr})
                    {publication.resource ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <a
                          href={publication.resource.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-site-accent/75 hover:text-site-accent focus-visible:ring-site-accent/40 inline-flex items-center gap-1 rounded transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none"
                        >
                          {publication.resource.kind === 'article'
                            ? aboutMessages.readArticle
                            : aboutMessages.viewAbstract}
                          <ArrowUpRight
                            aria-hidden="true"
                            size={13}
                            strokeWidth={1.75}
                          />
                        </a>
                      </>
                    ) : null}
                    {publication.pdf ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <a
                          href={publication.pdf}
                          target="_blank"
                          rel="noreferrer"
                          className="text-site-accent/75 hover:text-site-accent focus-visible:ring-site-accent/40 inline-flex items-center gap-1 rounded transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none"
                        >
                          {messages.pdf}
                          <ArrowUpRight
                            aria-hidden="true"
                            size={13}
                            strokeWidth={1.75}
                          />
                        </a>
                      </>
                    ) : null}
                  </p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
