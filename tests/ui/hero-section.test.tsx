import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HeroSection } from '@/features/home/ui/hero-section'

describe('HeroSection', () => {
  it('mutes the particle field behind the name and not behind the portrait', () => {
    render(<HeroSection />)

    const heading = screen.getByRole('heading', { name: /quentin\s+lecoq/i })
    const portrait = screen.getByAltText('Portrait de Quentin Lecoq')

    expect(heading).toBeInTheDocument()
    expect(heading.closest('[data-particle-muted]')).toBeInTheDocument()
    expect(portrait).toBeInTheDocument()
    expect(portrait.closest('[data-particle-muted]')).toBeNull()
  })

  it('exposes the eyebrow and the shortcut links to key pages', () => {
    render(<HeroSection />)

    expect(screen.getByText('software eats complexity')).toBeInTheDocument()
    expect(
      screen.getByText('Ingénieur. Maker. Lanceur compulsif de projets.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /De jour, je développe Mesh chez Safran\. Le reste du temps, j’explore l’agentique et l’open source/,
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /voir les projets/i }),
    ).toHaveAttribute('href', '/projects')
    expect(
      screen.getByRole('link', { name: /lire les écrits/i }),
    ).toHaveAttribute('href', '/blog')
    expect(
      screen.getByRole('link', { name: /en apprendre plus sur moi/i }),
    ).toHaveAttribute('href', '/about')
  })

  it('keeps shortcut underlines two pixels high throughout their animation', () => {
    render(<HeroSection />)

    const shortcuts = screen.getByRole('navigation', { name: 'Raccourcis' })
    const underlines = shortcuts.querySelectorAll(
      '[aria-hidden="true"].h-0\\.5',
    )

    expect(underlines).toHaveLength(3)
    for (const underline of underlines) {
      expect(underline).toHaveClass('w-0', 'transition-[width]')
      expect(underline).toHaveClass('group-hover:w-full')
      expect(underline).not.toHaveClass('scale-x-0', 'transition-transform')
    }
  })
})
