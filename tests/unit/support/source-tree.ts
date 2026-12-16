import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Read from the disk, not from git: the public export has no `.git`. What git
// ignores and a build or a tool generates stays out, so that a local clone
// and a clean export read the same tree.
const SKIPPED_NAMES = new Set([
  'node_modules',
  'out',
  'build',
  'dist',
  'coverage',
  '__pycache__',
  'test-results',
  'playwright-report',
  'blob-report',
])
const SKIPPED_PATHS = new Set([
  'public/images/generated',
  'public/stats',
  'infra/stats/data',
  'infra/release.json',
  'next-env.d.ts',
])
const IGNORED_FILE = /^\.env(\..*)?$|\.(log|pem|tsbuildinfo)$/
// The other directories that start with a dot are tool state, not sources.
const KEPT_DOT_DIRECTORIES = new Set(['.gitea', '.vscode', '.well-known'])

/** The files under `directory`, as paths from the repository root. */
export function listFiles(directory = '.'): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = directory === '.' ? entry.name : `${directory}/${entry.name}`
    if (SKIPPED_PATHS.has(path) || entry.isSymbolicLink()) return []
    if (!entry.isDirectory()) {
      return IGNORED_FILE.test(entry.name) && entry.name !== '.env.example'
        ? []
        : [path]
    }
    if (SKIPPED_NAMES.has(entry.name)) return []
    if (entry.name.startsWith('.') && !KEPT_DOT_DIRECTORIES.has(entry.name)) {
      return []
    }
    return listFiles(path)
  })
}

/**
 * The text of every source file outside `excluded` (files, or directories
 * with all they hold), binary files left out.
 */
export function sourceText(excluded: string[]): string {
  return listFiles()
    .filter(
      (file) =>
        !excluded.some((path) => file === path || file.startsWith(`${path}/`)),
    )
    .map((file) => readFileSync(join(file)))
    .filter((data) => !data.includes(0))
    .map((data) => data.toString('utf8'))
    .join('\n')
}
