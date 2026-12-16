import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GlobalNotFound from '@/app/global-not-found'
import EnglishNotFoundRootLayout from '@/app/(en-404)/layout'

const layoutProps = vi.hoisted(() => vi.fn())

vi.mock('@/ui/site-root-layout', () => ({
  SiteRootLayout: (props: { children: ReactNode }) => {
    layoutProps(props)
    return props.children
  },
}))

describe('404 root layouts', () => {
  beforeEach(() => {
    layoutProps.mockClear()
  })

  it('keeps the French 404 from rewriting the saved language', () => {
    render(<GlobalNotFound />)

    expect(layoutProps).toHaveBeenCalledWith(
      expect.objectContaining({ rememberLocale: false }),
    )
  })

  it('keeps the English 404 from rewriting the saved language', () => {
    render(<EnglishNotFoundRootLayout>{null}</EnglishNotFoundRootLayout>)

    expect(layoutProps).toHaveBeenCalledWith(
      expect.objectContaining({ rememberLocale: false }),
    )
  })
})
