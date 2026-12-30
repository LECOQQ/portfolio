import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { responsiveImageConfig } from '@/config/responsive-images.mjs'
import { getBlogPosts } from '@/features/blog/application/posts'
import { getProjects } from '@/features/projects/application/projects'
import { getAbout } from '@/features/resume/application/about'
import { getDashboard } from '@/features/home/application/dashboard'
import { getJourneyChapters } from '@/features/resume/application/journey'
import { locales } from '@/lib/i18n'

const PUBLIC_DIR = join(process.cwd(), 'public')

/** Every site-absolute asset path referenced by content or résumé data. */
function collectAssetPaths(): { source: string; path: string }[] {
  const references: { source: string; path: string }[] = []
  const add = (source: string, path: string | undefined) => {
    if (path) references.push({ source, path })
  }

  for (const locale of locales) {
    for (const post of getBlogPosts(locale)) {
      add(`blog/${post.slug} (${locale}) cover`, post.cover)
    }

    for (const project of getProjects(locale)) {
      add(`projects/${project.slug} (${locale}) cover`, project.cover)
      add(
        `projects/${project.slug} (${locale}) backdrop`,
        project.coverBackdrop,
      )
      add(`projects/${project.slug} (${locale}) logo`, project.logo?.src)
      add(`projects/${project.slug} (${locale}) demo`, project.demo?.src)
      add(
        `projects/${project.slug} (${locale}) demo poster`,
        project.demo?.poster,
      )
      for (const screen of project.screens) {
        add(`projects/${project.slug} (${locale}) screen`, screen.image.src)
      }
      for (const decision of project.decisions) {
        add(
          `projects/${project.slug} (${locale}) decision`,
          decision.image?.src,
        )
        add(
          `projects/${project.slug} (${locale}) terminal backdrop`,
          decision.terminalBackdrop,
        )
      }
    }

    add(`about (${locale}) photo`, getAbout(locale).hero.photo.src)
    add(`home (${locale}) photo`, getDashboard(locale).hero.photo.src)
    for (const chapter of getJourneyChapters(locale)) {
      add(`journey/${chapter.id} (${locale})`, chapter.illustration?.src)
    }
  }

  for (const collection of [
    'content/blog',
    'content/projects',
    'content/legal',
  ]) {
    const directory = join(process.cwd(), collection)
    for (const file of readdirSync(directory).filter((name) =>
      name.endsWith('.mdx'),
    )) {
      const source = readFileSync(join(directory, file), 'utf8')
      // Both the MDX components (src="/…") and Markdown images (](/…)).
      const bodyAssets = [
        ...source.matchAll(/src=["'](\/[^"']+)["']/g),
        ...source.matchAll(/!\[[^\]]*\]\((\/[^)]+)\)/g),
      ].map(([, path]) => path!)

      for (const path of bodyAssets) {
        add(`${collection}/${file} body`, path)
      }
    }
  }

  return references
}

describe('referenced assets', () => {
  const references = collectAssetPaths()

  it('collects the assets the site actually references', () => {
    expect(references.length).toBeGreaterThan(0)
  })

  it('resolves every referenced asset to a file in public/', () => {
    // A mistyped path builds and deploys fine, then 404s in production.
    const missing = references.filter(
      ({ path }) => !existsSync(join(PUBLIC_DIR, path)),
    )

    expect(
      missing.map(({ source, path }) => `${source}: ${path}`),
      'referenced assets missing from public/',
    ).toEqual([])
  })

  it('keeps every screen within the byte budget, hidden tabs included', () => {
    // The build only weighs the images of the exported HTML, where a gallery
    // holds its first screen alone.
    const heavy = locales
      .flatMap((locale) => getProjects(locale))
      .flatMap((project) => project.screens.map(({ image }) => image.src))
      .filter(
        (src) =>
          statSync(join(PUBLIC_DIR, src)).size >
          responsiveImageConfig.maxVariantBytes,
      )

    expect(heavy).toEqual([])
  })

  it('keeps every referenced asset site-absolute', () => {
    // next/image and the responsive loader both resolve from the site root.
    for (const { source, path } of references) {
      expect(path.startsWith('/'), `${source}: ${path}`).toBe(true)
    }
  })
})
