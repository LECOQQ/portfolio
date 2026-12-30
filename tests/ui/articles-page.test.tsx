import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { publications } from '@/features/resume/application/publications'
import ArticlesPage, { metadata } from '@/app/(fr)/articles/page'
import EnglishArticlesPage, {
  metadata as englishArticlesMetadata,
} from '@/app/(en)/en/articles/page'

describe('ArticlesPage', () => {
  it('exposes canonical metadata', () => {
    expect(metadata).toMatchObject({
      title: 'Articles de recherche en instrumentation d’essais',
      alternates: { canonical: '/articles/' },
      openGraph: { url: '/articles/' },
    })
  })

  it('lists every paper, newest first, with its PDF', () => {
    render(<ArticlesPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Articles de recherche' }),
    ).toBeInTheDocument()
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows).toHaveLength(publications.length)
    // The year shows twice: in its column, and above the title for a phone.
    expect(within(rows[0]!).getAllByText('2025')).toHaveLength(2)
    // The public export points these links at the site: compare with the data, not a prefix.
    const pdfs = publications.flatMap((entry) => (entry.pdf ? [entry.pdf] : []))
    for (const link of screen.getAllByRole('link', { name: /PDF/ })) {
      expect(pdfs).toContain(link.getAttribute('href'))
    }
    expect(screen.getAllByRole('link', { name: /PDF/ })).toHaveLength(
      pdfs.length,
    )
  })

  it('sorts by year and filters by conference', () => {
    render(<ArticlesPage />)

    fireEvent.click(screen.getByRole('button', { name: /Trier par année/ }))
    const oldestFirst = screen.getAllByRole('row').slice(1)
    expect(within(oldestFirst[0]!).getAllByText('2021')).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'ITC' }))
    expect(screen.getAllByRole('row').slice(1)).toHaveLength(
      publications.filter((entry) => entry.conferenceAbbr === 'ITC').length,
    )
  })

  it('renders the English page in English and declares its language', () => {
    render(<EnglishArticlesPage />)

    expect(
      screen
        .getByRole('heading', { name: 'Research papers' })
        .closest('[lang]'),
    ).toHaveAttribute('lang', 'en-US')
    expect(englishArticlesMetadata).toMatchObject({
      alternates: { canonical: '/en/articles/' },
    })
  })
})
