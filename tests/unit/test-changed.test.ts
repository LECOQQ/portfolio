import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  SOURCE_DIRECTORIES,
  fullSuiteReason,
  listTests,
  parseRelatedTests,
  readsByPath,
  selectTests,
} from '../../scripts/test-changed.mjs'

const root = path.resolve(__dirname, '../..')
const present = () => true

describe('fullSuiteReason', () => {
  it.each([
    'infra/nginx/default.conf.template',
    'infra/stats/refresh-readers.sh',
    'scripts/build.sh',
    'publication/check_public_repository.py',
    'content/blog/example/en.mdx',
    '.gitea/workflows/ci.yml',
    'Makefile',
    'package.json',
    'vitest.config.ts',
    'app/globals.css',
  ])('plays the whole suite for %s, which no import reaches', (file) => {
    expect(fullSuiteReason([file], present)).toContain(file)
  })

  it('plays the whole suite when a file is deleted', () => {
    expect(fullSuiteReason(['lib/gone.ts'], () => false)).toContain('deleted')
  })

  it.each([
    'lib/reader-counts.ts',
    'features/blog/ui/post.tsx',
    'tests/unit/seo.test.ts',
    'docs/example.md',
    'README.md',
  ])('leaves %s to the import graph and the path readers', (file) => {
    expect(fullSuiteReason([file], present)).toBeNull()
  })
})

describe('parseRelatedTests', () => {
  it('reads the files Vitest lists, whatever its project name', () => {
    expect(
      parseRelatedTests(
        '[node] tests/unit/a.test.ts\n[jsdom] tests/b.test.tsx\n',
      ),
    ).toEqual({
      related: new Set(['tests/unit/a.test.ts', 'tests/b.test.tsx']),
      unrecognised: [],
    })
  })

  it('has nothing related, and nothing unrecognised, for an empty listing', () => {
    expect(parseRelatedTests('')).toEqual({
      related: new Set(),
      unrecognised: [],
    })
  })

  it('reports a line no expression recognises instead of dropping it', () => {
    const { unrecognised } = parseRelatedTests(
      '[node] tests/unit/a.test.ts\ntests/unit/b.test.ts (3 tests)\n',
    )

    expect(unrecognised).toEqual(['tests/unit/b.test.ts (3 tests)'])
  })
})

describe('selectTests', () => {
  const sources: Record<string, string> = {
    'tests/unit/imports.test.ts': "import { x } from '@/lib/x'",
    'tests/unit/reads.test.ts': "import { readFileSync } from 'node:fs'",
    'tests/unit/other.test.ts': "import { y } from '@/lib/y'",
  }
  const tests = Object.keys(sources)

  it('plays the related tests and the tests that read files by path', () => {
    const related = new Set(['tests/unit/imports.test.ts'])

    expect(selectTests(related, tests, (file) => sources[file] ?? '')).toEqual([
      'tests/unit/imports.test.ts',
      'tests/unit/reads.test.ts',
    ])
  })
})

describe('the tests that read files by path', () => {
  // A string that starts with a folder whose changes only the import graph
  // reports, or with the documentation: the other changes play the whole suite.
  const repositoryPath = new RegExp(
    `['"\`](?:\\.\\./)*(?:${[...SOURCE_DIRECTORIES, 'docs'].join('|')})/`,
  )

  it.each(listTests())(
    '%s is played always when it names a source file or a document',
    (file) => {
      const source = readFileSync(path.join(root, file), 'utf8')
        // Imports are followed by Vitest: only a path read at run time matters.
        .replace(/\b(from|import|mock)\(?\s*['"][^'"]+['"]/g, '')

      expect(!repositoryPath.test(source) || readsByPath(source)).toBe(true)
    },
  )
})
