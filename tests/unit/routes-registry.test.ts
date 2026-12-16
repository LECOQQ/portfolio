import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buildLlmsTxt } from '@/features/seo/application/llms-txt'
import { getSitemapRoutes } from '@/features/seo/application/sitemap'
import { localeConfig, localizePath, locales } from '@/lib/i18n'
import { FULLY_TRANSLATED_ROUTES, STATIC_PAGES } from '@/lib/routes'

const registryPaths = STATIC_PAGES.map(({ path }) => path)

/** The page extensions of `next.config.ts`, minus the dev-only `page.dev.tsx`. */
const pageFile = /^page\.(?:tsx|ts|jsx|js)$/

/** Routes of the page files under a directory, minus the dynamic segments. */
function walk(dir: string, segments: string[]): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return entry.name.startsWith('[')
        ? []
        : walk(join(dir, entry.name), [...segments, entry.name])
    }
    return pageFile.test(entry.name)
      ? [segments.length === 0 ? '/' : `/${segments.join('/')}/`]
      : []
  })
}

/**
 * Static page routes found under an app directory. French pages live in
 * `(fr)`, English ones under `(en)/en`.
 */
function treeRoutes(appRoot: string): { fr: string[]; en: string[] } {
  return {
    fr: walk(join(appRoot, '(fr)'), []).sort(),
    en: walk(join(appRoot, '(en)', 'en'), []).sort(),
  }
}

/**
 * The page files allowed outside the two groups: the English 404 has a root
 * layout of its own (no canonical, no language alternates, no saved language
 * rewritten) and belongs to no registry, sitemap or llms.txt.
 */
const EXEMPT_STRAYS = ['/(en-404)/en/404/']

/** Routes of the page files that sit outside the `(fr)` and `(en)` groups. */
function strayRoutes(appRoot: string): string[] {
  return readdirSync(appRoot, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === '(fr)' || entry.name === '(en)') return []
    if (entry.isDirectory())
      return walk(join(appRoot, entry.name), [entry.name])
    return pageFile.test(entry.name) ? ['/'] : []
  })
}

const sorted = (paths: string[]) => [...paths].sort()

describe('Static page registry', () => {
  it('lists every static page of the app tree, in both locales', () => {
    const tree = treeRoutes('app')

    expect(tree.fr).toEqual(sorted(registryPaths))
    expect(tree.en).toEqual(sorted(registryPaths))
  })

  it('has no page outside the two locale groups but the English 404', () => {
    expect(strayRoutes('app')).toEqual(EXEMPT_STRAYS)
  })

  it('does not publish the English 404 anywhere', () => {
    const published = new Set(getSitemapRoutes().map(({ path }) => path))

    expect(registryPaths).not.toContain('/404/')
    expect(published.has('/en/404/')).toBe(false)
    expect(buildLlmsTxt()).not.toContain('/en/404/')
  })

  describe('with a page added to the tree and not to the registry', () => {
    let copy: string

    afterEach(() => rmSync(copy, { recursive: true, force: true }))

    it('is refused, whatever its extension or its group', () => {
      copy = mkdtempSync(join(tmpdir(), 'routes-registry-'))
      cpSync('app', copy, { recursive: true })
      const addPage = (file: string) => {
        mkdirSync(dirname(join(copy, file)), { recursive: true })
        writeFileSync(join(copy, file), 'export default null\n')
      }
      addPage('(fr)/unlisted/page.tsx')
      addPage('(en)/en/unlisted/page.jsx')
      addPage('unlisted/page.tsx')
      addPage('(misc)/unlisted/page.ts')

      const tree = treeRoutes(copy)
      const unlisted = (paths: string[]) =>
        paths.filter((path) => !registryPaths.includes(path))

      expect(unlisted(tree.fr)).toEqual(['/unlisted/'])
      expect(unlisted(tree.en)).toEqual(['/unlisted/'])
      expect(strayRoutes(copy).sort()).toEqual([
        ...EXEMPT_STRAYS,
        '/(misc)/unlisted/',
        '/unlisted/',
      ])
    })
  })

  it('has a canonical path, once, for every page', () => {
    for (const path of registryPaths) {
      expect(path, path).toMatch(/^\/(?:[a-z-]+\/)*$/)
    }
    expect(new Set(registryPaths).size).toBe(registryPaths.length)
  })

  it('derives the fully translated routes', () => {
    expect(FULLY_TRANSLATED_ROUTES).toEqual(
      STATIC_PAGES.filter(({ translated }) => translated).map(
        ({ path }) => path,
      ),
    )
  })

  it('feeds the sitemap with every page, in its published locales', () => {
    const published = new Set(getSitemapRoutes().map(({ path }) => path))

    for (const { path, translated } of STATIC_PAGES) {
      expect(published.has(path), path).toBe(true)
      for (const locale of locales) {
        if (translated) {
          expect(published.has(localizePath(path, locale)), path).toBe(true)
        }
      }
    }
  })

  it('feeds llms.txt with every page that carries a description', () => {
    const document = buildLlmsTxt()

    for (const { path, llms } of STATIC_PAGES) {
      if (llms) {
        expect(document, path).toContain(
          `- [${llms.name}](https://quentinlecoq.fr${path}): ${llms.description}`,
        )
      }
    }
  })

  it('lists the llms.txt pages in their reading order, not the sitemap one', () => {
    const pages = buildLlmsTxt().split('## Pages')[1]!.split('\n## ')[0]!
    const paths = [...pages.matchAll(/\]\(https:\/\/[^/]+(\/[^)]*)\)/g)].map(
      (match) => match[1],
    )

    expect(paths).toEqual([
      '/',
      '/about/',
      '/projects/',
      '/blog/',
      '/blog/feed/',
      '/articles/',
      '/activity/',
      '/contact/',
    ])
  })
})

