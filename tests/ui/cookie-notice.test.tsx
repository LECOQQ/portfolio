import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { COOKIE_NOTICE_AUTO_DISMISS_MS, CookieNotice } from '@/ui/cookie-notice'

function clearDismissal() {
  document.cookie = 'cookie-notice=; Path=/; Max-Age=0'
}

function notice() {
  return screen.getByRole('region', { name: 'Cookies' })
}

// Negative ids, so that they never meet a real timer's.
let lastHeldId = 0
const heldTimers = new Map<number, () => void>()

// Only the notice's own timer is held, by hand. Faking the global timers would
// freeze the animation frames too: jsdom paces them on setTimeout, and a frame
// requested while it is faked never runs once the real one is back, so the exit
// animation stays stuck.
function fakeTheTimer() {
  const schedule = window.setTimeout
  const cancel = window.clearTimeout
  vi.spyOn(window, 'setTimeout').mockImplementation(((
    handler: Parameters<typeof schedule>[0],
    delay?: number,
    ...args: unknown[]
  ) => {
    if (delay !== COOKIE_NOTICE_AUTO_DISMISS_MS) {
      return schedule(handler, delay, ...args)
    }
    lastHeldId -= 1
    heldTimers.set(lastHeldId, handler as () => void)
    return lastHeldId
  }) as typeof window.setTimeout)
  vi.spyOn(window, 'clearTimeout').mockImplementation(
    (id: Parameters<typeof cancel>[0]) => {
      if (typeof id === 'number' && heldTimers.delete(id)) return
      cancel(id)
    },
  )
}

function waitOut() {
  const due = [...heldTimers.values()]
  heldTimers.clear()
  act(() => {
    for (const run of due) run()
  })
}

async function expectGone() {
  await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
}

describe('CookieNotice', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    heldTimers.clear()
    clearDismissal()
  })

  it('tells a first-time visitor how the audience is measured', () => {
    render(<CookieNotice locale="fr-FR" />)

    expect(notice()).toHaveTextContent('sans cookie de suivi')
  })

  it('closes and remembers the dismissal in a cookie', async () => {
    render(<CookieNotice locale="fr-FR" />)

    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }))

    expect(document.cookie).toContain('cookie-notice=dismissed')
    await expectGone()
  })

  it('leaves on its own when left alone, and counts as seen', async () => {
    fakeTheTimer()
    render(<CookieNotice locale="fr-FR" />)

    waitOut()

    expect(document.cookie).toContain('cookie-notice=dismissed')
    await expectGone()
  })

  it('cancels its timer when it goes away', () => {
    fakeTheTimer()
    const { unmount } = render(<CookieNotice locale="fr-FR" />)
    expect(heldTimers.size).toBe(1)

    unmount()

    expect(heldTimers.size).toBe(0)
  })

  it('waits while the mouse is on it', () => {
    fakeTheTimer()
    render(<CookieNotice locale="fr-FR" />)

    fireEvent.pointerEnter(notice())
    waitOut()
    expect(notice()).toBeInTheDocument()
    expect(document.cookie).not.toContain('cookie-notice=dismissed')

    fireEvent.pointerLeave(notice())
    waitOut()
    expect(document.cookie).toContain('cookie-notice=dismissed')
  })

  it('waits while the focus is inside', () => {
    fakeTheTimer()
    render(<CookieNotice locale="fr-FR" />)
    const close = screen.getByRole('button', { name: 'Fermer' })

    act(() => close.focus())
    waitOut()
    expect(document.cookie).not.toContain('cookie-notice=dismissed')

    act(() => close.blur())
    waitOut()
    expect(document.cookie).toContain('cookie-notice=dismissed')
  })

  it('stays hidden once dismissed', () => {
    document.cookie = 'cookie-notice=dismissed; Path=/'

    render(<CookieNotice locale="fr-FR" />)

    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('speaks English on the English pages', () => {
    render(<CookieNotice locale="en-US" />)

    expect(notice()).toHaveTextContent('without tracking cookies')
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })
})
