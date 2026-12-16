import { fireEvent, render, screen } from '@testing-library/react'
import { Component, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

// What the mocked form module does: reject its import, or load and then throw
// while it renders.
const panelModule = vi.hoisted(() => ({
  mode: 'import-fails' as 'import-fails' | 'render-fails',
}))

vi.mock('@/features/contact/ui/resume-request-panel', () => {
  if (panelModule.mode === 'import-fails') {
    throw new Error('Failed to load chunk')
  }
  return {
    default: () => {
      throw new Error('form render bug')
    },
  }
})

// Stands in for the page error boundary above the dialog.
class PageBoundary extends Component<
  { children: ReactNode },
  { error?: Error }
> {
  state: { error?: Error } = {}

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    return this.state.error ? (
      <p data-testid="page-error">{this.state.error.message}</p>
    ) : (
      this.props.children
    )
  }
}

// The dialog keeps its lazy import for the life of the module: each case
// takes a fresh one.
async function renderDialog(locale: Locale) {
  vi.resetModules()
  const { ResumeRequestDialog } =
    await import('@/features/contact/ui/resume-request-dialog')
  render(
    <PageBoundary>
      <ResumeRequestDialog
        analyticsLocation="topbar"
        variant="topbar"
        locale={locale}
      />
    </PageBoundary>,
  )
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ResumeRequestDialog when the form cannot be loaded', () => {
  it.each(['fr-FR', 'en-US'] as const satisfies Locale[])(
    'keeps the page and offers a way out in %s',
    async (locale) => {
      panelModule.mode = 'import-fails'
      const messages = getUiMessages(locale).resumeRequest
      await renderDialog(locale)
      const trigger = screen.getByRole('button', { name: messages.trigger })

      fireEvent.click(trigger)

      expect(await screen.findByRole('alert')).toHaveTextContent(
        messages.loadFailed,
      )
      expect(
        screen.getByRole('link', { name: messages.contactPage }),
      ).toHaveAttribute('href', localizePath('/contact', locale))
      expect(
        screen.getByRole('button', { name: messages.reload }),
      ).toBeInTheDocument()
      expect(trigger).toBeInTheDocument()
      expect(screen.queryByTestId('page-error')).toBeNull()

      fireEvent.click(screen.getByRole('button', { name: messages.close }))

      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(trigger).toHaveFocus()
      expect(screen.queryByRole('alert')).toBeNull()
    },
  )
})

describe('ResumeRequestDialog when the form fails while rendering', () => {
  it('lets the error reach the page boundary instead of blaming the network', async () => {
    panelModule.mode = 'render-fails'
    const messages = getUiMessages('fr-FR').resumeRequest
    await renderDialog('fr-FR')

    fireEvent.click(screen.getByRole('button', { name: messages.trigger }))

    expect(await screen.findByTestId('page-error')).toHaveTextContent(
      'form render bug',
    )
    expect(screen.queryByText(messages.loadFailed)).toBeNull()
  })
})
