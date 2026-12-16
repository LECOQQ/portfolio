import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProjectsPage } from '@/features/projects/ui/projects-page'
import { getProjects } from '@/features/projects/application/projects'
import { getProjectStatusLabels } from '@/features/projects/ui/project-status'
import { ProjectsIndex } from '@/features/projects/ui/projects-index'

describe('projects page', () => {
  it('shows the releases as their own block after the catalogue', () => {
    render(<ProjectsPage />)

    // Shown as content rather than a bare link: the rows carry a version and
    // a date, so they cannot read as one more project card.
    const releases = screen.getByRole('table', {
      name: 'Dernières sorties publiques',
    })
    expect(within(releases).getAllByRole('link').length).toBeGreaterThan(0)
    expect(
      screen.getByRole('link', { name: /toutes les sorties/i }),
    ).toHaveAttribute('href', '/activity')

    const catalogue = screen.getByRole('list', {
      name: 'Catalogue des projets',
    })
    expect(
      catalogue.compareDocumentPosition(releases) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('highlights the spotlight project in the hero', () => {
    const projects = getProjects()
    const spotlightProject = projects.find((project) => project.spotlight)
    expect(spotlightProject).toBeDefined()

    render(<ProjectsPage />)

    const spotlightLink = screen.getByRole('link', {
      name: `Voir le projet à la une : ${spotlightProject!.title}`,
    })
    expect(spotlightLink).toHaveAttribute(
      'href',
      `/projects/${spotlightProject!.slug}`,
    )
    expect(
      screen
        .getByRole('heading', { name: 'Projets' })
        .closest('[data-particle-muted]'),
    ).toContainElement(spotlightLink)
  })

  it('lists every project but the spotlight one in the catalogue grid', () => {
    const projects = getProjects()
    const spotlight = projects.find((project) => project.spotlight)
    const listed = projects.filter((project) => project !== spotlight)

    render(<ProjectsPage />)

    const catalogue = screen.getByRole('list', {
      name: 'Catalogue des projets',
    })
    expect(within(catalogue).getAllByRole('listitem')).toHaveLength(
      Math.min(12, listed.length),
    )
    const word = listed.length === 1 ? 'projet' : 'projets'
    expect(screen.getByText(`${listed.length} ${word}`)).toBeInTheDocument()
  })

  it('pages a catalogue longer than a page', () => {
    const projects = getProjects()
    const lastProject = projects.at(-1)
    expect(lastProject).toBeDefined()

    const extraProjects = Array.from(
      { length: 13 - projects.length },
      (_, n) => ({
        ...lastProject!,
        slug: `projet-supplementaire-${n}`,
        title: `Projet supplémentaire ${n}`,
        publishedAt: '2026-01-01',
      }),
    )

    render(<ProjectsIndex projects={[...projects, ...extraProjects]} />)

    const catalogue = () =>
      within(
        screen.getByRole('list', { name: 'Catalogue des projets' }),
      ).getAllByRole('listitem')
    expect(catalogue()).toHaveLength(12)

    fireEvent.click(screen.getByRole('link', { name: 'Page 2' }))
    expect(catalogue()).toHaveLength(1)
    window.history.replaceState(null, '', '/')
  })

  it('filters the catalogue by type and by status', () => {
    const published = getProjects()
    const typeTarget = published[0]!
    // Every published project is open source today: one of another type is
    // made from a real one, so the type filter has something to take away.
    const other = {
      ...typeTarget,
      slug: 'autre',
      title: 'Autre',
      type: 'infrastructure' as const,
      typeLabel: 'Infrastructure',
      status: 'done' as const,
    }
    const projects = [...published, other]

    render(<ProjectsIndex projects={projects} />)

    const catalogue = screen.getByRole('list', {
      name: 'Catalogue des projets',
    })

    fireEvent.click(screen.getByRole('button', { name: typeTarget.typeLabel }))
    const typeFilteredCount = projects.filter(
      (project) => project.type === typeTarget.type,
    ).length
    expect(within(catalogue).getAllByRole('listitem')).toHaveLength(
      Math.min(3, typeFilteredCount),
    )
    expect(
      within(catalogue).getByRole('link', { name: typeTarget.title }),
    ).toBeInTheDocument()
    expect(
      within(catalogue).queryByRole('link', { name: other.title }),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Tous' }))

    const statusFilter = screen.getByRole('combobox', {
      name: 'Filtrer par statut',
    })
    fireEvent.click(statusFilter)
    for (const label of ['Terminé', 'Maintenu']) {
      expect(screen.getByRole('option', { name: label })).toBeInTheDocument()
    }
    // Only the statuses a project carries are offered.
    for (const label of ['En cours de développement', 'En pause']) {
      expect(
        screen.queryByRole('option', { name: label }),
      ).not.toBeInTheDocument()
    }

    const statusTarget = projects[0]!
    const statusFilteredCount = projects.filter(
      (project) => project.status === statusTarget.status,
    ).length
    fireEvent.click(
      screen.getByRole('option', {
        name: getProjectStatusLabels()[statusTarget.status],
      }),
    )
    expect(within(catalogue).getAllByRole('listitem')).toHaveLength(
      Math.min(3, statusFilteredCount),
    )
  })

  it('shows the release version next to the status when a project has one', () => {
    const versioned = getProjects().find(
      (project) => project.version && !project.spotlight,
    )
    expect(versioned).toBeDefined()
    // Every published project ships releases today: an unversioned one is
    // made from a real one.
    const unversioned = {
      ...versioned!,
      slug: 'sans-version',
      title: 'Sans version',
      version: undefined,
    }

    render(<ProjectsIndex projects={[versioned!, unversioned]} />)

    expect(screen.getAllByText(`v${versioned!.version}`)).toHaveLength(1)
    expect(screen.queryByText('vundefined')).not.toBeInTheDocument()
  })
})
