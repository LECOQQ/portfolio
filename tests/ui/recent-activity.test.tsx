import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ActivityItem } from '@/features/activity/types'
import { RecentActivity } from '@/features/activity/ui/recent-activity'

const items: ActivityItem[] = [
  {
    id: 'github:qbit-ops:release:2',
    source: 'github',
    kind: 'release',
    project: 'qbit-ops',
    title: '📚 Know Your Library - Partie 1',
    description:
      'Restauration des métadonnées et fiabilisation des releases Docker.',
    version: 'v0.4.0',
    publishedAt: '2026-08-14T09:00:00Z',
    url: 'https://github.com/LECOQQ/qbit-ops/releases/tag/v0.4.0',
  },
  {
    id: 'github:qbit-ops:release:1',
    source: 'github',
    kind: 'release',
    project: 'qbit-ops',
    version: 'v0.3.0',
    publishedAt: '2026-08-02T09:00:00Z',
    url: 'https://github.com/LECOQQ/qbit-ops/releases/tag/v0.3.0',
  },
]

const itemWithTitleOnly: ActivityItem = {
  ...items[1]!,
  id: 'github:qbit-ops:release:title-only',
  title: 'Safer Docker tags',
}

const itemWithDescriptionOnly: ActivityItem = {
  ...items[1]!,
  id: 'github:qbit-ops:release:description-only',
  description: 'Une description éditoriale sans titre distant utile.',
}

/** The rows of the releases, under the row of the column headers. */
function releaseRows() {
  const table = screen.getByRole('table', {
    name: 'Dernières sorties publiques',
  })
  return within(table).getAllByRole('row').slice(1)
}

/** The cell of a row that holds the release itself, between the date and the project. */
function releaseCell(row: HTMLElement) {
  return within(row).getAllByRole('cell')[1]!
}

describe('RecentActivity', () => {
  it('renders nothing when no source returned usable activity', () => {
    const { container } = render(<RecentActivity items={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('renders the releases table with its columns, its row content and its link to all releases', () => {
    render(<RecentActivity items={items} />)

    const section = screen.getByRole('region', { name: 'sorties d’atelier' })
    const table = within(section).getByRole('table', {
      name: 'Dernières sorties publiques',
    })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Date', 'Sortie', 'Projet', 'Version'])

    const rows = releaseRows()
    expect(rows).toHaveLength(2)

    // What came out titles the row, without its emoji, and links out to
    // its notes upstream.
    const link = within(rows[0]!).getByRole('link', {
      name: 'Know Your Library - Partie 1',
    })
    expect(link).toHaveAttribute('href', items[0]!.url)
    expect(link).toHaveAttribute('target', '_blank')
    expect(within(rows[0]!).queryByText(/📚/)).not.toBeInTheDocument()
    expect(
      within(rows[0]!).getByText(
        'Restauration des métadonnées et fiabilisation des releases Docker.',
      ),
    ).toBeVisible()

    // The date, the project and the version each have their column, and a
    // phone, without the columns, reads them above the title.
    const cells = within(rows[0]!).getAllByRole('cell')
    expect(cells[0]).toHaveTextContent('14 août 2026')
    expect(cells[2]).toHaveTextContent('qbit-ops')
    expect(cells[3]).toHaveTextContent('v0.4.0')
    expect(
      within(cells[1]!).getByText('14 août 2026 · qbit-ops · v0.4.0'),
    ).toBeVisible()

    expect(
      within(section).getByRole('link', { name: 'Toutes les sorties' }),
    ).toHaveAttribute('href', '/activity')
    expect(
      within(section).queryByRole('link', { name: 'GitHub' }),
    ).not.toBeInTheDocument()
    expect(section).toHaveAttribute('data-particle-muted')

    const heading = within(section).getByRole('heading', {
      name: 'sorties d’atelier',
    })
    const allActivityLink = within(section).getByRole('link', {
      name: 'Toutes les sorties',
    })
    expect(heading.parentElement).toContainElement(allActivityLink)
    expect(heading.parentElement).toHaveClass('items-baseline')
  })

  it('shows the editorial lines a release has, and invents none', () => {
    render(
      <RecentActivity
        items={[itemWithTitleOnly, itemWithDescriptionOnly, items[1]!]}
      />,
    )

    const [withTitle, withDescription, bare] = releaseRows()

    // A title of its own, and no sentence under it: the phone line and the
    // title only.
    expect(
      within(withTitle!).getByRole('link', { name: 'Safer Docker tags' }),
    ).toBeVisible()
    expect(releaseCell(withTitle!).querySelectorAll('p')).toHaveLength(1)

    // No title: the project and the version title the row.
    expect(
      within(withDescription!).getByRole('link', { name: 'qbit-ops v0.3.0' }),
    ).toBeVisible()
    expect(
      within(withDescription!).getByText(
        'Une description éditoriale sans titre distant utile.',
      ),
    ).toBeVisible()

    // Nothing but the version: a title made of it, nothing invented.
    expect(
      within(bare!).getByRole('link', { name: 'qbit-ops v0.3.0' }),
    ).toBeVisible()
    expect(releaseCell(bare!).querySelectorAll('p')).toHaveLength(1)
  })

  it('drops the version an upstream release name repeats', () => {
    render(
      <RecentActivity
        items={[{ ...items[0]!, title: 'v0.4.0 - 📚 Know Your Library' }]}
      />,
    )

    expect(
      screen.getByRole('link', { name: 'Know Your Library' }),
    ).toBeVisible()
    expect(screen.queryByText(/v0\.4\.0 -/)).not.toBeInTheDocument()
  })

  it('mentions the fixes folded under a release', () => {
    render(
      <RecentActivity
        items={[{ ...items[0]!, patches: [items[1]!, items[1]!] }]}
      />,
    )

    const [row] = releaseRows()
    expect(
      within(within(row!).getAllByRole('cell')[3]!).getByText('+ 2 correctifs'),
    ).toBeVisible()
    expect(
      within(row!).getByText(
        '14 août 2026 · qbit-ops · v0.4.0 · + 2 correctifs',
      ),
    ).toBeVisible()
  })

  it('localizes the internal activity destination', () => {
    render(<RecentActivity items={items} locale="en-US" />)

    expect(screen.getByRole('link', { name: 'All releases' })).toHaveAttribute(
      'href',
      '/en/activity',
    )
  })
})
