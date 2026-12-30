import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import { describe, expect, it } from 'vitest'
import {
  blogFrontmatterSchema,
  legalFrontmatterSchema,
  projectFrontmatterSchema,
  splitFrontmatter,
} from '@/lib/content-frontmatter'
import { DEFAULT_LOCALE, localeConfig, parseContentBasename } from '@/lib/i18n'

const COLLECTIONS = ['content/blog', 'content/projects', 'content/legal']

/**
 * Frontmatter fields that describe the document rather than its wording. A
 * translation that changes one of them silently breaks sorting, the sitemap
 * dates, the structured data or the shared media - so they must stay
 * identical across locales. The `alt` text of a media is wording: it is the
 * one thing a translation of these fields may change.
 */
const STRUCTURAL_FIELDS = [
  'publishedAt',
  'updatedAt',
  'type',
  'status',
  'version',
  'releaseProject',
  'featured',
  'spotlight',
  'draft',
  'link',
  'applicationCategory',
  'operatingSystem',
  'cover',
  'coverBackdrop',
  'coverFocus',
  'logo',
  'demo',
  'illustration',
  'tags',
  'stack',
  'relatedPosts',
] as const

/** Frontmatter fields that are wording: a translation is free to change them. */
const TRANSLATABLE_FIELDS = [
  'title',
  'metaTitle',
  'site',
  'description',
  'metaDescription',
  'statusLabel',
  'coverAlt',
  'indicators',
  'mentions',
  'why',
  'whyAnswer',
  'screens',
  'guides',
  'decisionsIntro',
  'decisions',
  'highlights',
] as const

function withoutAlt(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutAlt)
  if (value === null || typeof value !== 'object') return value

  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== 'alt')
      .map(([key, field]) => [key, withoutAlt(field)]),
  )
}

type Document = {
  collection: string
  slug: string
  file: string
  frontmatter: Record<string, unknown>
  body: string
}

function readDocuments(collection: string): Document[] {
  const directory = join(process.cwd(), collection)

  return readdirSync(directory)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const source = readFileSync(join(directory, file), 'utf8')
      const { yaml, body } = splitFrontmatter(source)

      return {
        collection,
        slug: file.replace(/\.mdx$/, ''),
        file: `${collection}/${file}`,
        frontmatter: (parseYaml(yaml) ?? {}) as Record<string, unknown>,
        body: body.trim(),
      }
    })
}

const documents = COLLECTIONS.flatMap(readDocuments)
const translations = documents.filter(
  ({ slug }) => parseContentBasename(slug).locale !== DEFAULT_LOCALE,
)

function findCanonical(translation: Document): Document | undefined {
  const { slug } = parseContentBasename(translation.slug)

  return documents.find(
    (document) =>
      document.collection === translation.collection && document.slug === slug,
  )
}

describe('content translations', () => {
  it('has at least one translation to check', () => {
    expect(translations.length).toBeGreaterThan(0)
  })

  it('never leaves a translation without its canonical document', () => {
    // The loader silently drops such a file, so nothing else would report it.
    for (const translation of translations) {
      expect(findCanonical(translation), translation.file).toBeDefined()
    }
  })

  it('classifies every frontmatter field of the schemas', () => {
    // A field added to a schema must say whether a translation may change it.
    const declared = [
      blogFrontmatterSchema,
      legalFrontmatterSchema,
      projectFrontmatterSchema,
    ].flatMap((schema) => Object.keys(schema.shape))
    const classified: string[] = [...STRUCTURAL_FIELDS, ...TRANSLATABLE_FIELDS]

    expect(
      declared.filter((field) => !classified.includes(field)),
      'schema fields in neither list',
    ).toEqual([])
    expect(
      classified.filter((field) => !declared.includes(field)),
      'listed fields that no schema declares',
    ).toEqual([])
    expect(new Set(classified).size, 'fields in both lists').toBe(
      classified.length,
    )
  })

  it('keeps the structural frontmatter identical across locales', () => {
    for (const translation of translations) {
      const canonical = findCanonical(translation)!

      for (const field of STRUCTURAL_FIELDS) {
        expect(
          withoutAlt(translation.frontmatter[field]),
          `${translation.file} › ${field}`,
        ).toEqual(withoutAlt(canonical.frontmatter[field]))
      }
    }
  })

  it('has a title, and a description and a body that differ from the canonical ones', () => {
    for (const translation of translations) {
      const canonical = findCanonical(translation)!

      expect(translation.frontmatter.title, translation.file).toBeDefined()
      // A project sheet may tell its story in the frontmatter alone: the
      // body is translated when the canonical file has one.
      if (canonical.body.length > 0) {
        expect(translation.body.length, translation.file).toBeGreaterThan(0)
        expect(translation.body, translation.file).not.toBe(canonical.body)
      }
      expect(translation.frontmatter.description, translation.file).not.toBe(
        canonical.frontmatter.description,
      )
    }
  })

  it('points its internal links at its own locale', () => {
    // MdxLink renders an href as authored, so a translation that links to an
    // unprefixed route would send an English reader to the French page.
    const prefix = localeConfig['en-US'].prefix

    for (const translation of translations) {
      const internalLinks = [
        ...translation.body.matchAll(/\]\((\/[^)#][^)]*)\)/g),
      ].map(([, href]) => href!)

      for (const href of internalLinks) {
        expect(
          href.startsWith(`${prefix}/`),
          `${translation.file} › ${href}`,
        ).toBe(true)
      }
    }
  })
})
