'use client'

import type { Locale } from '@/lib/i18n'
import { formatMessage, getUiMessages, pluralize } from '@/lib/i18n-messages'
import { useReaderCount } from '@/lib/reader-counts'

type ReaderCountProps = {
  slug: string
  locale: Locale
}

/**
 * The reader count of an article, preceded by the separator of the meta line
 * it ends. Renders nothing, and so moves nothing, until the count is known.
 */
export function ReaderCount({ slug, locale }: ReaderCountProps) {
  const readers = useReaderCount(slug)
  if (readers === null) return null

  const messages = getUiMessages(locale).blog
  const label = formatMessage(
    pluralize(locale, readers, {
      one: messages.readersOne,
      other: messages.readersOther,
    }),
    { count: new Intl.NumberFormat(locale).format(readers) },
  )

  return <span data-reader-count>{` · ${label}`}</span>
}
