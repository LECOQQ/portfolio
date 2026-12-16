import * as fs from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { createBlogFeed } from '@/features/blog/application/feed'
import { getBlogPosts } from '@/features/blog/application/posts'
import { resetContentCaches } from '@/lib/content-collection'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()
  return { ...actual, readFileSync: vi.fn(actual.readFileSync) }
})

function countMdxReads(run: () => void): number {
  const readFileSync = vi.mocked(fs.readFileSync)
  resetContentCaches()
  readFileSync.mockClear()
  run()
  return readFileSync.mock.calls.filter(([path]) =>
    String(path).endsWith('.mdx'),
  ).length
}

describe('createBlogFeed', () => {
  it.each([DEFAULT_LOCALE, ENGLISH_LOCALE])(
    'reads each article of %s once, for its entry and its metadata together',
    (locale) => {
      const posts = getBlogPosts(locale).length

      const reads = countMdxReads(() => {
        createBlogFeed(locale, () => '')
      })

      // Reading every article again for each entry would cost posts * posts.
      expect(reads).toBe(posts)
    },
  )
})
