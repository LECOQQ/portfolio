import { readFileSync } from 'node:fs'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBlogPostTypeLabels } from '@/features/blog/application/post-types'
import { getBlogPosts } from '@/features/blog/application/posts'
import { BlogIndex } from '@/features/blog/ui/blog-index'
import { getProjects } from '@/features/projects/application/projects'
import { ProjectsIndex } from '@/features/projects/ui/projects-index'
import { DEFAULT_LOCALE } from '@/lib/i18n'
import { UrlSearchSync } from '@/ui/url-search-sync'

// The router's own view of the address, which changes after a navigation by a
// link without any `popstate`.
const router = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  let search = new URLSearchParams()

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    read: () => search,
    navigate(next: string) {
      search = new URLSearchParams(next)
      for (const listener of listeners) listener()
    },
  }
})

vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react')

  return {
    useSearchParams: () =>
      useSyncExternalStore(router.subscribe, router.read, router.read),
  }
})

const ARTICLE = getBlogPostTypeLabels(DEFAULT_LOCALE).article
const articles = getBlogPosts().filter((post) => post.type === 'article')

function visibleTitles() {
  return within(screen.getByRole('list', { name: 'Catalogue des écrits' }))
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent)
}

/** The blog posts repeated under new slugs, enough for several pages. */
function manyPosts(copies: number) {
  return Array.from({ length: copies }, (_, copy) =>
    getBlogPosts().map((post) => ({ ...post, slug: `${post.slug}-${copy}` })),
  ).flat()
}

describe('index search, filters and sort in the address', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/')
    window.localStorage.clear()
  })

  it('writes the type filter to the address and applies it from there', async () => {
    render(<BlogIndex posts={getBlogPosts()} />)

    fireEvent.click(screen.getByRole('button', { name: ARTICLE }))

    expect(window.location.search).toBe('?type=article')
    await waitFor(() => expect(visibleTitles()).toHaveLength(articles.length))
  })

  it('opens a shared link on the same filtered, searched, sorted list', () => {
    const [first] = articles
    if (!first) throw new Error('The blog has no article.')
    window.history.replaceState(
      null,
      '',
      `/?type=article&q=${encodeURIComponent(first.title)}&sort=oldest`,
    )

    render(<BlogIndex posts={getBlogPosts()} />)

    expect(screen.getByRole('searchbox')).toHaveValue(first.title)
    expect(screen.getByRole('button', { name: ARTICLE })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.getByRole('button', { name: /Trier par date/ }),
    ).toHaveAccessibleName(/Plus anciens/)
    expect(visibleTitles()).toEqual([first.displayTitle])
  })

  it('ignores a value it does not know, without an error', () => {
    window.history.replaceState(null, '', '/?type=nope&sort=sideways&page=x')

    render(<BlogIndex posts={getBlogPosts()} />)

    expect(visibleTitles()).toHaveLength(getBlogPosts().length)
  })

  it('returns to the previous list on Back', async () => {
    render(<BlogIndex posts={getBlogPosts()} />)
    fireEvent.click(screen.getByRole('button', { name: ARTICLE }))
    await waitFor(() => expect(visibleTitles()).toHaveLength(articles.length))

    await act(async () => {
      window.history.back()
    })

    await waitFor(() =>
      expect(visibleTitles()).toHaveLength(getBlogPosts().length),
    )
    expect(window.location.search).toBe('')
  })

  it('follows the address when a link of the router changes it', async () => {
    window.history.replaceState(null, '', '/?type=article')
    render(
      <>
        <UrlSearchSync />
        <BlogIndex posts={getBlogPosts()} />
      </>,
    )
    expect(visibleTitles()).toHaveLength(articles.length)

    // A link to the same page, without its filters: no `popstate`.
    act(() => {
      window.history.pushState(null, '', '/')
      router.navigate('')
    })

    await waitFor(() =>
      expect(visibleTitles()).toHaveLength(getBlogPosts().length),
    )
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('listens to the router on every page', () => {
    expect(readFileSync('ui/site-root-layout.tsx', 'utf8')).toContain(
      '<UrlSearchSync />',
    )
  })

  it('adds no history entry per keystroke of the search', () => {
    render(<BlogIndex posts={getBlogPosts()} />)
    const search = screen.getByRole('searchbox')
    const entries = window.history.length

    for (const text of ['d', 'dr', 'dro', 'dron']) {
      fireEvent.change(search, { target: { value: text } })
    }

    expect(window.location.search).toBe('?q=dron')
    expect(window.history.length).toBe(entries)
  })

  it('follows the address when the search is changed by Back', async () => {
    render(<BlogIndex posts={getBlogPosts()} />)
    fireEvent.click(screen.getByRole('button', { name: ARTICLE }))
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'dron' },
    })

    await act(async () => {
      window.history.back()
    })

    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue(''))
  })

  it('goes back to the first page when a filter changes', () => {
    window.history.replaceState(null, '', '/?page=2')
    render(<BlogIndex posts={manyPosts(8)} />)

    fireEvent.click(screen.getByRole('button', { name: ARTICLE }))

    expect(window.location.search).toBe('?type=article')
  })

  it('hides the status filter while every project has the same status', () => {
    const projects = getProjects()
    expect(new Set(projects.map((project) => project.status)).size).toBe(1)

    render(<ProjectsIndex projects={projects} />)

    expect(
      screen.queryByRole('combobox', { name: 'Filtrer par statut' }),
    ).not.toBeInTheDocument()
  })

  it('ignores a status in the address when the filter is hidden', () => {
    window.history.replaceState(null, '', '/?status=done')
    const projects = getProjects()

    render(<ProjectsIndex projects={projects} />)

    expect(
      within(
        screen.getByRole('list', { name: 'Catalogue des projets' }),
      ).getAllByRole('listitem'),
    ).toHaveLength(projects.length)
  })

  it('opens a shared link on the projects of one status', () => {
    const [first] = getProjects()
    if (!first) throw new Error('There is no project.')
    const projects = [
      first,
      { ...first, slug: 'termine', title: 'Termine', status: 'done' as const },
    ]
    window.history.replaceState(null, '', '/?status=done')

    render(<ProjectsIndex projects={projects} />)

    expect(
      screen.getByRole('combobox', { name: 'Filtrer par statut' }),
    ).toHaveTextContent('Terminé')
    expect(
      within(
        screen.getByRole('list', { name: 'Catalogue des projets' }),
      ).getAllByRole('listitem'),
    ).toHaveLength(1)
  })

  it('keeps the filters in the links to the other pages', () => {
    window.history.replaceState(null, '', '/?type=article')
    render(<BlogIndex posts={manyPosts(8)} />)

    const pages = screen.getByRole('navigation', { name: 'Pagination' })

    expect(within(pages).getByRole('link', { name: 'Page 2' })).toHaveAttribute(
      'href',
      '?type=article&page=2',
    )
  })
})
