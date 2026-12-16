import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BlogPage } from '@/features/blog/ui/blog-page'
import BlogPostPage, {
  generateMetadata,
  generateStaticParams,
} from '@/app/(fr)/blog/[slug]/page'
import { getBlogPosts } from '@/features/blog/application/posts'
import { BlogIndex } from '@/features/blog/ui/blog-index'
import { RecentPosts } from '@/features/blog/ui/recent-posts'
import { getBlogPostTypeLabels } from '@/features/blog/application/post-types'

describe('blog pages', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    window.history.replaceState(null, '', '/')
    window.localStorage.clear()
  })

  it('highlights the latest article and lists the others on the first page', () => {
    const posts = getBlogPosts()
    const latestPost = posts[0]
    expect(latestPost).toBeDefined()

    render(<BlogPage />)

    const featuredLink = screen.getByRole('link', {
      name: `Lire l’article à la une : ${latestPost!.title}`,
    })
    expect(featuredLink).toHaveAttribute('href', `/blog/${latestPost!.slug}`)
    expect(
      screen
        .getByRole('heading', { name: 'Écrits' })
        .closest('[data-particle-muted]'),
    ).toContainElement(featuredLink)

    const catalogue = screen.getByRole('list', {
      name: 'Catalogue des écrits',
    })
    const listed = posts.length - 1
    expect(within(catalogue).getAllByRole('listitem')).toHaveLength(
      Math.min(12, listed),
    )
    expect(
      within(catalogue).queryByText(latestPost!.displayTitle),
    ).not.toBeInTheDocument()
    expect(screen.getByText(`${listed} articles`)).toBeInTheDocument()
  })

  it('brings the featured article back into the list once a search runs', () => {
    const posts = getBlogPosts()
    const featured = posts[0]!

    render(<BlogIndex posts={posts} featuredSlug={featured.slug} />)

    const featuredCard = { name: `Lire l’article : ${featured.title}` }
    expect(screen.queryByRole('link', featuredCard)).toBeNull()

    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: featured.title },
    })

    expect(screen.getByRole('link', featuredCard)).toBeInTheDocument()
  })

  it('pages a longer catalogue and starts again when the search changes', async () => {
    const posts = getBlogPosts()
    const lastPost = posts.at(-1)
    expect(lastPost).toBeDefined()

    const extraPosts = Array.from({ length: 13 - posts.length }, (_, n) => ({
      ...lastPost!,
      slug: `article-supplementaire-${n}`,
      title: `Article supplémentaire ${n}`,
      displayTitle: `Article supplémentaire ${n}`,
      publishedAt: '2026-01-01',
    }))
    render(<BlogIndex posts={[...posts, ...extraPosts]} />)

    const catalogue = () =>
      within(
        screen.getByRole('list', { name: 'Catalogue des écrits' }),
      ).getAllByRole('listitem')
    expect(catalogue()).toHaveLength(12)

    fireEvent.click(screen.getByRole('link', { name: 'Page 2' }))
    await waitFor(() => expect(catalogue()).toHaveLength(1))
    expect(window.location.search).toBe('?page=2')

    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'supplémentaire' },
    })
    expect(window.location.search).toBe('?q=suppl%C3%A9mentaire')
  })

  it('animates the catalogue height to move following content in the document flow', async () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    const measuredHeight = 480

    vi.stubGlobal(
      'ResizeObserver',
      class ResizeObserverMock {
        observe = observe
        unobserve = vi.fn()
        disconnect = disconnect
      },
    )
    vi.stubGlobal('scrollTo', vi.fn())
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: measuredHeight,
      height: measuredHeight,
      left: 0,
      right: 0,
      top: 0,
      width: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })

    render(<BlogIndex posts={getBlogPosts()} />)

    const flow = screen.getByTestId('blog-catalogue-flow')
    const content = screen.getByTestId('blog-catalogue-content')
    await waitFor(() => expect(flow).toHaveStyle({ height: '480px' }))
    expect(flow).toHaveClass('overflow-hidden')
    expect(observe).toHaveBeenCalledWith(content)
    expect(disconnect).not.toHaveBeenCalled()
  })

  it('renders an authored line break without changing the canonical title', async () => {
    const post = getBlogPosts().find(
      ({ slug }) => slug === 'one-torrent-is-fine-fifty-is-too-many',
    )
    expect(post).toBeDefined()
    expect(post!.title).toBe('Un torrent, ça va. Cinquante, beaucoup moins.')
    expect(post!.displayTitle).toBe(
      'Un torrent, ça va.\nCinquante, beaucoup moins.',
    )

    render(
      await BlogPostPage({ params: Promise.resolve({ slug: post!.slug }) }),
    )

    const heading = screen.getByRole('heading', {
      level: 1,
      name: post!.title,
    })
    expect(heading).toHaveClass('whitespace-pre-line')
    expect(heading.textContent).toBe(post!.displayTitle)
  })

  it('keeps the canonical title on one line in recent writings', () => {
    const post = getBlogPosts().find(
      ({ slug }) => slug === 'one-torrent-is-fine-fifty-is-too-many',
    )
    expect(post).toBeDefined()

    render(<RecentPosts />)

    const recentTitle = screen.getByText(post!.title)
    expect(recentTitle).not.toHaveClass('whitespace-pre-line')
    expect(recentTitle.textContent).toBe(post!.title)
  })

  it('searches, filters and sorts the article catalogue', async () => {
    const posts = getBlogPosts()
    const searchTarget = posts.at(-1)
    expect(searchTarget).toBeDefined()

    render(<BlogPage />)

    const search = screen.getByRole('searchbox', {
      name: 'Rechercher un article',
    })
    const types = screen.getByRole('group', { name: 'Filtrer par type' })
    const dateSort = screen.getByRole('button', {
      name: 'Trier par date de publication : Plus récents',
    })
    const catalogue = screen.getByRole('list', {
      name: 'Catalogue des écrits',
    })

    fireEvent.change(search, { target: { value: searchTarget!.title } })
    expect(screen.getByText('1 article')).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: new RegExp(searchTarget!.title, 'i'),
      }),
    ).toBeInTheDocument()

    fireEvent.change(search, { target: { value: '' } })
    // One segment per type that has an article, and none for the others.
    for (const [type, label] of Object.entries(getBlogPostTypeLabels())) {
      const segment = within(types).queryByRole('button', { name: label })
      if (posts.some((post) => post.type === type)) {
        expect(segment).toBeInTheDocument()
      } else {
        expect(segment).not.toBeInTheDocument()
      }
    }
    const typeTarget = posts[0]
    expect(typeTarget).toBeDefined()
    const typeSegment = within(types).getByRole('button', {
      name: typeTarget!.typeLabel,
    })
    fireEvent.click(typeSegment)
    expect(typeSegment).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(catalogue).getByRole('link', {
        name: new RegExp(typeTarget!.title, 'i'),
      }),
    ).toBeInTheDocument()

    fireEvent.click(within(types).getByRole('button', { name: 'Tous' }))
    fireEvent.click(dateSort)
    expect(dateSort).toHaveAccessibleName(
      'Trier par date de publication : Plus anciens',
    )

    await waitFor(() =>
      expect(within(catalogue).getAllByRole('link')[0]).toHaveAccessibleName(
        new RegExp(posts.at(-1)!.title, 'i'),
      ),
    )
  })

  it('pre-generates one route per MDX article', () => {
    expect(generateStaticParams()).toEqual(
      getBlogPosts().map(({ slug }) => ({ slug })),
    )
  })

  it('builds route-aware metadata and renders the selected MDX article', async () => {
    const post = getBlogPosts().at(-1)
    expect(post).toBeDefined()
    const params = Promise.resolve({ slug: post!.slug })

    await expect(generateMetadata({ params })).resolves.toMatchObject({
      title: post!.title,
      alternates: { canonical: `/blog/${post!.slug}/` },
      openGraph: {
        type: 'article',
        title: `${post!.title} - Quentin Lecoq`,
        url: `/blog/${post!.slug}/`,
      },
      twitter: {
        title: `${post!.title} - Quentin Lecoq`,
      },
    })

    render(await BlogPostPage({ params }))
    expect(
      screen.getByRole('heading', {
        name: post!.title,
      }),
    ).toBeInTheDocument()
  })

  it('renders an article cover', async () => {
    const post = getBlogPosts().find(({ cover }) => cover)
    if (!post?.cover || !post.coverAlt) {
      throw new Error('Expected at least one article with an accessible cover.')
    }
    const params = Promise.resolve({ slug: post.slug })

    render(await BlogPostPage({ params }))

    const cover = screen.getAllByRole('img', { name: post.coverAlt })[0]!
    const source = encodeURIComponent(post.cover)

    // Served through the loader's variants, not as the original file.
    expect(cover.getAttribute('src')).toContain(source)
    expect(cover.getAttribute('srcset')).toContain(source)
    expect(cover).toHaveAttribute('sizes')
    expect(cover).toHaveAttribute('loading', 'eager')
    // React emits no image preload hint for an <img> inside <picture>, so the
    // router's prefetch of an article does not download its cover.
    expect(cover.parentElement?.tagName).toBe('PICTURE')
  })

  it('applies the configured focal point to an article cover', async () => {
    const post = getBlogPosts().find(({ coverFocus }) => coverFocus)
    if (!post?.coverAlt || !post.coverFocus) {
      throw new Error('Expected at least one article with a cover focal point.')
    }

    render(await BlogPostPage({ params: Promise.resolve({ slug: post.slug }) }))

    expect(screen.getByRole('img', { name: post.coverAlt })).toHaveStyle({
      objectPosition: `${post.coverFocus.x}% ${post.coverFocus.y}%`,
    })
  })

  it('links to the chronologically previous and next articles', async () => {
    const posts = getBlogPosts()
    expect(posts.length).toBeGreaterThanOrEqual(3)
    const currentPost = posts[1]!
    const params = Promise.resolve({ slug: currentPost.slug })

    render(await BlogPostPage({ params }))

    expect(
      screen.getByRole('link', {
        name: `Article précédent : ${posts[2]!.title}`,
      }),
    ).toHaveAttribute('href', `/blog/${posts[2]!.slug}`)
    expect(
      screen.getByRole('link', {
        name: `Article suivant : ${posts[0]!.title}`,
      }),
    ).toHaveAttribute('href', `/blog/${posts[0]!.slug}`)
  })
})
