import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { ActivityItem } from '@/features/activity/types'
import { ActivityLog } from '@/features/activity/ui/activity-log'

function releases(count: number): ActivityItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `release-${index}`,
    source: 'github' as const,
    kind: 'release' as const,
    project: 'demo',
    version: `v0.${index}.0`,
    publishedAt: `2026-01-${String(count - index).padStart(2, '0')}T00:00:00Z`,
    url: `https://example.com/release-${index}`,
  }))
}

/** Releases alternating between two projects, "demo" first. */
function twoProjects(count: number): ActivityItem[] {
  return releases(count).map((item, index) => ({
    ...item,
    project: index % 2 === 0 ? 'demo' : 'other',
  }))
}

/** The rows of the releases, under the row of the column headers. */
function visibleRows() {
  return within(screen.getByRole('table')).getAllByRole('row').slice(1)
}

describe('ActivityLog', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/')
    window.localStorage.clear()
  })

  it('shows every release and no control while they fit a page', () => {
    render(<ActivityLog items={releases(6)} />)

    expect(visibleRows()).toHaveLength(6)
    expect(screen.getByText('6 sorties')).toBeVisible()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('pages a longer history', () => {
    render(<ActivityLog items={releases(24)} />)

    expect(visibleRows()).toHaveLength(12)
    expect(screen.getByText('24 sorties')).toBeVisible()

    fireEvent.click(screen.getByRole('link', { name: 'Page 2' }))

    expect(visibleRows()).toHaveLength(12)
    expect(screen.getByRole('link', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('puts the counter above the table, as the other indexes do', () => {
    render(<ActivityLog items={releases(6)} />)

    const counter = screen.getByText('6 sorties')
    expect(
      screen.getByRole('table').compareDocumentPosition(counter) &
        Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy()
  })

  it('goes back to the first page when the filter changes', () => {
    window.localStorage.setItem('index-page-size', '6')
    const items = releases(13).map((item, index) => ({
      ...item,
      project: index % 2 === 0 ? 'demo' : 'other',
    }))
    render(<ActivityLog items={items} />)

    fireEvent.click(screen.getByRole('link', { name: 'Page 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'demo' }))

    // Seven releases of demo: six on the first page, where the reader lands.
    expect(visibleRows()).toHaveLength(6)
    expect(screen.getByText('7 sorties')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Tout' }))

    expect(visibleRows()).toHaveLength(6)
    expect(screen.getByText('13 sorties')).toBeVisible()
  })

  it('keeps the project filter in the address and drops the page', () => {
    window.localStorage.setItem('index-page-size', '6')
    render(<ActivityLog items={twoProjects(13)} />)

    fireEvent.click(screen.getByRole('link', { name: 'Page 2' }))
    expect(window.location.search).toBe('?page=2')
    fireEvent.click(screen.getByRole('button', { name: 'demo' }))

    expect(window.location.search).toBe('?project=demo')
  })

  it('opens a shared link on the same project and page', () => {
    window.localStorage.setItem('index-page-size', '6')
    window.history.replaceState(null, '', '/?project=demo&page=2')
    render(<ActivityLog items={twoProjects(13)} />)

    expect(screen.getByRole('button', { name: 'demo' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('7 sorties')).toBeVisible()
    expect(visibleRows()).toHaveLength(1)
  })

  it('ignores a project it does not know', () => {
    window.history.replaceState(null, '', '/?project=nope')
    render(<ActivityLog items={twoProjects(13)} />)

    expect(screen.getByText('13 sorties')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Tout' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('names its table and its columns', () => {
    render(<ActivityLog items={releases(3)} />)

    const table = screen.getByRole('table', { name: 'Catalogue des sorties' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Date', 'Sortie', 'Projet', 'Version'])
  })

  it('announces an empty history rather than an empty list', () => {
    render(<ActivityLog items={[]} />)

    expect(
      screen.getByText('Aucune sortie publique recensée pour l’instant.'),
    ).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
