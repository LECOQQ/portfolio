import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseReaderCounts } from '@/lib/reader-counts'

function answer(body: unknown, status = 200) {
  return vi.fn(async () => Response.json(body, { status }))
}

/**
 * The counts are cached at the module level (one read per page load), so each
 * test starts from a fresh copy of the modules.
 */
async function loadModules(fetchMock: ReturnType<typeof vi.fn>) {
  vi.resetModules()
  vi.stubGlobal('fetch', fetchMock)
  const { ReaderCount } = await import('@/features/blog/ui/reader-count')
  const { getBlogPosts } = await import('@/features/blog/application/posts')
  return { ReaderCount, getBlogPosts }
}

describe('reader counts', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => {
    vi.unstubAllGlobals()
    window.localStorage.clear()
  })

  it('shows the count of an article, formatted for the locale', async () => {
    const { ReaderCount } = await loadModules(
      answer({ readers: { alpha: 1234, beta: 10 } }),
    )

    const { container } = render(
      <>
        <p>
          <ReaderCount slug="alpha" locale="fr-FR" />
        </p>
        <p>
          <ReaderCount slug="beta" locale="en-US" />
        </p>
      </>,
    )

    await waitFor(() =>
      expect(container.querySelectorAll('[data-reader-count]')).toHaveLength(2),
    )
    const [french, english] = [
      ...container.querySelectorAll('[data-reader-count]'),
    ]
    expect(french?.textContent).toBe(' · 1 234 lecteurs')
    expect(english?.textContent).toBe(' · 10 readers')
  })

  it('reads the file once for every count of the page', async () => {
    const fetchMock = answer({ readers: { alpha: 12, beta: 40 } })
    const { ReaderCount } = await loadModules(fetchMock)

    render(
      <>
        <ReaderCount slug="alpha" locale="fr-FR" />
        <ReaderCount slug="beta" locale="fr-FR" />
      </>,
    )

    await waitFor(() => expect(screen.getByText(/40 lecteurs/)).toBeVisible())
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/stats/readers.json')
  })

  it('shows nothing for an article the file does not list', async () => {
    const fetchMock = answer({ readers: { alpha: 12 } })
    const { ReaderCount } = await loadModules(fetchMock)

    const { container } = render(<ReaderCount slug="unknown" locale="fr-FR" />)

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(container).toBeEmptyDOMElement()
  })

  it.each([
    ['a missing file', () => answer({ error: 'not found' }, 404)],
    [
      'an unreachable server',
      () => vi.fn(async () => Promise.reject(new Error('offline'))),
    ],
    [
      'a body that is not JSON',
      () => vi.fn(async () => new Response('<html></html>')),
    ],
    ['a file without readers', () => answer({ updatedAt: 'x' })],
    [
      'a count that is not a number',
      () => answer({ readers: { alpha: '12' } }),
    ],
    ['a negative count', () => answer({ readers: { alpha: -3 } })],
  ])('shows nothing for %s', async (_name, makeFetch) => {
    const fetchMock = makeFetch()
    const { ReaderCount } = await loadModules(fetchMock)

    const { container } = render(<ReaderCount slug="alpha" locale="fr-FR" />)

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(container).toBeEmptyDOMElement()
  })

  it('parses only a well-formed file', () => {
    expect(parseReaderCounts({ readers: { a: 10 } })).toEqual({ a: 10 })
    expect(parseReaderCounts({ readers: { a: 1.5 } })).toEqual({})
    expect(parseReaderCounts(null)).toEqual({})
    expect(parseReaderCounts([])).toEqual({})
  })

  it('appears on the article, the featured article, the cards and the table', async () => {
    const { getBlogPosts } = await loadModules(answer({ readers: {} }))
    const posts = getBlogPosts()
    const readers = Object.fromEntries(
      posts.map((post, index) => [post.slug, 20 + index]),
    )
    const fetchMock = answer({ readers })
    vi.resetModules()
    vi.stubGlobal('fetch', fetchMock)
    const { BlogPage } = await import('@/features/blog/ui/blog-page')
    const { BlogIndex } = await import('@/features/blog/ui/blog-index')
    const { default: BlogPostPage } =
      await import('@/app/(fr)/blog/[slug]/page')

    const featured = posts[0]!
    const { unmount } = render(<BlogPage />)
    const featuredLink = screen.getByRole('link', {
      name: new RegExp(`Lire l’article à la une : ${featured.title}`),
    })
    await waitFor(() =>
      expect(featuredLink).toHaveTextContent(
        `${readers[featured.slug]} lecteurs`,
      ),
    )
    // The cards list the other articles, each with its own count.
    const other = posts[1]!
    expect(
      screen.getByRole('link', { name: new RegExp(other.title) }),
    ).toHaveTextContent(`${readers[other.slug]} lecteurs`)
    unmount()

    render(<BlogIndex posts={posts} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tableau' }))
    const row = (
      await screen.findByRole('link', { name: featured.title })
    ).closest('tr')
    await waitFor(() =>
      expect(row).toHaveTextContent(`${readers[featured.slug]} lecteurs`),
    )

    render(
      await BlogPostPage({ params: Promise.resolve({ slug: featured.slug }) }),
    )
    expect(
      await screen.findAllByText(
        new RegExp(`${readers[featured.slug]} lecteurs`),
      ),
    ).not.toHaveLength(0)
  })

  it('leaves the pages as they are without a file', async () => {
    const { getBlogPosts } = await loadModules(answer({}, 404))
    const posts = getBlogPosts()
    const { BlogIndex } = await import('@/features/blog/ui/blog-index')

    const { container } = render(<BlogIndex posts={posts} />)

    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(container.querySelector('[data-reader-count]')).toBeNull()
    expect(container).not.toHaveTextContent(/lecteurs?\b/)
  })
})
