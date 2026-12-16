import { fireEvent, render, screen } from '@testing-library/react'
import { usePathname, useRouter } from 'next/navigation'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ENGLISH_LOCALE } from '@/lib/i18n'
import { LocaleSwitcher } from '@/ui/locale-switcher'

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
  useRouter: vi.fn(),
}))

describe('LocaleSwitcher', () => {
  const push = vi.fn()

  beforeEach(() => {
    push.mockReset()
    vi.mocked(usePathname).mockReturnValue('/about')
    vi.mocked(useRouter).mockReturnValue({ push } as never)
    document.cookie = 'locale=; Max-Age=0; Path=/'
  })

  it('persists the choice and navigates to the equivalent English route', () => {
    render(<LocaleSwitcher locale="fr-FR" />)

    fireEvent.click(screen.getByRole('button', { name: 'Changer de langue' }))
    fireEvent.click(screen.getByRole('option', { name: 'English' }))

    expect(document.cookie).toContain('locale=en-US')
    expect(push).toHaveBeenCalledWith('/en/about')
  })

  it('keeps the current English route when selecting the active locale', () => {
    vi.mocked(usePathname).mockReturnValue('/en/about')
    render(<LocaleSwitcher locale={ENGLISH_LOCALE} />)

    fireEvent.click(screen.getByRole('button', { name: 'Change language' }))
    fireEvent.click(screen.getByRole('option', { name: 'English' }))

    expect(push).not.toHaveBeenCalled()
  })

  it('persists the URL locale when entering directly without a cookie', () => {
    render(<LocaleSwitcher locale={ENGLISH_LOCALE} />)

    expect(document.cookie).toContain('locale=en-US')
  })

  it('leaves the saved choice alone on a page that is not a place of the site', () => {
    document.cookie = 'locale=fr-FR; Path=/'
    render(<LocaleSwitcher locale={ENGLISH_LOCALE} rememberLocale={false} />)

    expect(document.cookie).toContain('locale=fr-FR')
    expect(document.cookie).not.toContain('locale=en-US')
  })

  it('still saves an explicit pick on such a page', () => {
    vi.mocked(usePathname).mockReturnValue('/en/nowhere')
    render(<LocaleSwitcher locale={ENGLISH_LOCALE} rememberLocale={false} />)

    expect(document.cookie).not.toContain('locale=')
    fireEvent.click(screen.getByRole('button', { name: 'Change language' }))
    fireEvent.click(screen.getByRole('option', { name: 'Français' }))

    expect(document.cookie).toContain('locale=fr-FR')
    expect(push).toHaveBeenCalledWith('/nowhere')
  })
})
