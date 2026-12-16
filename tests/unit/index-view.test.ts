import { describe, expect, it } from 'vitest'
import { DEFAULT_INDEX_VIEW, parseIndexView } from '@/lib/index-view'

describe('index view preference', () => {
  it('reads a stored table choice', () => {
    expect(parseIndexView('table')).toBe('table')
  })

  it('falls back to cards for anything else', () => {
    expect(DEFAULT_INDEX_VIEW).toBe('cards')
    expect(parseIndexView(null)).toBe('cards')
    expect(parseIndexView('cards')).toBe('cards')
    expect(parseIndexView('grid')).toBe('cards')
  })
})
