import { readLocalizedContentEntry } from '@/lib/content-collection'
import { formatContentDate } from '@/lib/content-date'
import {
  legalFrontmatterSchema,
  parseFrontmatter,
} from '@/lib/content-frontmatter'
import { estimateReadingTime } from '@/lib/reading-time'
import { DEFAULT_LOCALE, labelled, type Locale } from '@/lib/i18n'

const CONTENT_PATH = 'content/legal'

const UPDATED_AT_LABELS: Record<Locale, string> = {
  'fr-FR': 'Dernière mise à jour',
  'en-US': 'Last updated',
}

export type LegalDocument = {
  title: string
  description: string
  metaDescription?: string | undefined
  /**
   * Ready-to-render meta line, e.g. `Last updated: July 4, 2026 · 3 min read`.
   */
  meta: string
  /** Locales this document is written in. Always contains `DEFAULT_LOCALE`. */
  translatedLocales: Locale[]
  /** Locale the returned fields are written in. */
  contentLocale: Locale
  /** Basename (without extension) of the MDX file to render. */
  contentBasename: string
}

/**
 * Reads a `content/legal/*.mdx` document in `locale`, falling back to the
 * canonical locale when no translation exists (see ADR-011).
 */
export function getLegalDocument(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): LegalDocument | undefined {
  const entry = readLocalizedContentEntry(CONTENT_PATH, slug, locale)

  if (!entry) return undefined

  const frontmatter = parseFrontmatter(
    legalFrontmatterSchema,
    entry.rawFrontmatter,
    entry.sourcePath,
  )
  const updatedAtLabel = formatContentDate(
    frontmatter.updatedAt,
    entry.contentLocale,
    { day: 'numeric', month: 'long', year: 'numeric' },
  )
  const readingTime = estimateReadingTime(
    entry.source,
    undefined,
    entry.contentLocale,
  )

  return {
    title: frontmatter.title,
    description: frontmatter.description,
    metaDescription: frontmatter.metaDescription,
    meta: `${labelled(UPDATED_AT_LABELS[entry.contentLocale], updatedAtLabel, entry.contentLocale)} · ${readingTime.label}`,
    translatedLocales: entry.translatedLocales,
    contentLocale: entry.contentLocale,
    contentBasename: entry.contentBasename,
  }
}
