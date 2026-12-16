import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import { describe, expect, it, vi } from 'vitest'
import { getProjectReleases } from '@/features/activity/activity'
import { getProjects } from '@/features/projects/application/projects'
import { getProjectFigures } from '@/features/projects/ui/project-figures'
import { splitFrontmatter } from '@/lib/content-frontmatter'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

function readProjectFrontmatter(): Record<string, unknown>[] {
  const directory = join(process.cwd(), 'content/projects')

  return readdirSync(directory)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const source = readFileSync(join(directory, file), 'utf8')
      const { yaml } = splitFrontmatter(source)

      return { file, ...(parseYaml(yaml) as Record<string, unknown>) }
    })
}

describe('project releases', () => {
  const frontmatter = readProjectFrontmatter()

  it('reads the project sheets', () => {
    expect(frontmatter.length).toBeGreaterThan(0)
  })

  it('never restates a version a release stream already carries', () => {
    // The two would drift the moment a release ships.
    const duplicated = frontmatter
      .filter((sheet) => sheet.releaseProject && sheet.version)
      .map((sheet) => sheet.file)

    expect(
      duplicated,
      'sheets holding both releaseProject and version',
    ).toEqual([])
  })

  it('points every declared release stream at a real one', () => {
    for (const sheet of frontmatter) {
      if (!sheet.releaseProject) continue

      expect(
        getProjectReleases(sheet.releaseProject as string),
        `${sheet.file} declares an unknown release stream`,
      ).toBeDefined()
    }
  })

  it('shows the latest released version on every sheet with a stream', () => {
    // The stream key is the repository name, whose case a slug may not keep.
    const streams = new Map(
      frontmatter.map((sheet) => [
        String(sheet.file).replace(/\.mdx$/, ''),
        sheet.releaseProject as string | undefined,
      ]),
    )
    const released = getProjects().filter(({ releasesUrl }) => releasesUrl)
    expect(released.length).toBeGreaterThan(0)

    for (const project of released) {
      const releases = getProjectReleases(streams.get(project.slug) ?? '')
      expect(releases, project.slug).toBeDefined()
      // Stored as `v0.5.0` upstream, rendered as `v` plus the bare version.
      expect(project.version).toBe(releases!.latest.version?.replace(/^v/, ''))
      expect(project.releasesUrl).toBe(releases!.url)
    }
  })

  it('derives the same version in both locales', () => {
    const french = getProjects(DEFAULT_LOCALE).map(
      ({ slug, version }) => `${slug}:${version}`,
    )
    const english = getProjects(ENGLISH_LOCALE).map(
      ({ slug, version }) => `${slug}:${version}`,
    )

    expect(english).toEqual(french)
  })

  it('addresses the releases page from the source the project is tracked at', async () => {
    vi.resetModules()
    vi.doMock('@/features/activity/config', () => ({
      activitySources: [
        { type: 'github', owner: 'elsewhere', repo: 'qbit-ops' },
      ],
    }))
    const { getProjectReleases: read } =
      await import('@/features/activity/activity')

    expect(read('qbit-ops')).toMatchObject({
      forge: 'GitHub',
      url: 'https://github.com/elsewhere/qbit-ops/releases',
    })
    vi.doUnmock('@/features/activity/config')
    vi.resetModules()
  })

  it('names the forge of the source on the star count, in each locale', () => {
    for (const locale of [DEFAULT_LOCALE, ENGLISH_LOCALE]) {
      const messages = getUiMessages(locale).projects
      const project = getProjects(locale).find(
        ({ stars }) => stars !== undefined,
      )
      expect(project?.forge).toBe('GitHub')

      const label = (forge: string) =>
        getProjectFigures({ ...project!, forge }, messages).find(
          ({ value }) => value === String(project!.stars),
        )?.label

      expect(label('GitHub')).toBe(
        locale === DEFAULT_LOCALE ? 'Étoiles GitHub' : 'GitHub stars',
      )
      expect(label('Codeberg')).toBe(
        locale === DEFAULT_LOCALE ? 'Étoiles Codeberg' : 'Codeberg stars',
      )
    }
  })
})
