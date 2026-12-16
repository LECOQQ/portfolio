import { splitFrontmatter } from '@/lib/content-frontmatter'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

const DEFAULT_WORDS_PER_MINUTE = 220

const READING_TIME_LABELS: Record<
  Locale,
  { underAMinute: string; minutesSuffix: string }
> = {
  'fr-FR': {
    underAMinute: 'Moins d’une minute de lecture',
    minutesSuffix: 'min de lecture',
  },
  'en-US': {
    underAMinute: 'Less than a minute read',
    minutesSuffix: 'min read',
  },
}

export type ReadingTime = {
  wordCount: number
  minutes: number
  label: string
}

/**
 * Estimates editorial reading time from a Markdown or MDX source. Only
 * `label` is locale-dependent: the word count and minutes are computed the
 * same way for every locale.
 */
export function estimateReadingTime(
  source: string,
  wordsPerMinute = DEFAULT_WORDS_PER_MINUTE,
  locale: Locale = DEFAULT_LOCALE,
): ReadingTime {
  if (!Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    throw new Error(
      'Reading speed must be a positive number of words per minute.',
    )
  }

  const readableText = splitFrontmatter(source)
    .body.replace(/```[\s\S]*?```/gu, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/gu, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1')
    .replace(/<[^>]+>/gu, ' ')
  const wordCount =
    readableText.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’.-]*/gu)?.length ?? 0
  const exactMinutes = wordCount / wordsPerMinute
  const minutes = Math.max(1, Math.ceil(exactMinutes))

  const labels = READING_TIME_LABELS[locale]

  return {
    wordCount,
    minutes,
    label:
      exactMinutes < 1
        ? labels.underAMinute
        : `${minutes} ${labels.minutesSuffix}`,
  }
}
