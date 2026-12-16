import { resolve } from 'node:path'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import rehypeSlug from 'rehype-slug'
import remarkCallouts from './lib/remark-callouts.mjs'

/**
 * Single source of truth for the MDX remark/rehype pipeline, shared between
 * the Next.js build, Vitest and the feed renderer so all compile content
 * identically. The build reads the specifier lists below; Vitest
 * (vitest.config.ts) and the feed renderer read the function lists.
 */
export const remarkPlugins = [
  remarkFrontmatter,
  remarkMdxFrontmatter,
  remarkGfm,
  remarkCallouts,
]

export const rehypePlugins = [rehypeSlug]

/**
 * Module-specifier form of the same pipeline, as strings instead of live
 * function references; next.config.ts uses it.
 *
 * `@next/mdx`'s loader (mdx-js-loader.js) hands its options to Turbopack's
 * Rust process, which requires plain JSON-serializable values; live
 * function imports fail with "does not have serializable options". The
 * loader resolves string specifiers itself via a dynamic `import()`, so
 * this list must name the exact same packages as `remarkPlugins`/
 * `rehypePlugins` above. Vitest (Rollup) has no such boundary and keeps
 * using the function-based exports directly.
 */
export const remarkPluginSpecifiers = [
  'remark-frontmatter',
  'remark-mdx-frontmatter',
  'remark-gfm',
  // The loader resolves a specifier from the directory of the MDX file it
  // compiles: a local plugin is named by its absolute path.
  resolve('lib/remark-callouts.mjs'),
]

export const rehypePluginSpecifiers = ['rehype-slug']
