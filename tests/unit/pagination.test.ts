import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PAGE_SIZE,
  pageLinks,
  paginate,
  parsePage,
  parsePageSize,
} from '@/lib/pagination'

const items = Array.from({ length: 30 }, (_, index) => index + 1)

describe('paginate', () => {
  it('cuts a list into pages of the chosen size', () => {
    expect(paginate(items, 1, 12)).toMatchObject({
      page: 1,
      pageCount: 3,
      from: 1,
      to: 12,
      total: 30,
    })
    expect(paginate(items, 3, 12).items).toEqual([25, 26, 27, 28, 29, 30])
    expect(paginate(items, 3, 12)).toMatchObject({ from: 25, to: 30 })
  })

  it('brings a page past either end back within the pages', () => {
    expect(paginate(items, 9, 12).page).toBe(3)
    expect(paginate(items, 0, 12).page).toBe(1)
    expect(paginate(items, -4, 12).page).toBe(1)
  })

  it('keeps one empty page for an empty list', () => {
    expect(paginate([], 2, 12)).toEqual({
      items: [],
      page: 1,
      pageCount: 1,
      from: 0,
      to: 0,
      total: 0,
    })
  })
})

describe('parsePage', () => {
  it('reads a whole page number from the address, else the first page', () => {
    expect(parsePage('3')).toBe(3)
    expect(parsePage(null)).toBe(1)
    for (const value of ['', 'abc', '0', '-2', '2.5', '1e3']) {
      expect(parsePage(value)).toBe(1)
    }
  })
})

describe('parsePageSize', () => {
  it('accepts only the offered sizes', () => {
    expect(parsePageSize('6')).toBe(6)
    expect(parsePageSize('24')).toBe(24)
    expect(parsePageSize('7')).toBe(DEFAULT_PAGE_SIZE)
    expect(parsePageSize(null)).toBe(DEFAULT_PAGE_SIZE)
  })
})

describe('pageLinks', () => {
  it('lists every page while they are few', () => {
    expect(pageLinks(1, 3)).toEqual([1, 2, 3])
    expect(pageLinks(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('keeps the ends and the neighbours of the current page', () => {
    expect(pageLinks(1, 20)).toEqual([1, 2, 3, 4, 5, 'gap', 20])
    expect(pageLinks(10, 20)).toEqual([1, 'gap', 9, 10, 11, 'gap', 20])
    expect(pageLinks(20, 20)).toEqual([1, 'gap', 16, 17, 18, 19, 20])
  })

  it('never shows more than seven entries', () => {
    for (let page = 1; page <= 20; page += 1) {
      const links = pageLinks(page, 20)
      expect(links.length).toBeLessThanOrEqual(7)
      expect(links).toContain(page)
    }
  })
})
