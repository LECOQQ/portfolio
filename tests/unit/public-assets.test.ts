import { describe, expect, it } from 'vitest'
import { listFiles, sourceText } from './support/source-tree'

// Fetched by a fixed URL, without the site ever naming it.
const READ_BY_URL = new Map([
  ['.well-known/security.txt', 'RFC 9116 fixes where scanners look for it'],
])

// What is searched for a citation: everything the site is built from, not the
// copies of the file list (publication/), the history or the lockfile.
const NOT_SEARCHED = [
  'public',
  'publication',
  'tests',
  'CHANGELOG.md',
  'pnpm-lock.yaml',
]

// Written by the operating system, never committed (.gitignore).
const SYSTEM_FILES = new Set(['.DS_Store'])

// The paths under public/, without the prefix and without system files.
function servedFiles(paths: string[]): string[] {
  return paths
    .filter((path) => !SYSTEM_FILES.has(path.split('/').at(-1) ?? ''))
    .map((path) => path.slice('public/'.length))
}

function orphansOf(files: string[], sources: string): string[] {
  return files.filter(
    (file) => !READ_BY_URL.has(file) && !sources.includes(`/${file}`),
  )
}

describe('public/ files', () => {
  const files = servedFiles(listFiles('public'))

  it('lists the files the site serves', () => {
    expect(files.length).toBeGreaterThan(0)
  })

  it('keeps no file that nothing in the sources cites', () => {
    // A file nobody reads is still served and published.
    const orphans = orphansOf(files, sourceText(NOT_SEARCHED))

    expect(orphans, 'public/ files no source names').toEqual([])
  })

  it('ignores system files but still finds a real orphan', () => {
    const served = servedFiles([
      'public/.DS_Store',
      'public/images/.DS_Store',
      'public/images/used.webp',
      'public/images/orphan.webp',
    ])

    expect(served).toEqual(['images/used.webp', 'images/orphan.webp'])
    expect(orphansOf(served, 'src: "/images/used.webp"')).toEqual([
      'images/orphan.webp',
    ])
  })

  it('keeps no exception whose file is gone', () => {
    expect(
      [...READ_BY_URL.keys()].filter((file) => !files.includes(file)),
    ).toEqual([])
  })
})
