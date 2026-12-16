import { act, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentsVisual } from '@/features/projects/ui/agents-visual'
import { ThrottleVisual } from '@/features/projects/ui/throttle-visual'

const LABELS = { play: 'Play the demo', pause: 'Pause the demo' }

let intersect: (_onScreen: boolean) => void
let setReducedMotion: (_reduced: boolean) => void
const pauseAnimations = vi.fn()
const unpauseAnimations = vi.fn()
const disconnect = vi.fn()

beforeEach(() => {
  pauseAnimations.mockClear()
  unpauseAnimations.mockClear()
  disconnect.mockClear()

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (_entries: IntersectionObserverEntry[]) => void) {
        intersect = (onScreen) =>
          callback([{ isIntersecting: onScreen } as IntersectionObserverEntry])
      }
      observe() {}
      disconnect = disconnect
    },
  )

  let reduced = false
  const listeners = new Set<() => void>()
  setReducedMotion = (matches) => {
    reduced = matches
    act(() => listeners.forEach((listener) => listener()))
  }
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return reduced
    },
    addEventListener: (_type: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.delete(listener),
  }))

  // jsdom draws no SVG clock.
  Object.assign(SVGSVGElement.prototype, {
    pauseAnimations,
    unpauseAnimations,
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AmbientMotion', () => {
  it('pauses the drawing off screen and starts it again back on screen', () => {
    render(
      <AgentsVisual alt="MCP" motionLabels={LABELS} server="s" tools={[]} />,
    )
    expect(pauseAnimations).not.toHaveBeenCalled()

    act(() => intersect(false))
    expect(pauseAnimations).toHaveBeenCalledTimes(1)

    act(() => intersect(true))
    expect(unpauseAnimations).toHaveBeenCalled()
  })

  it('stays paused and has no button when the system asks for less motion', () => {
    setReducedMotion(true)
    render(
      <AgentsVisual alt="MCP" motionLabels={LABELS} server="s" tools={[]} />,
    )

    expect(pauseAnimations).toHaveBeenCalled()
    expect(unpauseAnimations).not.toHaveBeenCalled()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('follows the setting when it changes during the visit', () => {
    render(
      <AgentsVisual alt="MCP" motionLabels={LABELS} server="s" tools={[]} />,
    )
    expect(screen.getByRole('button', { name: LABELS.pause })).toBeVisible()

    pauseAnimations.mockClear()
    setReducedMotion(true)
    expect(pauseAnimations).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button')).toBeNull()

    setReducedMotion(false)
    expect(unpauseAnimations).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: LABELS.pause })).toBeVisible()
  })

  it('pauses and resumes from the button, which names the next action', () => {
    render(<ThrottleVisual alt="Waitarr" motionLabels={LABELS} />)
    const button = screen.getByRole('button', { name: LABELS.pause })
    expect(button).not.toBeDisabled()
    // The image has no operable content: the button sits beside it.
    expect(screen.getByRole('img').contains(button)).toBe(false)

    fireEvent.click(button)
    expect(pauseAnimations).toHaveBeenCalledTimes(1)
    expect(button).toHaveAccessibleName(LABELS.play)

    fireEvent.click(button)
    expect(unpauseAnimations).toHaveBeenCalled()
    expect(button).toHaveAccessibleName(LABELS.pause)
  })

  it('stays paused on screen while the reader has paused it', () => {
    render(<ThrottleVisual alt="Waitarr" motionLabels={LABELS} />)
    fireEvent.click(screen.getByRole('button'))
    act(() => intersect(false))
    unpauseAnimations.mockClear()

    act(() => intersect(true))
    expect(unpauseAnimations).not.toHaveBeenCalled()
  })

  it('freezes every CSS animation of the frame while it is not running', () => {
    render(<ThrottleVisual alt="Waitarr" motionLabels={LABELS} />)
    const frame = screen.getByRole('img').parentElement as HTMLElement
    // The attribute is the whole mechanism: the rule it switches on reaches
    // an animation made after the pause, which no list taken then could.
    expect(frame.className).toContain('[animation-play-state:paused]')
    expect(frame).not.toHaveAttribute('data-paused')

    fireEvent.click(screen.getByRole('button'))
    expect(frame).toHaveAttribute('data-paused')

    // A change of the system setting recreates the CSS animations.
    setReducedMotion(true)
    setReducedMotion(false)
    expect(frame).toHaveAttribute('data-paused')

    fireEvent.click(screen.getByRole('button'))
    expect(frame).not.toHaveAttribute('data-paused')

    act(() => intersect(false))
    expect(frame).toHaveAttribute('data-paused')
  })

  it('stops watching the frame when it leaves the page', () => {
    const { unmount } = render(
      <ThrottleVisual alt="Waitarr" motionLabels={LABELS} />,
    )
    expect(disconnect).not.toHaveBeenCalled()
    unmount()
    expect(disconnect).toHaveBeenCalledTimes(1)
  })

  it('carries no button in the HTML sent before hydration', () => {
    const html = renderToString(
      <ThrottleVisual alt="Waitarr" motionLabels={LABELS} />,
    )
    expect(html).not.toContain('<button')
  })

  it('draws a still picture, with no motion and no button, without labels', () => {
    const { container } = render(<ThrottleVisual alt="Waitarr" />)

    expect(container.querySelector('animate, animateMotion')).toBeNull()
    expect(container.querySelector('style')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img', { name: 'Waitarr' })).toBeInTheDocument()
  })
})
