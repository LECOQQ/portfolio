import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { KeyFigure } from '@/components/mdx/key-figure'
import Callouts from '@/features/dev-tools/editorial-samples/callouts.mdx'
import Details from '@/features/dev-tools/editorial-samples/details.mdx'
import Footnotes from '@/features/dev-tools/editorial-samples/footnotes.mdx'

describe('editorial blocks', () => {
  it('renders GitHub alerts as notes, not quotations', () => {
    const { container } = render(<Callouts />)
    const callouts = screen.getAllByRole('note')

    expect(callouts.map((callout) => callout.dataset.callout)).toEqual([
      'note',
      'warning',
    ])
    expect(callouts[1]).toHaveTextContent('Attention')
    expect(screen.queryByRole('blockquote')).toBeNull()
    expect(container).not.toHaveTextContent('[!')
  })

  it('ends on one localized notes section, with calls and ways back', () => {
    const { container } = render(<Footnotes />)
    const headings = container.querySelectorAll('h2')
    const calls = container.querySelectorAll('a[data-footnote-ref]')
    const backs = container.querySelectorAll('a[data-footnote-backref]')

    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveAttribute('id', 'footnote-label')
    expect(headings[0]).toHaveTextContent('Notes')
    expect(calls).toHaveLength(2)
    for (const call of calls) {
      expect(call).toHaveAttribute('aria-describedby', 'footnote-label')
    }
    expect(backs).toHaveLength(2)
    expect(backs[0]).not.toHaveAttribute('aria-label')
    expect(backs[0]).toHaveTextContent('Retour à l’appel de note 1')
    expect(backs[1]).toHaveTextContent('Back to reference 2')
  })

  it('keeps a disclosure native, closed, with its summary', () => {
    const { container } = render(<Details />)
    const details = container.querySelector('details')

    expect(details).not.toBeNull()
    expect(details).not.toHaveAttribute('open')
    expect(details?.querySelector('summary')).toHaveTextContent(
      'Le journal complet de la synchronisation',
    )
  })

  it('sets a key figure with its unit and legend', () => {
    render(
      <KeyFigure value="50" unit="torrents">
        Une légende.
      </KeyFigure>,
    )
    const figure = screen.getByRole('figure')

    expect(figure).toHaveTextContent('50 torrents')
    expect(figure.querySelector('figcaption')).toHaveTextContent('Une légende.')
  })
})
