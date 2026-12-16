import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ResumeRequestDialog } from '@/features/contact/ui/resume-request-dialog'
import type { Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const siteConfig = vi.hoisted(() => ({
  contactEmail: 'hello@example.com' as string | undefined,
}))

vi.mock('@/lib/site-config', () => ({ siteConfig }))

// A plain counter: the config clears the calls of a mock before each test, so
// a load made while the file is imported would not show on a vi.fn().
const panelLoads = vi.hoisted(() => ({ count: 0 }))

vi.mock(
  '@/features/contact/ui/resume-request-panel',
  async (importOriginal) => {
    panelLoads.count += 1
    return importOriginal()
  },
)

const validReason =
  'Je souhaite discuter d’une mission de plateforme logicielle.'

// The first load of the real form, with zod and motion, is transformed on the
// spot and takes several seconds on a loaded machine, far above the default
// wait of findBy*. This file is the only one that loads it, once, in a hook
// with this budget; the others stand in a light panel.
const PANEL_LOAD_BUDGET_MS = 30_000

// Loads the real form without going through the mock that counts the loads
// made by the dialog itself.
beforeAll(
  () => vi.importActual('@/features/contact/ui/resume-request-panel'),
  PANEL_LOAD_BUDGET_MS,
)

afterEach(() => {
  siteConfig.contactEmail = 'hello@example.com'
})

async function openDialog(locale: Locale = 'fr-FR') {
  const messages = getUiMessages(locale).resumeRequest
  render(<ResumeRequestDialog analyticsLocation="topbar" locale={locale} />)
  fireEvent.click(screen.getByRole('button', { name: messages.trigger }))
  const submit = await screen.findByRole('button', { name: messages.submit })
  return { messages, submit }
}

function fillForm(
  messages: ReturnType<typeof getUiMessages>['resumeRequest'],
  values: { identity?: string; email?: string; reason?: string },
) {
  const fields = [
    [messages.identityLabel, values.identity],
    [messages.emailLabel, values.email],
    [messages.reasonLabel, values.reason],
  ] as const
  for (const [label, value] of fields) {
    if (value === undefined) continue
    fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), {
      target: { value },
    })
  }
}