describe('Nginx locale map and the registry', () => {
  const template = readFileSync('infra/nginx/default.conf.template', 'utf8')
  const mapBlock = template.slice(0, template.indexOf('server {'))
  const patterns = [...mapBlock.matchAll(/^\s*~(\S+)\s/gm)].map(
    (match) => new RegExp(match[1]!),
  )
  const redirected = (key: string) =>
    patterns.some((pattern) => pattern.test(key))

  /** Leading name of each top-level alternative of a `(?<name>/(?:...)/?)` group. */
  const coveredSegments = (line: string) => {
    const start = line.indexOf('/(?:') + 4
    const alternatives: string[] = []
    let depth = 1
    let current = ''
    for (const char of line.slice(start)) {
      if (char === '(') depth += 1
      if (char === ')') depth -= 1
      if (depth === 0) break
      if (char === '|' && depth === 1) {
        alternatives.push(current)
        current = ''
      } else {
        current += char
      }
    }
    alternatives.push(current)
    return alternatives.map((alternative) => /^[a-z]+/.exec(alternative)![0])
  }

  const expectedSegments = [
    ...new Set(
      registryPaths
        .filter((path) => path !== '/')
        .map((path) => path.split('/')[1]!),
    ),
  ].sort()

  it('covers exactly the first segments of the registry, in both directions', () => {
    const lines = mapBlock
      .split('\n')
      .filter(
        (line) =>
          line.includes('(?<french_path>') || line.includes('(?<english_path>'),
      )

    expect(lines).toHaveLength(2)
    for (const line of lines) {
      expect(coveredSegments(line).sort()).toEqual(expectedSegments)
    }
  })

  it('redirects every page of the registry and the home page', () => {
    // The home page is the one exact key of the map, not a pattern.
    expect(mapBlock).toContain('"en-US:/" /en/;')
    expect(redirected('fr-FR:/en/')).toBe(true)
    for (const path of registryPaths.filter((path) => path !== '/')) {
      expect(redirected(`en-US:${path}`), path).toBe(true)
      expect(redirected(`fr-FR:/en${path}`), path).toBe(true)
    }
  })

  it('leaves a page the registry does not list on its requested URL', () => {
    expect(redirected('en-US:/uses/')).toBe(false)
    expect(redirected('fr-FR:/en/uses/')).toBe(false)
  })

  describe('and the language table', () => {
    const file = 'infra/nginx/default.conf.template'
    /** The map as Nginx reads it: exact keys, then the patterns in order. */
    const entries = [
      ...mapBlock.matchAll(/^\s*(?:"([^"]+)"|~(\S+))\s+(\S+);/gm),
    ].map((match) => ({
      key: match[1] ?? match[2]!,
      pattern: match[2] === undefined ? undefined : new RegExp(match[2]),
      target: match[3]!,
    }))
    const redirectOf = (key: string) => {
      const exact = entries.find((entry) => !entry.pattern && entry.key === key)
      if (exact) return exact.target
      for (const { pattern, target } of entries) {
        const match = pattern?.exec(key)
        if (match) {
          return target.replace(
            /\$(\w+)/g,
            (_, name: string) => match.groups?.[name] ?? '',
          )
        }
      }
      return ''
    }
    const pages = registryPaths.filter((path) => path !== '/')

    it('sends a saved language from the page of every other one to its own prefix', () => {
      for (const saved of locales) {
        const own = localeConfig[saved].prefix
        for (const requested of locales.filter((locale) => locale !== saved)) {
          for (const path of ['/', ...pages]) {
            expect(
              redirectOf(`${saved}:${localizePath(path, requested)}`),
              `${file} has no rule taking the saved language ${saved} (prefix "${own}") from ${localizePath(path, requested)} to ${localizePath(path, saved)}`,
            ).toBe(localizePath(path, saved))
          }
        }
      }
    })

    it('leaves a saved language on the pages of its own prefix', () => {
      for (const saved of locales) {
        for (const path of ['/', ...pages]) {
          expect(redirectOf(`${saved}:${localizePath(path, saved)}`)).toBe('')
        }
      }
    })

    it('keys only on the languages of the table', () => {
      const keyed = entries.map(
        (entry) => /^\^?([^:]+):/.exec(entry.key)?.[1] ?? entry.key,
      )

      expect(
        keyed.filter(
          (cookie) => !(locales as readonly string[]).includes(cookie),
        ),
        `${file} keys a language that localeConfig does not list`,
      ).toEqual([])
      for (const locale of locales) {
        expect(keyed, `${file} has no rule for ${locale}`).toContain(locale)
      }
    })
  })
})

