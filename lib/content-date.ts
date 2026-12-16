import { localeConfig, type Locale } from '@/lib/i18n'

/**
 * Formats a content date (`isoDateSchema`) or a release timestamp for display:
 * the one place the site writes a date. `timeZone: 'UTC'` because such a date
 * parses as UTC midnight: in a timezone behind UTC the label would otherwise
 * show the day before. Kept apart from `content-collection`, which reads files:
 * a client component can import this one.
 */
export function formatContentDate(
  date: string,
  locale: Locale,
  fields: Pick<Intl.DateTimeFormatOptions, 'day' | 'month' | 'year'>,
): string {
  return new Date(date).toLocaleDateString(localeConfig[locale].htmlLang, {
    ...fields,
    timeZone: 'UTC',
  })
}
