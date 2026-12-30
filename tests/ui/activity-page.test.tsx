import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ActivityPage from '@/app/(fr)/activity/page'
import EnglishActivityPage from '@/app/(en)/en/activity/page'
import {
  getActivityHistory,
  getActivityJournal,
} from '@/features/activity/activity'
import { DEFAULT_LOCALE, ENGLISH_LOCALE } from '@/lib/i18n'
import { DEFAULT_PAGE_SIZE } from '@/lib/pagination'

describe('activity pages', () => {
  it('lists the journal newest first, one link per release', () => {
    const journal = getActivityJournal(DEFAULT_LOCALE)
    expect(journal.length).toBeGreaterThan(1)
    // Patches are folded: the journal holds fewer rows than the history.
    expect(journal.length).toBeLessThan(
      getActivityHistory(DEFAULT_LOCALE).length,
    )

    render(<ActivityPage />)

    expect(
      screen.getByRole('heading', { name: 'Sorties d’atelier' }),
    ).toBeVisible()
    expect(screen.getByText(`${journal.length} sorties`)).toBeVisible()

    const region = screen.getByRole('region', {
      name: 'Toutes les sorties publiques',
    })
    const links = within(within(region).getByRole('table')).getAllByRole('link')
    // The journal opens on its first page.
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      journal.slice(0, DEFAULT_PAGE_SIZE).map((item) => item.url),
    )
    expect(links[0]).toHaveAttribute('target', '_blank')
  })

  it('filters the journal by project', () => {
    const journal = getActivityJournal(DEFAULT_LOCALE)
    const project = journal.at(-1)!.project

    render(<ActivityPage />)

    fireEvent.click(screen.getByRole('button', { name: project }))

    const region = screen.getByRole('region', {
      name: 'Toutes les sorties publiques',
    })
    const shown = journal.filter((item) => item.project === project)
    expect(
      within(within(region).getByRole('table')).getAllByRole('link'),
    ).toHaveLength(shown.length)
    expect(screen.getByText(`${shown.length} sorties`)).toBeVisible()
  })

  it('hands the reader back to the projects the releases belong to', () => {
    render(<ActivityPage />)

    const backToProjects = screen.getByRole('link', {
      name: /retour aux projets/i,
    })
    expect(backToProjects).toHaveAttribute('href', '/projects')

    // Above the title, where the site puts every other back link.
    const heading = screen.getByRole('heading', { name: 'Sorties d’atelier' })
    expect(
      heading.compareDocumentPosition(backToProjects) &
        Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy()
  })

  it('renders the English page in English and declares its language', () => {
    render(<EnglishActivityPage />)

    expect(
      screen.getByRole('heading', { name: 'From the workshop' }),
    ).toBeVisible()
    expect(
      screen.getByRole('region', { name: 'All public releases' }),
    ).toBeInTheDocument()
    expect(
      screen
        .getByRole('heading', { name: 'From the workshop' })
        .closest('[lang]'),
    ).toHaveAttribute('lang', 'en-US')
  })

  it('translates the release entries it lists', () => {
    render(<EnglishActivityPage />)

    const english = getActivityHistory(ENGLISH_LOCALE).find(
      ({ version }) => version === 'v0.5.0',
    )
    expect(english?.description).toBeDefined()
    expect(screen.getByText(english!.description!)).toBeVisible()
  })
})
