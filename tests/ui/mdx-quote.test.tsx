import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Quote } from '@/components/mdx/quote'
import { useMDXComponents } from '@/mdx-components'

describe('Quote', () => {
  it('keeps the attribution outside the quotation, in its figure caption', () => {
    render(
      <Quote author="Robert Schuman" source="Déclaration du 9 mai 1950">
        L’Europe ne se fera pas d’un coup.
      </Quote>,
    )

    const quote = screen.getByRole('blockquote')
    const figure = screen.getByRole('figure')

    expect(quote).toHaveTextContent('L’Europe ne se fera pas d’un coup.')
    expect(quote).not.toHaveTextContent('Robert Schuman')
    expect(figure).toContainElement(quote)
    expect(figure.querySelector('figcaption')).toHaveTextContent(
      'Robert Schuman, Déclaration du 9 mai 1950',
    )
    expect(screen.getByText('Déclaration du 9 mai 1950').tagName).toBe('CITE')
  })

  it('names the author alone when no work is given', () => {
    render(
      <Quote author="Napoléon Bonaparte">
        Dieu est du côté de la meilleure artillerie.
      </Quote>,
    )

    expect(
      screen.getByRole('figure').querySelector('figcaption'),
    ).toHaveTextContent(/^Napoléon Bonaparte$/)
    expect(screen.queryByRole('figure')?.querySelector('cite')).toBeNull()
  })

  it('is available to authored MDX without a local import', () => {
    expect(useMDXComponents({}).Quote).toBe(Quote)
  })
})
