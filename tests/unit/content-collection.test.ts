import * as fs from 'node:fs'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getRecentActivity } from '@/features/activity/activity'
import { createBlogPostMetadata } from '@/features/blog/application/post-metadata'
import {
  getAdjacentBlogPosts,
  getBlogPost,
  getBlogPosts,
} from '@/features/blog/application/posts'
import { createProjectMetadata } from '@/features/projects/application/project-metadata'
import {
  getProject,
  getProjects,
} from '@/features/projects/application/projects'
import {
  readLocalizedContent,
  resetContentCaches,
} from '@/lib/content-collection'
import { DEFAULT_LOCALE, ENGLISH_LOCALE, locales } from '@/lib/i18n'

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()
  return { ...actual, readFileSync: vi.fn(actual.readFileSync) }
})

const directories: string[] = []

function readsPerFile(): Map<string, number> {
  const reads = new Map<string, number>()
  for (const [path] of vi.mocked(fs.readFileSync).mock.calls) {
    reads.set(String(path), (reads.get(String(path)) ?? 0) + 1)
  }
  return reads
}

/** A throwaway working directory holding `files`, which the loaders read. */
function workingDirectory(files: Record<string, string>): string {
  const directory = mkdtempSync(join(tmpdir(), 'content-collection-'))
  directories.push(directory)
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(directory, path, '..'), { recursive: true })
    writeFileSync(join(directory, path), content)
  }
  vi.spyOn(process, 'cwd').mockReturnValue(directory)
  return directory
}

const project = (spotlight: boolean) =>
  [
    '---',
    'title: Un projet',
    'description: Sa description.',
    'publishedAt: 2026-01-15',
    'stack: []',
    'type: product',
    'status: done',
    `spotlight: ${spotlight}`,
    '---',
    '',
  ].join('\n')

beforeEach(() => {
  resetContentCaches()
  vi.mocked(fs.readFileSync).mockClear()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('content collections at build time', () => {
  it.each(locales)('reads each file once for every page of %s', (locale) => {
    // What the build asks of the loaders for each article and each sheet.
    for (const { slug } of getBlogPosts(locale)) {
      getBlogPost(slug, locale)
      getAdjacentBlogPosts(slug, locale)
      createBlogPostMetadata(slug, locale)
    }
    for (const { slug } of getProjects(locale)) {
      getProject(slug, locale)
      createProjectMetadata(slug, locale)
    }
    getRecentActivity(3, locale)

    const reads = readsPerFile()
    expect(reads.size).toBeGreaterThan(0)
    for (const [path, count] of reads) {
      expect(count, path).toBe(1)
    }
  })

  it.each([
    [DEFAULT_LOCALE, 'qbit-ops, CLI et TUI pour qBittorrent'],
    [ENGLISH_LOCALE, 'qbit-ops, a CLI and TUI for qBittorrent'],
  ] as const)(
    'says what a project is in its %s page title',
    (locale, title) => {
      expect(getProject('qbit-ops', locale)?.title).toBe('qbit-ops')
      expect(createProjectMetadata('qbit-ops', locale).title).toBe(title)
    },
  )

  it('reads the files again under next dev, where content is edited live', () => {
    vi.stubEnv('NODE_ENV', 'development')

    getBlogPosts()
    getBlogPosts()

    expect(Math.max(...readsPerFile().values())).toBe(2)
  })

  it('returns the same collection until the caches are reset', () => {
    const first = getBlogPosts()

    expect(getBlogPosts()).toBe(first)
    resetContentCaches()
    expect(getBlogPosts()).not.toBe(first)
  })
})

describe('content directory', () => {
  it('fails with the path of a directory that does not exist', () => {
    const directory = workingDirectory({})

    expect(() => readLocalizedContent('content/blog')).toThrow(
      join(directory, 'content/blog'),
    )
  })

  it('treats a directory without documents as an empty collection', () => {
    const directory = workingDirectory({})
    mkdirSync(join(directory, 'content/blog'), { recursive: true })

    expect(readLocalizedContent('content/blog')).toEqual([])
  })

  it('refuses a file name outside the slug grammar, naming the file', () => {
    const directory = workingDirectory({
      'content/blog/Mon_Article.mdx': '---\ntitle: x\n---\n',
    })

    expect(() => readLocalizedContent('content/blog')).toThrow(
      join(directory, 'content/blog/Mon_Article.mdx'),
    )
  })
})

describe('project spotlight', () => {
  it('fails the build, naming both projects, when two set it', () => {
    workingDirectory({
      'content/projects/alpha.mdx': project(true),
      'content/projects/beta.mdx': project(true),
      'content/projects/gamma.mdx': project(false),
    })

    expect(() => getProjects()).toThrow(/alpha.*beta/)
  })

  it('accepts a single spotlight', () => {
    workingDirectory({
      'content/projects/alpha.mdx': project(true),
      'content/projects/beta.mdx': project(false),
    })

    expect(getProjects().filter(({ spotlight }) => spotlight)).toHaveLength(1)
  })
})
