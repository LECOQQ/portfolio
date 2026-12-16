import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import EnglishErrorPage from '@/app/(en)/error'
import ErrorPage from '@/app/(fr)/error'
import { metadata as englishNotFoundMetadata } from '@/app/(en-404)/en/404/page'
import NotFound, { metadata as notFoundMetadata } from '@/app/(fr)/not-found'
import { NOT_INDEXED_ROBOTS } from '@/lib/site-config'

describe('status pages', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('offers a path home from the not-found page', () => {
    render(<NotFound />)

    expect(
      screen.getByRole('heading', { name: 'Hors des cartes' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Retour à l’accueil' }),
    ).toHaveAttribute('href', '/')
  })

  it('clears the robots, canonical and social metadata inherited from the layout', () => {
    expect(notFoundMetadata).toMatchObject({
      title: 'Page introuvable',
      robots: null,
      openGraph: null,
      twitter: null,
    })
    expect(notFoundMetadata.alternates).toStrictEqual({})
  })

  it('gives the English 404 the robots of every other page kept out of the index', () => {
    expect(englishNotFoundMetadata.robots).toStrictEqual(NOT_INDEXED_ROBOTS)
  })

  it('lets the visitor retry after an unexpected error', () => {
    const reset = vi.fn()

    render(<ErrorPage error={new Error('failure')} reset={reset} />)
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))

    expect(reset).toHaveBeenCalledOnce()
  })

  it.each([
    ['French', ErrorPage],
    ['English', EnglishErrorPage],
  ])('reports the error behind the %s screen once', (_language, Page) => {
    const captureException = vi.fn()
    vi.stubGlobal('umami', { captureException })
    const error = new Error('failure')

    const { rerender } = render(<Page error={error} reset={vi.fn()} />)
    rerender(<Page error={error} reset={vi.fn()} />)

    expect(captureException).toHaveBeenCalledExactlyOnceWith(error)
  })

  it('keeps the error screen when the tracking script cannot report errors', () => {
    vi.stubGlobal('umami', {})

    render(<ErrorPage error={new Error('failure')} reset={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible()
  })
})
