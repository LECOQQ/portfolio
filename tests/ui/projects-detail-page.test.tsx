import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProjectDashboard } from '@/features/projects/ui/project-dashboard'
import { ProjectPage } from '@/features/projects/ui/project-page'
import { getProjectStaticParams } from '@/features/projects/application/project-metadata'
import {
  getProject,
  getProjects,
} from '@/features/projects/application/projects'
import { DEFAULT_LOCALE } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const messages = getUiMessages(DEFAULT_LOCALE)

describe('project detail page', () => {
  it('renders the header and the authored figures of a project with facts', async () => {
    const project = getProject('qbit-ops')
    expect(project).toBeDefined()
    expect(project!.indicators.length).toBeGreaterThan(0)

    render(await ProjectPage({ slug: 'qbit-ops' }))

    expect(
      screen.getByRole('heading', { level: 1, name: project!.title }),
    ).toBeInTheDocument()
    const figures = screen.getByRole('region', {
      name: messages.projects.figures,
    })
    for (const indicator of project!.indicators) {
      expect(within(figures).getByText(indicator.label)).toBeInTheDocument()
      expect(within(figures).getByText(indicator.value)).toBeInTheDocument()
    }
  })

  it('shows the release count and the latest version among the figures', async () => {
    const project = getProject('qbit-ops')
    expect(project?.version).toBeDefined()
    expect(project?.releaseCount).toBeGreaterThan(0)

    render(await ProjectPage({ slug: 'qbit-ops' }))

    const figures = screen.getByRole('region', {
      name: messages.projects.figures,
    })
    expect(
      within(figures).getByText(messages.projects.releaseCount),
    ).toBeInTheDocument()
    expect(
      within(figures).getByText(
        `${messages.projects.latestPrefix}v${project!.version}`,
      ),
    ).toBeInTheDocument()
  })

  it('links to the repository of the project in a new tab', async () => {
    const project = getProject('qbit-ops')
    expect(project?.link).toBeDefined()

    render(await ProjectPage({ slug: 'qbit-ops' }))

    const codeLink = screen.getByRole('link', { name: /voir le code/i })
    expect(codeLink).toHaveAttribute('href', project!.link)
    expect(codeLink).toHaveAttribute('target', '_blank')
  })

  it('omits the external link action when a project has none', () => {
    const project = { ...getProject('waitarr')!, link: undefined }

    render(<ProjectDashboard project={project}>{null}</ProjectDashboard>)

    expect(
      screen.queryByRole('link', { name: /voir le code/i }),
    ).not.toBeInTheDocument()
  })

  it('links the site of a project that has one, in the language of the sheet', async () => {
    const { unmount } = render(await ProjectPage({ slug: 'qbit-ops' }))
    expect(screen.getByRole('link', { name: 'Voir le site' })).toHaveAttribute(
      'href',
      'https://lecoqq.github.io/qbit-ops/fr/',
    )
    unmount()

    const withoutSite = { ...getProject('qbit-ops')!, site: undefined }
    render(<ProjectDashboard project={withoutSite}>{null}</ProjectDashboard>)
    // By text: a link without an address has no link role, and would go unseen.
    expect(screen.queryByText('Voir le site')).not.toBeInTheDocument()
  })

  it('names the project in the English link to its site', async () => {
    render(await ProjectPage({ slug: 'qbit-ops', locale: 'en-US' }))

    expect(
      screen.getByRole('link', { name: 'Want to learn more about qbit-ops?' }),
    ).toHaveAttribute('href', 'https://lecoqq.github.io/qbit-ops/')
  })

  it('links each mention of the project to where it was made', async () => {
    const project = getProject('qbit-ops')
    expect(project?.mentions.length).toBeGreaterThan(0)

    render(await ProjectPage({ slug: 'qbit-ops' }))

    for (const mention of project!.mentions) {
      const link = screen.getByRole('link', { name: mention.label })
      expect(link).toHaveAttribute('href', mention.href)
      expect(link).toHaveAttribute('target', '_blank')
    }
  })

  it('shows one screen of the application at a time, by its tab', async () => {
    const { screens } = getProject('qbit-ops')!
    expect(screens.length).toBeGreaterThan(1)

    render(await ProjectPage({ slug: 'qbit-ops' }))

    const tabs = within(
      screen.getByRole('tablist', { name: messages.projects.screens }),
    ).getAllByRole('tab')
    expect(tabs.map((tab) => tab.textContent)).toEqual(
      screens.map(({ name }) => name),
    )
    const panel = screen.getByRole('tabpanel', { name: screens[0]!.name })
    expect(within(panel).getByRole('img')).toHaveAccessibleName(
      screens[0]!.image.alt,
    )

    fireEvent.click(tabs[1]!)
    expect(
      within(
        screen.getByRole('tabpanel', { name: screens[1]!.name }),
      ).getByRole('img'),
    ).toHaveAccessibleName(screens[1]!.image.alt)

    // The arrows go round, and take the focus with them.
    fireEvent.keyDown(tabs[1]!, { key: 'ArrowLeft' })
    fireEvent.keyDown(tabs[0]!, { key: 'ArrowLeft' })
    expect(tabs.at(-1)).toHaveFocus()
    expect(tabs.at(-1)).toHaveAttribute('aria-selected', 'true')
  })

  it('leads each problem to the page that solves it', async () => {
    const { guides } = getProject('qbit-ops')!
    expect(guides.length).toBeGreaterThan(0)

    render(await ProjectPage({ slug: 'qbit-ops' }))

    for (const guide of guides) {
      expect(
        screen.getByRole('link', { name: `${guide.title} ${guide.body}` }),
      ).toHaveAttribute('href', guide.href)
    }
  })

  it('tells the why, the choices and what is under the hood', async () => {
    const project = getProject('qbit-ops')!

    render(await ProjectPage({ slug: 'qbit-ops' }))

    expect(
      screen.getByRole('heading', { name: messages.projects.why }),
    ).toBeInTheDocument()
    expect(screen.getByText(project.whyAnswer!)).toBeInTheDocument()

    const carousel = screen.getByRole('group', {
      name: messages.projects.decisions,
    })
    expect(
      carousel.querySelectorAll('[aria-roledescription="slide"]'),
    ).toHaveLength(project.decisions.length)
    // The composed visual names itself, as an image would.
    const agents = project.decisions.find(({ visual }) => visual)
    expect(
      within(carousel).getByRole('img', { name: agents!.visual!.alt }),
    ).toBeInTheDocument()

    const hood = screen.getByRole('heading', {
      name: messages.projects.underTheHood,
    })
    expect(hood).toBeInTheDocument()
    for (const highlight of project.highlights) {
      expect(
        screen.getByRole('heading', { name: highlight.title }),
      ).toBeInTheDocument()
    }
  })

  it('titles the latest releases section and links to the whole journal', async () => {
    render(await ProjectPage({ slug: 'qbit-ops' }))

    expect(
      screen.getByRole('heading', { name: messages.projects.latestReleases }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: messages.activity.allActivity }),
    ).toHaveAttribute('href', '/activity')
  })

  it('leaves out the latest releases for a project without a stream', () => {
    const project = { ...getProject('waitarr')!, releaseProject: undefined }

    render(<ProjectDashboard project={project}>{null}</ProjectDashboard>)

    expect(
      screen.queryByRole('heading', {
        name: messages.projects.latestReleases,
      }),
    ).not.toBeInTheDocument()
  })

  it('shows a composed illustration in place of a demo', () => {
    const project = getProject('waitarr')!
    expect(project.demo).toBeUndefined()
    expect(project.illustration).toBeDefined()

    render(<ProjectDashboard project={project}>{null}</ProjectDashboard>)

    expect(
      screen.getByRole('img', { name: project.illustration!.alt }),
    ).toBeInTheDocument()
  })

  it('leaves out behind the scenes when the sheet has no body', () => {
    const project = getProject('waitarr')!
    expect(project.hasBody).toBe(false)

    render(<ProjectDashboard project={project}>{null}</ProjectDashboard>)

    expect(
      screen.queryByRole('heading', {
        name: messages.projects.behindTheScenes,
      }),
    ).not.toBeInTheDocument()
  })

  it('renders the project cover when it has neither demo nor illustration', () => {
    const project = {
      ...getProject('waitarr')!,
      demo: undefined,
      illustration: undefined,
      cover: '/images/projects/homelab/homelab.webp',
      coverAlt: 'A cover',
    }

    render(<ProjectDashboard project={project}>{null}</ProjectDashboard>)

    expect(
      screen.getByRole('img', { name: 'A cover' }).getAttribute('src'),
    ).toContain(encodeURIComponent(project.cover))
  })

  it('keeps every draft out of the site', () => {
    const directory = join(process.cwd(), 'content/projects')
    // Read from the files, so the test holds whichever sheets are drafts.
    const drafts = readdirSync(directory)
      .filter((file) => /^[^.]+\.mdx$/.test(file))
      .filter((file) =>
        /^draft: true$/m.test(readFileSync(join(directory, file), 'utf8')),
      )
      .map((file) => file.replace(/\.mdx$/, ''))
    const slugs = getProjects().map(({ slug }) => slug)
    const params = getProjectStaticParams()

    for (const slug of drafts) {
      expect(slugs).not.toContain(slug)
      expect(params).not.toContainEqual({ slug })
    }
  })
})
