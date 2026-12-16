#!/usr/bin/env node
// Runs the tests the changes since origin/main can affect: those that import a
// changed module (Vitest follows imports), plus every test that reads files by
// their path, which no import graph shows. A change Vitest cannot follow (a
// template, a script, a content file, a config, a deleted file) plays the whole
// suite, as does a clone without origin/main. `make check` always plays all.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE_REF = 'origin/main'

// The modules Vitest can follow through imports.
export const SOURCE_DIRECTORIES = ['app', 'components', 'features', 'lib', 'ui']
const FOLLOWED = new RegExp(
  `^(${[...SOURCE_DIRECTORIES, 'tests'].join('|')})/.*\\.m?[jt]sx?$`,
)
// Only tests that read them by path look at the documentation.
const DOCUMENTATION = /^(docs\/.*|[^/]+)\.md$/
// A test that reads files by their path escapes the import graph. One that
// does so through a module it imports says so with the marker.
const READS_BY_PATH =
  /\b(node:)?fs(\/promises)?['"]|child_process|process\.(cwd|chdir)|__dirname|import\.meta\.(dirname|url)|path\.resolve\(|\breadFileSync\b|test-changed: reads files by path/

export function readsByPath(source) {
  return READS_BY_PATH.test(source)
}

/** Why the whole suite must play for these changes, or null when it need not. */
export function fullSuiteReason(changed, exists = existsSync) {
  for (const file of changed) {
    if (!exists(path.join(root, file))) {
      return `${file} is deleted`
    }
    if (!FOLLOWED.test(file) && !DOCUMENTATION.test(file)) {
      return `${file} is not a module the tests import`
    }
  }
  return null
}

export function listTests(directory = path.join(root, 'tests')) {
  return readdirSync(directory, { recursive: true })
    .map((file) => `tests/${file}`.replaceAll(path.sep, '/'))
    .filter((file) => /\.(test|spec)\.[jt]sx?$/.test(file))
    .filter((file) => !file.startsWith('tests/e2e/'))
    .sort()
}

/**
 * The test files `vitest list --filesOnly` prints, and the lines it printed
 * that this reading does not recognise: a changed output format must widen the
 * selection to the whole suite, never silently narrow it.
 * @param {string} stdout
 */
export function parseRelatedTests(stdout) {
  const related = new Set()
  const unrecognised = []
  for (const line of stdout.split('\n').filter((text) => text.trim() !== '')) {
    const match = /^\[\w+\] (\S+)$/.exec(line)
    if (match) related.add(match[1])
    else unrecognised.push(line)
  }
  return { related, unrecognised }
}

/**
 * The related tests, plus the ones that read files by path.
 * @param {Set<string>} related
 * @param {string[]} tests
 * @param {(file: string) => string} read
 */
export function selectTests(related, tests, read) {
  return tests.filter((file) => related.has(file) || readsByPath(read(file)))
}

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' })
}

function changedSince(base) {
  // Committed, staged and unstaged changes, and the files git does not track.
  const tracked = git(['diff', '--name-only', '--no-renames', base])
  const untracked = git(['ls-files', '--others', '--exclude-standard'])
  return [...new Set(`${tracked}${untracked}`.split('\n').filter(Boolean))]
}

function vitest(args) {
  return spawnSync('pnpm', ['exec', 'vitest', ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

function playAll(reason) {
  console.error(`test-changed: the whole suite plays (${reason}).`)
  return spawnSync('pnpm', ['exec', 'vitest', 'run'], {
    cwd: root,
    stdio: 'inherit',
  }).status
}

function main() {
  let base
  try {
    base = git(['merge-base', BASE_REF, 'HEAD']).trim()
  } catch {
    return playAll(`${BASE_REF} is unknown here`)
  }
  const changed = changedSince(base)
  if (changed.length === 0) {
    console.error(`test-changed: nothing differs from ${BASE_REF}.`)
    return 0
  }
  const reason = fullSuiteReason(changed)
  if (reason) {
    return playAll(reason)
  }

  const listing = vitest(['list', '--filesOnly', '--changed', base])
  if (listing.status !== 0) {
    return playAll('Vitest could not list the related tests')
  }
  const { related, unrecognised } = parseRelatedTests(listing.stdout)
  if (unrecognised.length > 0) {
    return playAll(
      `Vitest listed a line nothing recognises: ${unrecognised[0]}`,
    )
  }
  const tests = listTests()
  const selected = selectTests(related, tests, (file) =>
    readFileSync(path.join(root, file), 'utf8'),
  )
  console.error(
    `test-changed: ${selected.length} of ${tests.length} test files play ` +
      `(${related.size} related to ${changed.length} changed files, ` +
      `the others read files by path).`,
  )
  return spawnSync('pnpm', ['exec', 'vitest', 'run', ...selected], {
    cwd: root,
    stdio: 'inherit',
  }).status
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(main() ?? 1)
}
