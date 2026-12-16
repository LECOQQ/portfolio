import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { sourceText } from './support/source-tree'

const scripts = (
  JSON.parse(readFileSync('package.json', 'utf8')) as {
    scripts: Record<string, string>
  }
).scripts

// Run by hand, named by nothing.
const BY_HAND = new Map([['test:watch', 'interactive watch mode']])

const NOT_SEARCHED = [
  'CHANGELOG.md',
  'pnpm-lock.yaml',
  'tests/unit/package-scripts.test.ts',
]

function isCalled(name: string, sources: string): boolean {
  const lifecycle = /^(?:pre|post)(.+)$/.exec(name)?.[1]
  if (lifecycle && lifecycle in scripts) return true

  // `pnpm run <name>` or `pnpm <name>`, not followed by more of the name.
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(
    `(^|[^A-Za-z0-9_-])(pnpm|npm)( run)? ${escaped}([^A-Za-z0-9_:-]|$)`,
    'm',
  ).test(sources)
}

describe('package.json scripts', () => {
  it('keeps no script that no Makefile, workflow, script or guide calls', () => {
    const sources = sourceText(NOT_SEARCHED)
    const unused = Object.keys(scripts).filter(
      (name) => !BY_HAND.has(name) && !isCalled(name, sources),
    )

    expect(unused, 'scripts nothing calls').toEqual([])
  })

  it('keeps no exception whose script is gone', () => {
    expect([...BY_HAND.keys()].filter((name) => !(name in scripts))).toEqual([])
  })
})
