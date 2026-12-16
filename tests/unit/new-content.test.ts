import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { parse as parseYaml } from 'yaml'
import { scaffoldContent } from '@/lib/content-scaffold'
import {
  blogFrontmatterSchema,
  projectFrontmatterSchema,
  splitFrontmatter,
} from '@/lib/content-frontmatter'

const script = path.resolve(__dirname, '../../scripts/new-content.mts')
const today = '2026-12-06'
const directories: string[] = []

function frontmatterOf(content: string): Record<string, unknown> {
  return parseYaml(splitFrontmatter(content).yaml)
}

function issuePaths(result: { error?: { issues: { path: PropertyKey[] }[] } }) {
  return result.error?.issues.map((issue) => issue.path.join('.'))
}

function runScript(cwd: string, ...args: string[]) {
  return spawnSync(
    process.execPath,
    ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', script, ...args],
    { cwd, encoding: 'utf8' },
  )
}

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('scaffoldContent', () => {
  it('creates an article in every locale, next to its image folder', () => {
    const scaffold = scaffoldContent({
      kind: 'article',
      slug: 'mon-article',
      today,
    })

    expect(scaffold.files.map((file) => [file.path, file.route])).toEqual([
      ['content/blog/mon-article.mdx', '/blog/mon-article/'],
      ['content/blog/mon-article.en.mdx', '/en/blog/mon-article/'],
    ])
    expect(scaffold.imagesDirectory).toBe('public/images/blog/mon-article')
  })

  it('leaves only the title and the description of an article to write', () => {
    for (const file of scaffoldContent({
      kind: 'article',
      slug: 'mon-article',
      today,
    }).files) {
      const frontmatter = frontmatterOf(file.content)

      expect(frontmatter.publishedAt).toBe(today)
      expect(issuePaths(blogFrontmatterSchema.safeParse(frontmatter))).toEqual([
        'title',
        'description',
      ])
      expect(
        blogFrontmatterSchema.safeParse({
          ...frontmatter,
          title: 'Titre',
          description: 'Résumé',
        }).success,
      ).toBe(true)
    }
  })

  it('creates a project page in the canonical locale only', () => {
    const scaffold = scaffoldContent({
      kind: 'project',
      slug: 'mon-projet',
      today,
    })
    const [file] = scaffold.files

    expect(scaffold.files).toHaveLength(1)
    expect(file?.path).toBe('content/projects/mon-projet.mdx')
    expect(scaffold.imagesDirectory).toBe('public/images/projects/mon-projet')

    const frontmatter = frontmatterOf(file?.content ?? '')
    expect(issuePaths(projectFrontmatterSchema.safeParse(frontmatter))).toEqual(
      ['title', 'description'],
    )
    expect(
      projectFrontmatterSchema.safeParse({
        ...frontmatter,
        title: 'Projet',
        description: 'Résumé',
      }).success,
    ).toBe(true)
  })

  it('refuses a slug that is not one, and an unknown kind', () => {
    expect(() =>
      scaffoldContent({ kind: 'article', slug: 'Mon Article', today }),
    ).toThrow(/Slug invalide/)
    expect(() => scaffoldContent({ kind: 'article', slug: '', today })).toThrow(
      /Slug invalide/,
    )
    expect(() =>
      scaffoldContent({ kind: 'page', slug: 'mon-article', today }),
    ).toThrow(/Type de contenu inconnu/)
  })
})

describe('new-content.mts', () => {
  it('writes the files once and never overwrites them', () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'portfolio-content-'))
    directories.push(directory)

    const first = runScript(directory, 'article', 'mon-article')

    expect(first.status, first.stderr).toBe(0)
    expect(first.stdout).toContain('content/blog/mon-article.en.mdx')
    expect(
      statSync(
        path.join(directory, 'public/images/blog/mon-article'),
      ).isDirectory(),
    ).toBe(true)

    const written = readFileSync(
      path.join(directory, 'content/blog/mon-article.mdx'),
      'utf8',
    )
    const second = runScript(directory, 'article', 'mon-article')

    expect(second.status).toBe(1)
    expect(second.stderr).toContain('Existe déjà')
    expect(
      readFileSync(
        path.join(directory, 'content/blog/mon-article.mdx'),
        'utf8',
      ),
    ).toBe(written)
  })
})
