import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import { SLUG_PATTERN, splitFrontmatter } from '@/lib/content-frontmatter'
import {
  DEFAULT_LOCALE,
  localizeContentBasename,
  parseContentBasename,
  type Locale,
} from '@/lib/i18n'

const contentCaches = new Set<Map<string, unknown>>()

/**
 * Memoizes a content loader for the life of the process, so a build reads and
 * parses each collection once instead of once per page. Not under `next dev`,
 * where the content is edited while the server runs: there every call reads
 * the files again. The key is completed with the working directory the paths
 * resolve against, and a loader that throws caches nothing.
 */
export function memoizeContent<Args extends unknown[], Result>(
  keyOf: (..._args: Args) => string,
  load: (..._args: Args) => Result,
): (..._args: Args) => Result {
  const cache = new Map<string, Result>()
  contentCaches.add(cache)

  return (...args) => {
    if (process.env.NODE_ENV === 'development') return load(...args)

    const key = `${process.cwd()}\0${keyOf(...args)}`
    if (!cache.has(key)) cache.set(key, load(...args))

    return cache.get(key) as Result
  }
}

/** Forgets everything the memoized loaders hold: the next call reads again. */
export function resetContentCaches(): void {
  for (const cache of contentCaches) cache.clear()
}

/**
 * One document of a content collection, already resolved to the locale it
 * should be rendered in (see ADR-011). Parsing the frontmatter is left to the
 * caller: each collection validates it against its own schema.
 */
export type LocalizedContentEntry = {
  slug: string
  /** Repository path of the file actually read, for error messages. */
  sourcePath: string
  source: string
  /** What follows the frontmatter in `source`. */
  body: string
  rawFrontmatter: unknown
  /** Locale the returned source is written in - the requested locale when a
   * translation exists, `DEFAULT_LOCALE` otherwise. */
  contentLocale: Locale
  /** Locales this document is written in. Always contains `DEFAULT_LOCALE`. */
  translatedLocales: Locale[]
  /** Basename (without extension) of the file read, e.g. `my-post.en`. */
  contentBasename: string
}

type LocaleFiles = Partial<Record<Locale, string>>

/**
 * Groups the `.mdx` files of a directory by slug, so a translation
 * (`<slug>.en.mdx`) enriches its canonical document instead of creating a
 * second one. A translation without its canonical file is dropped: the
 * canonical locale is what makes a document exist. A directory without any
 * document is an empty collection; one that cannot be read fails the build.
 */
function readFilesBySlug(contentDirectory: string): Map<string, LocaleFiles> {
  let files: string[]
  try {
    files = readdirSync(contentDirectory).filter((file) =>
      file.endsWith('.mdx'),
    )
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(
      `Cannot read the content directory ${contentDirectory}: ${reason}`,
      { cause: error },
    )
  }

  const filesBySlug = new Map<string, LocaleFiles>()

  for (const file of files) {
    const { slug, locale } = parseContentBasename(file.replace(/\.mdx$/, ''))
    if (!SLUG_PATTERN.test(slug)) {
      throw new Error(
        `Invalid slug "${slug}" in ${join(contentDirectory, file)}: use lowercase words joined by single hyphens.`,
      )
    }
    filesBySlug.set(slug, { ...filesBySlug.get(slug), [locale]: file })
  }

  for (const [slug, localeFiles] of filesBySlug) {
    if (!localeFiles[DEFAULT_LOCALE]) filesBySlug.delete(slug)
  }

  return filesBySlug
}

function readEntry(
  contentDirectory: string,
  repositoryPath: string,
  slug: string,
  localeFiles: LocaleFiles,
  requestedLocale: Locale,
): LocalizedContentEntry {
  const translatedLocales = (Object.keys(localeFiles) as Locale[]).sort(
    (first, second) =>
      first === DEFAULT_LOCALE ? -1 : second === DEFAULT_LOCALE ? 1 : 0,
  )
  const contentLocale = localeFiles[requestedLocale]
    ? requestedLocale
    : DEFAULT_LOCALE
  const file = localeFiles[contentLocale] as string
  const source = readFileSync(join(contentDirectory, file), 'utf8')
  const { yaml, body } = splitFrontmatter(source)

  return {
    slug,
    sourcePath: `${repositoryPath}/${file}`,
    source,
    body,
    rawFrontmatter: parseYaml(yaml),
    contentLocale,
    translatedLocales,
    contentBasename: localizeContentBasename(slug, contentLocale),
  }
}

/**
 * Reads every document of `repositoryPath` (e.g. `content/blog`) in
 * `locale`, falling back to the canonical locale document by document. Each
 * collection is read once per locale.
 */
export const readLocalizedContent = memoizeContent(
  (repositoryPath: string, locale: Locale = DEFAULT_LOCALE) =>
    `${repositoryPath}\0${locale}`,
  (
    repositoryPath: string,
    locale: Locale = DEFAULT_LOCALE,
  ): LocalizedContentEntry[] => {
    const contentDirectory = join(process.cwd(), repositoryPath)

    return [...readFilesBySlug(contentDirectory)].map(([slug, localeFiles]) =>
      readEntry(contentDirectory, repositoryPath, slug, localeFiles, locale),
    )
  },
)

/** Same as {@link readLocalizedContent} for a single known document. */
export function readLocalizedContentEntry(
  repositoryPath: string,
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): LocalizedContentEntry | undefined {
  return readLocalizedContent(repositoryPath, locale).find(
    (entry) => entry.slug === slug,
  )
}
