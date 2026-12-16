import { describe, expect, it } from 'vitest'
import {
  rehypePluginSpecifiers,
  rehypePlugins,
  remarkPluginSpecifiers,
  remarkPlugins,
} from '@/mdx.config'

// A plugin is a bare entry or a [plugin, options] pair.
type Entry<T> = T | [T, unknown?]

function split<T>(entry: Entry<T>): [T, unknown] {
  return Array.isArray(entry) ? [entry[0], entry[1]] : [entry, undefined]
}

// Next gets the specifier lists (strings, for Turbopack) and Vitest the
// function lists: they must name the same plugins, with the same options, in
// the same order.
async function resolveSpecifiers(specifiers: Entry<string>[]) {
  return Promise.all(
    specifiers.map(async (entry) => {
      const [specifier, options] = split(entry)
      const plugin = await import(/* @vite-ignore */ specifier)
      return [plugin.default, options]
    }),
  )
}

describe('MDX pipeline lists', () => {
  it.each([
    ['remark', remarkPluginSpecifiers, remarkPlugins],
    ['rehype', rehypePluginSpecifiers, rehypePlugins],
  ] as [string, Entry<string>[], Entry<unknown>[]][])(
    'names the same %s plugins, options and order for Next and Vitest',
    async (_stage, specifiers, plugins) => {
      expect(await resolveSpecifiers(specifiers)).toEqual(plugins.map(split))
    },
  )
})
