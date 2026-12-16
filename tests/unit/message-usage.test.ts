import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getUiMessages } from '@/lib/i18n-messages'
import { DEFAULT_LOCALE } from '@/lib/i18n'

const ROOT = process.cwd()
const SEARCHED_DIRECTORIES = ['app', 'components', 'features', 'lib', 'ui']
const CATALOGUE_ENTRY = join('lib', 'i18n-messages.ts')
const CATALOGUE_DIRECTORY = join('lib', 'ui-messages')

function collectSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directory, entry.name)

    if (entry.isDirectory()) return collectSourceFiles(entryPath)
    if (!/\.(ts|tsx)$/.test(entry.name)) return []
    const path = relative(ROOT, entryPath)
    if (path === CATALOGUE_ENTRY || path.startsWith(`${CATALOGUE_DIRECTORY}/`))
      return []

    return [entryPath]
  })
}

/** Leaf key names of the message catalogue, e.g. `showMore`. */
function collectLeafKeys(value: unknown): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return []

  return Object.entries(value).flatMap(([key, nested]) => {
    const children = collectLeafKeys(nested)
    return children.length > 0 ? children : [key]
  })
}

describe('message catalogue usage', () => {
  const sources = SEARCHED_DIRECTORIES.flatMap((directory) =>
    collectSourceFiles(join(ROOT, directory)),
  )
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n')

  it('reads the application sources', () => {
    expect(sources.length).toBeGreaterThan(0)
  })

  it('never keeps a message key that no source mentions as a property', () => {
    // Every key is accessed statically (`messages.showMore`), so a key that
    // appears nowhere else is dead weight the catalogue can drop.
    const unused = [...new Set(collectLeafKeys(getUiMessages(DEFAULT_LOCALE)))]
      .filter((key) => !new RegExp(`\\.${key}\\b`).test(sources))
      .sort()

    expect(unused, 'message keys no source reads').toEqual([])
  })
})
