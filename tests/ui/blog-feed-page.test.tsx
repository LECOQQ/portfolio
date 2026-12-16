import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EnglishFeedRoute, {
  metadata as englishMetadata,
} from '@/app/(en)/en/blog/feed/page'
import FrenchFeedRoute, {
  metadata as frenchMetadata,
} from '@/app/(fr)/blog/feed/page'
import { getBlogPosts } from '@/features/blog/application/posts'
import { BlogFeedPage } from '@/features/blog/ui/blog-feed-page'
import { BlogPage } from '@/features/blog/ui/blog-page'
import { ENGLISH_LOCALE } from '@/lib/i18n'
import { Footer } from '@/ui/footer'

describe('RSS icons', () => {
  it.each([
    [undefined, '/blog/feed', 'S’abonner au flux RSS'],
    [ENGLISH_LOCALE, '/en/blog/feed', 'Subscribe to the RSS feed'],
  ])('lead the blog header (%s) to the feed page', (locale, href, name) => {
    render(<BlogPage {...(locale ? { locale } : {})} />)

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
  })

  it.each([
    [undefined, '/blog/feed', 'Flux RSS'],
    [ENGLISH_LOCALE, '/en/blog/feed', 'RSS feed'],
  ])('lead the footer (%s) to the feed page', (locale, href, name) => {
    render(<Footer {...(locale ? { locale } : {})} />)

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
  })
})

describe('feed page', () => {
  const writeText = vi.fn()

  beforeEach(() => {
    writeText.mockReset()
    Object.assign(navigator, { clipboard: { writeText } })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    [undefined, 'https://quentinlecoq.fr/blog/rss.xml', 'Flux RSS', 'Écrits'],
    [
      ENGLISH_LOCALE,
      'https://quentinlecoq.fr/en/blog/rss.xml',
      'RSS feed',
      'Writing',
    ],
  ])(
    'shows the eyebrow, the title and the absolute feed address of its language (%s)',
    (locale, feed, eyebrow, title) => {
      render(<BlogFeedPage {...(locale ? { locale } : {})} />)

      expect(screen.getByText(eyebrow)).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title)
      expect(screen.getByText(feed)).toBeInTheDocument()
    },
  )

  it.each([
    [undefined, '/blog'],
    [ENGLISH_LOCALE, '/en/blog'],
  ])(
    'lists every article with its date, title link and abstract (%s)',
    (locale, prefix) => {
      render(<BlogFeedPage {...(locale ? { locale } : {})} />)

      const rows = within(screen.getByRole('table'))
        .getAllByRole('row')
        .slice(1)
      const posts = getBlogPosts(locale ?? 'fr-FR')

      expect(rows).toHaveLength(posts.length)
      for (const [index, post] of posts.entries()) {
        const row = within(rows[index]!)

        expect(row.getByRole('link', { name: post.title })).toHaveAttribute(
          'href',
          `${prefix}/${post.slug}`,
        )
        // Once in the date column, once above the title for a phone.
        expect(row.getAllByText(post.publishedAtLabel)).toHaveLength(2)
        expect(row.getByText(post.description)).toBeInTheDocument()
      }
    },
  )

  it('keeps the explanations and reader links off the page', () => {
    render(<BlogFeedPage />)

    expect(screen.queryByText(/NetNewsWire|Feedly|Inoreader/)).toBeNull()
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
  })

  it('copies the address and says so', async () => {
    writeText.mockResolvedValueOnce(undefined)
    render(<BlogFeedPage />)

    fireEvent.click(screen.getByRole('button', { name: /Copier/ }))

    expect(writeText).toHaveBeenCalledWith(
      'https://quentinlecoq.fr/blog/rss.xml',
    )
    expect(
      await screen.findByText('Adresse du flux copiée dans le presse-papiers.'),
    ).toBeInTheDocument()
  })

  it('serves the page on both routes, with the feed of the route language', () => {
    const french = render(<FrenchFeedRoute />)
    expect(
      french.getByText('https://quentinlecoq.fr/blog/rss.xml'),
    ).toBeInTheDocument()
    french.unmount()

    render(<EnglishFeedRoute />)
    expect(
      screen.getByText('https://quentinlecoq.fr/en/blog/rss.xml'),
    ).toBeInTheDocument()
  })

  it('declares the feed of its language for auto-discovery', () => {
    expect(frenchMetadata.alternates?.types).toMatchObject({
      'application/rss+xml': '/blog/rss.xml',
    })
    expect(englishMetadata.alternates?.types).toMatchObject({
      'application/rss+xml': '/en/blog/rss.xml',
    })
  })
})