describe('Sitemap lastmod script and the sitemap', () => {
  const script = join(process.cwd(), 'scripts/generate-sitemap-lastmod.sh')
  const scratch: string[] = []
  const scratchDir = (prefix: string) => {
    const directory = mkdtempSync(join(tmpdir(), prefix))
    scratch.push(directory)
    return directory
  }

  afterEach(() => {
    for (const directory of scratch.splice(0)) {
      rmSync(directory, { recursive: true, force: true })
    }
  })

  /**
   * Runs the script as if `root` were a Git checkout whose every file was last
   * modified at a fixed date: the routes it emits do not depend on a history,
   * which the public export, built without `.git`, does not have.
   */
  const runScript = (root: string) => {
    const bin = scratchDir('routes-registry-git-')
    const fakeGit = join(bin, 'git')
    writeFileSync(
      fakeGit,
      [
        '#!/bin/sh',
        'case "$1" in',
        `  rev-parse) echo '${root}' ;;`,
        '  log) echo 2026-01-01T00:00:00+00:00 ;;',
        'esac',
        '',
      ].join('\n'),
      { mode: 0o755 },
    )

    return spawnSync('bash', [script], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    })
  }

  const dateRoutes = (root: string): Record<string, string> => {
    const run = runScript(root)
    if (run.status !== 0) throw new Error(run.stderr)

    return JSON.parse(run.stdout) as Record<string, string>
  }

  /** A content tree: each entry is a file name and its `draft` frontmatter. */
  const contentTree = (files: Record<string, boolean>): string => {
    const root = scratchDir('routes-registry-content-')
    for (const [file, draft] of Object.entries(files)) {
      mkdirSync(join(root, 'content', file.split('/')[0]!), { recursive: true })
      writeFileSync(
        join(root, 'content', file),
        `---\ntitle: Title\n${draft ? 'draft: true\n' : ''}---\nBody\n`,
      )
    }
    return root
  }

  it('dates exactly the routes the sitemap publishes, drafts included', () => {
    expect(Object.keys(dateRoutes(process.cwd())).sort()).toEqual(
      getSitemapRoutes()
        .map(({ path }) => path)
        .sort(),
    )
  })

  it('emits each translation under the prefix of every language of the table', () => {
    const file = 'scripts/generate-sitemap-lastmod.sh'
    const everyLanguage = [
      ...FULLY_TRANSLATED_ROUTES,
      '/privacy/',
      '/blog/post/',
      '/projects/subject/',
    ]
    const emitted = new Set(
      Object.keys(
        dateRoutes(
          contentTree(
            Object.fromEntries(
              locales.flatMap((locale) =>
                ['blog/post', 'projects/subject', 'legal/privacy'].map(
                  (slug) => [
                    `${slug}${localeConfig[locale].contentSuffix}.mdx`,
                    false,
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    )
    const expected = new Set([
      ...STATIC_PAGES.filter(
        ({ translated, path }) => !translated && path !== '/privacy/',
      ).map(({ path }) => path),
      ...locales.flatMap((locale) =>
        everyLanguage.map((path) => localizePath(path, locale)),
      ),
    ])

    for (const locale of locales) {
      const { prefix, contentSuffix } = localeConfig[locale]

      expect(
        everyLanguage
          .map((path) => localizePath(path, locale))
          .filter((route) => !emitted.has(route)),
        `${file} does not emit ${locale} (prefix "${prefix}", suffix "${contentSuffix}")`,
      ).toEqual([])
    }
    expect(
      [...emitted].filter((route) => !expected.has(route)),
      `${file} emits a route under a prefix that localeConfig does not list`,
    ).toEqual([])
  })

  it('dates every page by each module of the message catalogue', () => {
    const listed = readFileSync(script, 'utf8')
      .match(/semantic_shared_sources=\(([\s\S]*?)\n\)/)![1]!
      .split('\n')
      .map((line) => line.trim().replace(/^'|'$/g, ''))
      .filter(Boolean)
    const covered = (file: string) =>
      listed.some((source) => file === source || file.startsWith(`${source}/`))

    const catalogue = [
      'lib/i18n-messages.ts',
      ...readdirSync('lib/ui-messages').map(
        (file) => `lib/ui-messages/${file}`,
      ),
    ]

    expect(catalogue.length).toBeGreaterThan(1)
    expect(catalogue.filter((file) => !covered(file))).toEqual([])
  })

  it('still refuses to date a tree that has no Git history', () => {
    const root = scratchDir('routes-registry-nogit-')
    const run = spawnSync('bash', [script], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, GIT_CEILING_DIRECTORIES: tmpdir() },
    })

    expect(run.status).toBe(1)
    expect(run.stderr).toContain('Git history is required')
    expect(run.stdout).toBe('')
  })

  describe('drafts', () => {
    const projectRoutes = (files: Record<string, boolean>) =>
      Object.keys(dateRoutes(contentTree(files)))
        .filter((route) => /\/projects\/.+/.test(route))
        .sort()

    it('skips a draft project and its translation', () => {
      expect(
        projectRoutes({
          'projects/hidden.mdx': true,
          'projects/hidden.en.mdx': false,
          'projects/shown.mdx': false,
        }),
      ).toEqual(['/projects/shown/'])
    })

    it('keeps a project whose translation alone is a draft', () => {
      expect(
        projectRoutes({
          'projects/shown.mdx': false,
          'projects/shown.en.mdx': true,
        }),
      ).toEqual(['/en/projects/shown/', '/projects/shown/'])
    })

    /** Runs the script on a tree holding one project file with this source. */
    const runOnProject = (source: string) => {
      const root = scratchDir('routes-registry-draft-')
      mkdirSync(join(root, 'content/projects'), { recursive: true })
      writeFileSync(join(root, 'content/projects/subject.mdx'), source)

      return runScript(root)
    }
    const published = (header: string) => {
      const run = runOnProject(`---\ntitle: Title\n${header}---\nBody\n`)
      expect(run.status).toBe(0)

      return '/projects/subject/' in JSON.parse(run.stdout)
    }

    // The values are the ones the site's schema reads: YAML 1.2 booleans.
    it.each([
      ['draft: true\n', false],
      ['draft: true # later\n', false],
      ['draft: True\n', false],
      ['draft: TRUE\n', false],
      ['draft: false\n', true],
      ['draft: False # on hold\n', true],
      ['', true],
      ['tags:\n  draft: true\n', true],
    ])('reads %j from the frontmatter: published is %s', (header, shown) => {
      expect(published(header)).toBe(shown)
    })

    it('ignores a draft line that only appears in the body', () => {
      const run = runOnProject(
        '---\ntitle: Title\n---\nBody\ndraft: true\n\n---\ndraft: true\n',
      )

      expect(run.status).toBe(0)
      expect(Object.keys(JSON.parse(run.stdout))).toContain(
        '/projects/subject/',
      )
    })

    it.each(['"true"', "'true'", 'yes', 'tRue', '1', '', 'true#later'])(
      'stops on a draft value the site refuses: %j',
      (value) => {
        const run = runOnProject(`---\ntitle: Title\ndraft: ${value}\n---\n`)

        expect(run.status).not.toBe(0)
        expect(() => JSON.parse(run.stdout)).toThrow()
        expect(run.stderr).toContain('content/projects/subject.mdx')
        expect(run.stderr).toContain(`got: ${value}`)
      },
    )

    it('keeps a blog post carrying a draft flag, which the blog ignores', () => {
      const routes = Object.keys(
        dateRoutes(
          contentTree({ 'blog/post.mdx': true, 'blog/post.en.mdx': true }),
        ),
      )

      expect(routes).toEqual(
        expect.arrayContaining(['/blog/post/', '/en/blog/post/']),
      )
    })
  })
})
