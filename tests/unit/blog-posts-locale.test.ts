import { readdirSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getBlogPost, getBlogPosts } from '@/features/blog/application/posts'
import { resetContentCaches } from '@/lib/content-collection'
import {
  DEFAULT_LOCALE,
  ENGLISH_LOCALE,
  localizeContentBasename,
} from '@/lib/i18n'

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()

  return { ...actual, readdirSync: vi.fn(actual.readdirSync) }
})

const TRANSLATED_SLUG = 'one-torrent-is-fine-fifty-is-too-many'

describe('locale-aware blog catalogue', () => {
  // A mocked directory listing must reach the loader, not a cached catalogue.
  beforeEach(resetContentCaches)

  it('never turns a translation into a post of its own', () => {
    const slugs = getBlogPosts().map(({ slug }) => slug)

    expect(slugs).toContain(TRANSLATED_SLUG)
    expect(slugs.some((slug) => slug.endsWith('.en'))).toBe(false)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(getBlogPosts(ENGLISH_LOCALE).map(({ slug }) => slug)).toEqual(slugs)
  })

  it('renders a translated post in the requested locale', () => {
    const french = getBlogPost(TRANSLATED_SLUG)
    const english = getBlogPost(TRANSLATED_SLUG, ENGLISH_LOCALE)

    expect(french?.contentLocale).toBe(DEFAULT_LOCALE)
    expect(french?.contentBasename).toBe(TRANSLATED_SLUG)
    expect(french?.typeLabel).toBe("Retour d'expérience")
    expect(french?.readingTimeLabel).toMatch(/de lecture$/)
    expect(french?.publishedAtLabel).toBe('24 août 2026')

    expect(english?.contentLocale).toBe(ENGLISH_LOCALE)
    expect(english?.contentBasename).toBe(`${TRANSLATED_SLUG}.en`)
    expect(english?.typeLabel).toBe('Field report')
    expect(english?.readingTimeLabel).toMatch(/min read$/)
    expect(english?.publishedAtLabel).toBe('August 24, 2026')
    expect(english?.title).not.toBe(french?.title)
    expect(english?.translatedLocales).toEqual([DEFAULT_LOCALE, ENGLISH_LOCALE])
  })

  it('renders every post in a locale it is actually written in', () => {
    for (const post of getBlogPosts(ENGLISH_LOCALE)) {
      // The canonical file is what creates a post, so French is always there.
      expect(post.translatedLocales).toContain(DEFAULT_LOCALE)
      expect(post.translatedLocales).toContain(post.contentLocale)
      expect(post.contentBasename).toBe(
        localizeContentBasename(post.slug, post.contentLocale),
      )
    }
  })

  // Every article happens to be translated today, so the fallback is driven
  // from the file listing rather than from whatever content currently ships.
  it('falls back to French for a post that has no translation yet', () => {
    vi.mocked(readdirSync).mockReturnValueOnce([
      `${TRANSLATED_SLUG}.mdx`,
    ] as unknown as ReturnType<typeof readdirSync>)

    const post = getBlogPost(TRANSLATED_SLUG, ENGLISH_LOCALE)

    expect(post?.translatedLocales).toEqual([DEFAULT_LOCALE])
    expect(post?.contentLocale).toBe(DEFAULT_LOCALE)
    expect(post?.contentBasename).toBe(TRANSLATED_SLUG)
    expect(post?.typeLabel).toBe("Retour d'expérience")
  })

  it('ignores a translation whose canonical file is missing', () => {
    vi.mocked(readdirSync).mockReturnValueOnce([
      `${TRANSLATED_SLUG}.en.mdx`,
    ] as unknown as ReturnType<typeof readdirSync>)

    expect(getBlogPosts(ENGLISH_LOCALE)).toEqual([])
  })
})
