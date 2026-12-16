import { fireEvent, render, screen } from '@testing-library/react'
import { usePathname, useRouter } from 'next/navigation'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DevPalette } from '@/features/dev-tools/ui/dev-palette'
import { runDevCommand } from '@/features/dev-tools/ui/run-dev-command'
import { CookieNotice } from '@/ui/cookie-notice'
import { DevTools } from '@/ui/dev-tools'

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
  useRouter: vi.fn(),
}))

const push = vi.fn()

function PaletteOnPage() {
  return (
    <>
      <DevPalette locale="fr-FR" />
      <CookieNotice locale="fr-FR" />
    </>
  )
}

function openPalette() {
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
  return screen.getByRole('combobox', { name: 'État à afficher' })
}

describe('DevPalette', () => {
  beforeEach(() => {
    vi.mocked(usePathname).mockReturnValue('/')
    vi.mocked(useRouter).mockReturnValue({ push } as never)
  })

  afterEach(() => {
    // Closing the notice also ends its review mode for the next test.
    const close = screen.queryByRole('button', { name: 'Fermer' })
    if (close) fireEvent.click(close)
    push.mockReset()
    document.cookie = 'cookie-notice=; Path=/; Max-Age=0'
    window.history.replaceState(null, '', '/')
  })

  it('opens on Ctrl+K and lists the UI states', () => {
    render(<DevPalette locale="fr-FR" />)

    openPalette()

    expect(
      screen.getByRole('option', { name: /Réafficher l’encart cookies/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Catalogue des composants' }),
    ).toHaveAttribute('href', '/dev/ui')
  })

  it('filters the states and runs the chosen one with Enter', () => {
    document.cookie = 'cookie-notice=dismissed; Path=/'
    render(<PaletteOnPage />)
    expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull()

    const input = openPalette()
    fireEvent.change(input, { target: { value: 'encart' } })
    expect(screen.getAllByRole('option')).toHaveLength(1)
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(screen.getByRole('region', { name: 'Cookies' })).toBeInTheDocument()
    // Shown on this page only: the dismissal other pages read is kept.
    expect(document.cookie).toContain('cookie-notice=dismissed')
  })

  it('opens the page a state needs before showing it', () => {
    render(<DevPalette locale="fr-FR" />)

    fireEvent.click(
      screen.getByRole('option', {
        hidden: true,
        name: /Recherche sans résultat/,
      }),
    )

    expect(push).toHaveBeenCalledWith('/blog/?dev=empty-search')
  })

  it('keeps the English pages in English', () => {
    vi.mocked(usePathname).mockReturnValue('/en/about/')
    render(<DevPalette locale="en-US" />)

    fireEvent.click(
      screen.getByRole('option', { hidden: true, name: /Index en tableau/ }),
    )

    expect(push).toHaveBeenCalledWith('/en/blog/?dev=index-table')
  })

  it('runs the state named in the URL, then drops it from the address', () => {
    document.cookie = 'cookie-notice=dismissed; Path=/'
    window.history.replaceState(null, '', '/?dev=cookie-notice')

    render(<PaletteOnPage />)

    expect(screen.getByRole('region', { name: 'Cookies' })).toBeInTheDocument()
    expect(window.location.search).toBe('')
  })
})

describe('reset command', () => {
  it('expires the cookie notice and the language cookies, then reloads', () => {
    const written = vi.spyOn(document, 'cookie', 'set')
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })

    runDevCommand('reset', { pathname: '/', navigate: vi.fn() })

    expect(written.mock.calls).toEqual([
      ['cookie-notice=; Path=/; Max-Age=0'],
      ['locale=; Path=/; Max-Age=0'],
    ])
    expect(reload).toHaveBeenCalledOnce()
    vi.unstubAllGlobals()
    written.mockRestore()
  })
})

describe('DevTools', () => {
  it('renders nothing outside next dev', () => {
    const { container } = render(<DevTools locale="fr-FR" />)

    expect(container).toBeEmptyDOMElement()
  })
})
