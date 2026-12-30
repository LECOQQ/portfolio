import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { metadata } from '@/app/(fr)/about/page'
import { AboutPage } from '@/features/resume/ui/about-page'

describe('AboutPage', () => {
  it('exposes canonical metadata', () => {
    expect(metadata).toMatchObject({
      title: 'Parcours, de l’embarqué à la stratégie produit',
      alternates: {
        canonical: '/about/',
        types: { 'application/rss+xml': '/blog/rss.xml' },
      },
      openGraph: {
        title: 'Parcours, de l’embarqué à la stratégie produit - Quentin Lecoq',
        url: '/about/',
      },
      twitter: {
        title: 'Parcours, de l’embarqué à la stratégie produit - Quentin Lecoq',
      },
    })
  })

  it('renders the hero header and its key figures, without the traits', () => {
    render(<AboutPage />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Du signal au produit',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('list', { name: 'Distinctions et chiffres clés' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Lauréat')).toBeInTheDocument()
    expect(screen.getByText('We Love Intrapreneurs S7')).toBeInTheDocument()
    expect(screen.getByText(/Inventions déclarées/)).toBeInTheDocument()
    expect(
      screen.queryByRole('list', { name: 'Ce qui me définit' }),
    ).not.toBeInTheDocument()
  })

  it('renders the journey highlights section', () => {
    render(<AboutPage />)

    expect(
      screen.getByRole('list', {
        name: 'Trois chapitres du parcours professionnel',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Du système au produit')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Demander le CV complet' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /CV complet/i })).toBeNull()
  })

  it('renders the skills playground section', () => {
    render(<AboutPage />)

    expect(screen.getByText('Ce que je sais faire')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Quatre terrains, de la stratégie produit jusqu’au silicium.',
      ),
    ).toBeInTheDocument()
    const domains = screen.getByRole('list', {
      name: 'Domaines de compétences',
    })
    // The domains are not steps: no numbers.
    expect(within(domains).queryByText('01')).not.toBeInTheDocument()
    expect(within(domains).getAllByRole('heading', { level: 3 })).toHaveLength(
      4,
    )
    expect(screen.getByText('Produit & Stratégie')).toBeInTheDocument()
    expect(
      screen.getByText(/Donner une direction au produit/),
    ).toBeInTheDocument()
    expect(
      within(domains).getByRole('heading', { name: 'Systèmes embarqués' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Product discovery')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Workflows modernes : agentique, CI/CD et automatisation.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Agentique')).toBeInTheDocument()
    expect(within(domains).getByText('Codex')).toBeInTheDocument()
    expect(within(domains).getByText('Claude Code')).toBeInTheDocument()
    expect(screen.getByText('Homelab')).toBeInTheDocument()
    expect(within(domains).getByText('Linux')).toBeInTheDocument()
    expect(screen.queryByText('macOS')).not.toBeInTheDocument()
    expect(screen.getByText('3D Printing')).toBeInTheDocument()
  })

  it('renders education, recent publications and interests as landmarks', () => {
    render(<AboutPage />)

    expect(screen.getByText('repères')).toBeInTheDocument()
    expect(
      screen.getByText('Formation, publications et à-côtés.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('list', { name: 'Diplômes principaux' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Formation complémentaire/)).toBeInTheDocument()
    expect(
      screen.getByRole('list', { name: 'Dernières publications' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Explorer les publications' }),
    ).toHaveAttribute('href', '/articles')
    expect(
      screen.getByText(
        /Facilitating Advanced Real-Time Data Processing Through Auto-Coding/,
      ),
    ).not.toHaveClass('line-clamp-2')
    expect(
      screen.queryByText('European Test and Telemetry Conference'),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Low-Carbon Aircraft: Impacts on Instrumentation/),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: /Facilitating Advanced Real-Time Data Processing Through Auto-Coding/,
      }),
    ).toHaveAttribute(
      'href',
      'https://conference-ettc.org/ettc-2025/program/abstracts/',
    )
    const latestPublication = screen.getByRole('link', {
      name: /Facilitating Advanced Real-Time Data Processing Through Auto-Coding/,
    })
    const latestPublicationMeta = latestPublication.querySelector(
      '[data-publication-meta]',
    )
    expect(
      within(latestPublicationMeta as HTMLElement).getByText('2025'),
    ).toBeVisible()
    expect(
      within(latestPublicationMeta as HTMLElement).getByText('Voir l’abstract'),
    ).toBeVisible()
    // Two publications only, so the three columns keep the same height.
    expect(
      screen.queryByRole('link', { name: /How to Reconcile COTS Components/ }),
    ).not.toBeInTheDocument()
    const landmarksSection = screen.getByRole('region', { name: 'repères' })
    expect(
      landmarksSection.querySelectorAll('[data-landmark-separator]'),
    ).toHaveLength(2)
    for (const separator of landmarksSection.querySelectorAll(
      '[data-landmark-separator]',
    )) {
      expect(separator).toHaveClass('lg:hidden')
    }
    expect(
      within(landmarksSection).getByRole('list', {
        name: 'Centres d’intérêt',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Jeux de stratégie')).toBeInTheDocument()
    expect(screen.getByText('4X, Grande Stratégie, RTS.')).toBeInTheDocument()
    expect(screen.queryByText('Atelier')).not.toBeInTheDocument()
  })

  it('renders the English page in English, on the English routes', () => {
    render(<AboutPage locale="en-US" />)

    expect(
      screen.getByRole('link', { name: 'Explore the publications' }),
    ).toHaveAttribute('href', '/en/articles')
    expect(
      screen.getByRole('heading', { name: 'From signal to product' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Invention disclosures')).toBeInTheDocument()
    expect(
      screen.getByRole('list', { name: 'Skill domains' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('list', {
        name: 'Three chapters of the professional journey',
      }),
    ).toBeInTheDocument()
  })
})