describe('ResumeRequestDialog', () => {
  // First of the file: the form is loaded once, by the first opening.
  it('loads the form only when the dialog opens', async () => {
    render(<ResumeRequestDialog analyticsLocation="topbar" variant="topbar" />)
    expect(panelLoads.count).toBe(0)

    fireEvent.click(
      screen.getByRole('button', { name: 'Demander le CV complet' }),
    )

    expect(screen.getByRole('dialog', { name: /CV complet/ })).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent(
      getUiMessages('fr-FR').resumeRequest.loading,
    )
    expect(
      await screen.findByRole('button', { name: 'Préparer la demande' }),
    ).toBeInTheDocument()
    expect(panelLoads.count).toBe(1)
  })

  it('moves the focus to the email field on each opening, with no download link', async () => {
    render(<ResumeRequestDialog analyticsLocation="topbar" variant="topbar" />)
    const trigger = screen.getByRole('button', {
      name: 'Demander le CV complet',
    })

    fireEvent.click(trigger)
    expect(await screen.findByLabelText('E-mail de réponse *')).toHaveFocus()
    expect(screen.queryByRole('link', { name: /Télécharger/i })).toBeNull()

    fireEvent(
      screen.getByRole('dialog', { name: 'Recevoir le CV complet' }),
      new Event('cancel', { cancelable: true }),
    )
    fireEvent.click(trigger)
    expect(await screen.findByLabelText('E-mail de réponse *')).toHaveFocus()
  })

  it('reports actionable validation errors without opening a mail draft', async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)
    render(<ResumeRequestDialog analyticsLocation="topbar" />)

    fireEvent.click(
      screen.getByRole('button', { name: 'Demander le CV complet' }),
    )
    const dialog = screen.getByRole('dialog', {
      name: 'Recevoir le CV complet',
    })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveClass('m-auto')
    expect(document.body).toHaveStyle({ overflow: 'hidden' })
    fireEvent.click(
      await screen.findByRole('button', { name: 'Préparer la demande' }),
    )

    expect(screen.getByText(/adresse e-mail de réponse/)).toBeInTheDocument()
    expect(screen.getByText(/au moins 20 caractères/)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Corrigez les champs indiqués',
    )
    expect(click).not.toHaveBeenCalled()
  })

  it('opens the mail draft once the fields are valid', async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)
    render(<ResumeRequestDialog analyticsLocation="topbar" />)

    fireEvent.click(
      screen.getByRole('button', { name: 'Demander le CV complet' }),
    )
    fireEvent.change(
      await screen.findByLabelText('Nom ou organisation (facultatif)'),
      {
        target: { value: 'Example Corp' },
      },
    )
    fireEvent.change(screen.getByLabelText('E-mail de réponse *'), {
      target: { value: 'recruiter@example.com' },
    })
    fireEvent.change(
      screen.getByLabelText('Pourquoi souhaitez-vous le recevoir ? *'),
      {
        target: { value: validReason },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Préparer la demande' }))

    expect(click).toHaveBeenCalledOnce()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Votre messagerie va s’ouvrir',
    )
  })

  it.each([
    ['fr-FR', /adresse de réception de la demande est invalide/],
    ['en-US', /destination email address is invalid/],
  ] as const)(
    'reports a malformed destination address in %s instead of announcing a draft',
    async (locale, expected) => {
      const click = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => undefined)
      siteConfig.contactEmail = 'not-an-address'
      const { messages, submit } = await openDialog(locale)

      fillForm(messages, {
        email: 'recruiter@example.com',
        reason: validReason,
      })
      fireEvent.click(submit)

      expect(screen.getByRole('status')).toHaveTextContent(expected)
      expect(screen.getByRole('status')).not.toHaveTextContent(
        messages.prepared,
      )
      expect(click).not.toHaveBeenCalled()
    },
  )

  it('moves the focus to the first field in error after an invalid submit', async () => {
    const { messages, submit } = await openDialog()

    fillForm(messages, { email: 'recruiter@example.com', reason: 'Trop court' })
    fireEvent.click(submit)
    expect(screen.getByLabelText(/^Pourquoi/)).toHaveFocus()

    fillForm(messages, { identity: 'x'.repeat(121), reason: validReason })
    fireEvent.click(submit)
    expect(screen.getByLabelText(/^Nom ou organisation/)).toHaveFocus()
  })

  it('keeps the status region in the page before any message', async () => {
    await openDialog()

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('opens on a clean form after an invalid submit and a close', async () => {
    const { messages, submit } = await openDialog()
    const trigger = screen.getByRole('button', { name: messages.trigger })
    const dialog = screen.getByRole('dialog', { name: messages.title })

    fireEvent.click(submit)
    expect(screen.getByLabelText(/^E-mail de réponse/)).toBeInvalid()
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    fireEvent.click(trigger)

    const email = await screen.findByLabelText(/^E-mail de réponse/)
    expect(email).toBeValid()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.queryByText(/adresse e-mail de réponse/)).toBeNull()
  })

  it('keeps fields at 16 px or more and lets the action row wrap', async () => {
    const { submit } = await openDialog()

    for (const label of [/^Nom ou organisation/, /^E-mail/, /^Pourquoi/]) {
      const field = screen.getByLabelText(label)
      expect(field).toHaveClass('text-base')
      expect(field).not.toHaveClass('text-sm')
    }
    expect(submit.parentElement).toHaveClass('flex-wrap')
  })

  it('closes on cancel and returns focus to the trigger', async () => {
    render(<ResumeRequestDialog analyticsLocation="topbar" variant="topbar" />)
    const trigger = screen.getByRole('button', {
      name: 'Demander le CV complet',
    })

    fireEvent.click(trigger)
    const dialog = screen.getByRole('dialog', {
      name: 'Recevoir le CV complet',
    })
    await screen.findByRole('button', { name: 'Préparer la demande' })
    fireEvent(dialog, new Event('cancel', { cancelable: true }))

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
    expect(
      screen.queryByRole('dialog', { name: 'Recevoir le CV complet' }),
    ).toBeNull()
    expect(document.body).not.toHaveStyle({ overflow: 'hidden' })
  })

  it.each(['Page de contact', 'Confidentialité'])(
    'closes when its %s link leads to another page',
    async (name) => {
      render(
        <ResumeRequestDialog analyticsLocation="topbar" variant="topbar" />,
      )
      const trigger = screen.getByRole('button', {
        name: 'Demander le CV complet',
      })

      fireEvent.click(trigger)
      fireEvent.click(await screen.findByRole('link', { name }))

      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(
        screen.queryByRole('dialog', { name: 'Recevoir le CV complet' }),
      ).toBeNull()
      expect(document.body).not.toHaveStyle({ overflow: 'hidden' })
    },
  )
})
