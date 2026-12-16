import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBlogPosts } from '@/features/blog/application/posts'
import { BlogIndex } from '@/features/blog/ui/blog-index'
import { getProjects } from '@/features/projects/application/projects'
import { ProjectsIndex } from '@/features/projects/ui/projects-index'
import { INDEX_VIEW_STORAGE_KEY } from '@/lib/index-view'

function columnHeaders(table: HTMLElement) {
  return within(table)
    .getAllByRole('columnheader')
    .map((header) => header.textContent)
}

describe('index views', () => {
  afterEach(() => window.localStorage.clear())

  it('shows the blog as cards by default', () => {
    render(<BlogIndex posts={getBlogPosts()} />)

    expect(screen.getByRole('button', { name: 'Cartes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('lists every blog post in a table and remembers the choice', () => {
    const posts = getBlogPosts()
    const [firstPost] = posts
    if (!firstPost) throw new Error('The blog has no post to list.')
    render(<BlogIndex posts={posts} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tableau' }))

    const table = screen.getByRole('table', { name: 'Catalogue des écrits' })
    expect(columnHeaders(table)).toEqual(['Date', 'Titre', 'Type', 'Lecture'])
    expect(within(table).getAllByRole('row')).toHaveLength(posts.length + 1)
    expect(
      within(table).getByRole('link', { name: firstPost.title }),
    ).toHaveAttribute('href', `/blog/${firstPost.slug}`)
    expect(window.localStorage.getItem(INDEX_VIEW_STORAGE_KEY)).toBe('table')
  })

  it('shows the empty message instead of the table when a search matches nothing', () => {
    const posts = getBlogPosts()
    render(<BlogIndex posts={posts} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tableau' }))

    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'zzz-no-such-article' },
    })

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.getByText('Aucun article ne correspond à ces critères.'),
    ).toBeInTheDocument()
  })

  it('opens the projects index in the layout chosen on the blog', () => {
    window.localStorage.setItem(INDEX_VIEW_STORAGE_KEY, 'table')
    const projects = getProjects()

    render(<ProjectsIndex projects={projects} />)

    expect(screen.getByRole('button', { name: 'Tableau' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const table = screen.getByRole('table', { name: 'Catalogue des projets' })
    expect(within(table).getAllByRole('row')).toHaveLength(projects.length + 1)
  })

  it('goes back to the cards', () => {
    window.localStorage.setItem(INDEX_VIEW_STORAGE_KEY, 'table')
    render(<ProjectsIndex projects={getProjects()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cartes' }))

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(window.localStorage.getItem(INDEX_VIEW_STORAGE_KEY)).toBe('cards')
  })

  it('follows a choice made in another tab after choosing here', () => {
    render(<ProjectsIndex projects={getProjects()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tableau' }))
    expect(screen.getByRole('table')).toBeInTheDocument()

    act(() => {
      window.localStorage.setItem(INDEX_VIEW_STORAGE_KEY, 'cards')
      window.dispatchEvent(
        new StorageEvent('storage', { key: INDEX_VIEW_STORAGE_KEY }),
      )
    })

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cartes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('keeps the choice on the page when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    render(<ProjectsIndex projects={getProjects()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tableau' }))

    expect(screen.getByRole('table')).toBeInTheDocument()

    // A write that works again takes over from the choice kept in memory.
    vi.restoreAllMocks()
    fireEvent.click(screen.getByRole('button', { name: 'Cartes' }))
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('keeps the choice on the page when storage reads but refuses the write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    render(<ProjectsIndex projects={getProjects()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tableau' }))

    expect(screen.getByRole('table')).toBeInTheDocument()

    // A write that works again takes over from the choice kept in memory.
    vi.restoreAllMocks()
    fireEvent.click(screen.getByRole('button', { name: 'Cartes' }))
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('lets the choice kept in memory yield to a choice made in another tab', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    render(<ProjectsIndex projects={getProjects()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tableau' }))
    expect(screen.getByRole('table')).toBeInTheDocument()

    vi.restoreAllMocks()
    act(() => {
      window.localStorage.setItem(INDEX_VIEW_STORAGE_KEY, 'cards')
      window.dispatchEvent(
        new StorageEvent('storage', { key: INDEX_VIEW_STORAGE_KEY }),
      )
    })

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('speaks English on the English pages', () => {
    render(<ProjectsIndex projects={getProjects('en-US')} locale="en-US" />)

    fireEvent.click(screen.getByRole('button', { name: 'Table' }))

    expect(
      columnHeaders(screen.getByRole('table', { name: 'Project catalogue' })),
    ).toEqual(['Project', 'Type', 'Status', 'Version', 'Date'])
  })
})
