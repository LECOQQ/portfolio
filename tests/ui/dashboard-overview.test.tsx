import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DashboardOverview } from '@/features/home/ui/dashboard-overview'
import { getFeaturedProjects } from '@/features/projects/application/projects'
import type { ActivityItem } from '@/features/activity/types'

const activityItem: ActivityItem = {
  id: 'github:qbit-ops:release:42',
  source: 'github',
  kind: 'release',
  project: 'qbit-ops',
  title: 'Know Your Library',
  version: 'v0.4.0',
  publishedAt: '2026-08-13T19:15:13Z',
  url: 'https://github.com/LECOQQ/qbit-ops/releases/tag/v0.4.0',
}

describe('DashboardOverview', () => {
  it('renders the three highlighted portfolio sections', () => {
    render(<DashboardOverview />)

    const overview = screen.getByRole('region', {
      name: 'Aperçu du portfolio',
    })

    for (const title of [
      'expériences récentes',
      'projets sélectionnés',
      'derniers écrits',
    ]) {
      expect(
        within(overview).getByRole('heading', { name: title }),
      ).toBeInTheDocument()
    }
  })

  it('links each card to its complete section', () => {
    render(<DashboardOverview />)

    expect(
      screen.getByRole('link', { name: /voir le parcours complet/i }),
    ).toHaveAttribute('href', '/about')
    expect(
      screen.getByRole('link', { name: /tous les projets/i }),
    ).toHaveAttribute('href', '/projects')
    expect(
      screen.getByRole('link', { name: /tous les écrits/i }),
    ).toHaveAttribute('href', '/blog')
  })

  it('shows the two most recent experiences as a career timeline', () => {
    render(<DashboardOverview />)

    const timeline = screen.getByRole('list', {
      name: 'Expériences professionnelles récentes',
    })
    const experiences = within(timeline).getAllByRole('listitem')

    expect(experiences).toHaveLength(2)
    expect(within(timeline).getByText('depuis mars 2026')).toBeVisible()
    expect(within(timeline).getByText('2022 - 2026')).toBeVisible()
    expect(within(timeline).queryByText('ACTUEL')).not.toBeInTheDocument()
    expect(within(timeline).getByText('Chief Product Officer')).toBeVisible()
    expect(within(timeline).getByText('Mesh · Safran')).toBeVisible()
    expect(
      within(timeline).getByText(
        'Lauréat de la saison 7 de We Love Intrapreneurs',
      ),
    ).toBeVisible()
    expect(
      within(timeline).queryByText(/Programme We Love Intrapreneurs/),
    ).not.toBeInTheDocument()
    expect(within(timeline).getByText('Ingénieur Innovation')).toBeVisible()
    expect(
      within(timeline).queryByText('Stagiaire Ingénieur Innovation'),
    ).not.toBeInTheDocument()
  })

  it('aligns selected project media and content on the section column', () => {
    render(<DashboardOverview />)

    const [project] = getFeaturedProjects(2)
    expect(project).toBeDefined()

    const stretchedLink = screen.getByRole('link', { name: project!.title })
    const card = stretchedLink.parentElement
    const media = stretchedLink.nextElementSibling
    // Found by its title: a mascot may sit between the media and the content.
    const content = screen
      .getAllByText(project!.title)
      .find((element) => element.tagName === 'P')?.parentElement

    // The card does not clip, so a mascot can stand out of its corner; the
    // media rounds itself, in the 16:9 of the covers and illustrations.
    expect(card).toHaveClass('rounded-xl')
    expect(card).not.toHaveClass('overflow-hidden', '-mx-2', 'px-2', 'py-2')
    expect(media).toHaveClass(
      'aspect-video',
      'w-full',
      'overflow-hidden',
      'rounded-xl',
    )
    expect(media).not.toHaveClass('border')
    expect(content).toHaveClass('pt-3', 'pb-2')
    expect(content).not.toHaveClass('px-2')
  })

  it('places public activity between selected projects and recent writing', () => {
    render(<DashboardOverview activityItems={[activityItem]} />)

    const overview = screen.getByRole('region', {
      name: 'Aperçu du portfolio',
    })
    const headings = within(overview)
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)

    expect(headings).toEqual([
      'expériences récentes',
      'projets sélectionnés',
      'sorties d’atelier',
      'derniers écrits',
    ])
  })
})
