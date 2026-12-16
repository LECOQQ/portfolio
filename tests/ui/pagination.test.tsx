import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Pagination } from '@/components/pagination'
import { PAGE_SIZE_STORAGE_KEY, usePagination } from '@/lib/pagination-state'

function Harness({ total }: { total: number }) {
  const items = Array.from(
    { length: total },
    (_, index) => `Élément ${index + 1}`,
  )
  const pagination = usePagination(items)

  return (
    <section>
      <ul aria-label="Éléments">
        {pagination.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <Pagination pagination={pagination} itemsLabel="éléments" />
    </section>
  )
}

function shownItems() {
  return within(screen.getByRole('list', { name: 'Éléments' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)
}

describe('Pagination', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/')
    window.localStorage.clear()
  })

  it('stays hidden while the list fits the smallest page', () => {
    render(<Harness total={5} />)

    expect(shownItems()).toHaveLength(5)
    expect(
      screen.queryByRole('combobox', { name: 'éléments par page' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('offers the page size alone while there is one page', () => {
    render(<Harness total={10} />)

    expect(
      screen.getByRole('combobox', { name: 'éléments par page' }),
    ).toHaveTextContent('12')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('opens another page as a history entry, and Back returns', async () => {
    render(<Harness total={30} />)

    expect(shownItems()).toHaveLength(12)
    const pages = screen.getByRole('navigation', { name: 'Pagination' })
    expect(within(pages).getByRole('link', { name: 'Page 1' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(
      within(pages).queryByRole('link', { name: 'Page précédente' }),
    ).not.toBeInTheDocument()

    const historyLength = window.history.length
    fireEvent.click(within(pages).getByRole('link', { name: 'Page 2' }))

    expect(shownItems()[0]).toBe('Élément 13')
    expect(window.location.search).toBe('?page=2')
    expect(window.history.length).toBe(historyLength + 1)
    expect(within(pages).getByRole('link', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await act(async () => {
      window.history.back()
    })
    await waitFor(() => expect(shownItems()[0]).toBe('Élément 1'))
  })

  it('opens the page the address asks for, the last one past the end', async () => {
    window.history.replaceState(null, '', '/?page=9')
    render(<Harness total={30} />)

    expect(shownItems()[0]).toBe('Élément 25')
    await waitFor(() => expect(window.location.search).toBe('?page=3'))
  })

  it('leaves the address alone for an empty list', async () => {
    window.history.replaceState(null, '', '/?page=2')
    render(<Harness total={0} />)

    await act(async () => {})
    expect(window.location.search).toBe('?page=2')
  })

  it('keeps the chosen size and starts again from the first page', () => {
    window.history.replaceState(null, '', '/?page=2')
    render(<Harness total={30} />)

    fireEvent.click(screen.getByRole('combobox', { name: 'éléments par page' }))
    fireEvent.click(screen.getByRole('option', { name: '6' }))

    expect(shownItems()).toEqual([
      'Élément 1',
      'Élément 2',
      'Élément 3',
      'Élément 4',
      'Élément 5',
      'Élément 6',
    ])
    expect(window.location.search).toBe('')
    expect(window.localStorage.getItem(PAGE_SIZE_STORAGE_KEY)).toBe('6')
  })

  it('follows a size chosen in another tab after choosing here', () => {
    render(<Harness total={30} />)
    fireEvent.click(screen.getByRole('combobox', { name: 'éléments par page' }))
    fireEvent.click(screen.getByRole('option', { name: '6' }))
    expect(shownItems()).toHaveLength(6)

    act(() => {
      window.localStorage.setItem(PAGE_SIZE_STORAGE_KEY, '24')
      window.dispatchEvent(
        new StorageEvent('storage', { key: PAGE_SIZE_STORAGE_KEY }),
      )
    })

    expect(shownItems()).toHaveLength(24)
  })

  it('keeps the chosen size when storage reads but refuses the write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    render(<Harness total={30} />)

    fireEvent.click(screen.getByRole('combobox', { name: 'éléments par page' }))
    fireEvent.click(screen.getByRole('option', { name: '6' }))

    expect(shownItems()).toHaveLength(6)

    // A write that works again takes over from the size kept in memory.
    vi.restoreAllMocks()
    fireEvent.click(screen.getByRole('combobox', { name: 'éléments par page' }))
    fireEvent.click(screen.getByRole('option', { name: '12' }))
    expect(shownItems()).toHaveLength(12)
  })

  it('lets the size kept in memory yield to a size chosen in another tab', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    render(<Harness total={30} />)
    fireEvent.click(screen.getByRole('combobox', { name: 'éléments par page' }))
    fireEvent.click(screen.getByRole('option', { name: '6' }))
    expect(shownItems()).toHaveLength(6)

    vi.restoreAllMocks()
    act(() => {
      window.localStorage.setItem(PAGE_SIZE_STORAGE_KEY, '24')
      window.dispatchEvent(
        new StorageEvent('storage', { key: PAGE_SIZE_STORAGE_KEY }),
      )
    })

    expect(shownItems()).toHaveLength(24)
  })

  it('closes the size menu on Escape and on a click elsewhere', () => {
    render(<Harness total={30} />)
    const size = screen.getByRole('combobox', { name: 'éléments par page' })

    fireEvent.click(size)
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    fireEvent.click(size)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
