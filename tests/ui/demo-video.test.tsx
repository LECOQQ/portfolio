import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DemoVideo } from '@/features/projects/ui/demo-video'

let reduceMotion = false
vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => reduceMotion,
}))

const PROPS = {
  src: '/demo.mp4',
  label: 'Demo',
  playLabel: 'Play',
  pauseLabel: 'Pause',
}

let intersect: (_onScreen: boolean) => void
let deliver: (..._onScreen: boolean[]) => void
const disconnect = vi.fn()
const play = vi.fn()
const pause = vi.fn()
let paused = true

beforeEach(() => {
  reduceMotion = false
  paused = true
  play.mockClear()
  pause.mockClear()
  disconnect.mockClear()

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (_entries: IntersectionObserverEntry[]) => void) {
        deliver = (...onScreen) =>
          act(() =>
            callback(
              onScreen.map(
                (isIntersecting) =>
                  ({ isIntersecting }) as IntersectionObserverEntry,
              ),
            ),
          )
        intersect = (onScreen) => deliver(onScreen)
      }
      observe() {}
      disconnect = disconnect
    },
  )

  // jsdom plays no media: a video that keeps its state and fires its events.
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(
    () => paused,
  )
  const video = () => document.querySelector('video')!
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => {
    play()
    paused = false
    video().dispatchEvent(new Event('play'))
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {
    pause()
    if (paused) return
    paused = true
    video().dispatchEvent(new Event('pause'))
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('DemoVideo', () => {
  it('does not start while it is off screen at mount', () => {
    render(<DemoVideo {...PROPS} />)
    intersect(false)

    expect(play).not.toHaveBeenCalled()
  })

  it('starts when it enters the screen and stops when it leaves', () => {
    render(<DemoVideo {...PROPS} />)

    intersect(true)
    expect(play).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()

    intersect(false)
    expect(pause).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('follows the latest entry when several arrive in one call', () => {
    render(<DemoVideo {...PROPS} />)

    deliver(true, false)
    expect(play).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()

    deliver(false, true)
    expect(play).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
  })

  it('keeps a pause the visitor chose when it comes back on screen', () => {
    render(<DemoVideo {...PROPS} />)
    intersect(true)

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    intersect(false)
    intersect(true)

    expect(play).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('follows the screen again once the visitor plays it', () => {
    render(<DemoVideo {...PROPS} />)
    intersect(true)
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))

    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(play).toHaveBeenCalledTimes(2)

    intersect(false)
    intersect(true)
    expect(play).toHaveBeenCalledTimes(3)
  })

  it('never starts by itself under reduced motion, but stops a manual play off screen', () => {
    reduceMotion = true
    render(<DemoVideo {...PROPS} />)

    intersect(true)
    expect(play).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(play).toHaveBeenCalledTimes(1)

    intersect(false)
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
    intersect(true)
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('stops when the system asks for less motion', () => {
    const { rerender } = render(<DemoVideo {...PROPS} />)
    intersect(true)
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()

    reduceMotion = true
    rerender(<DemoVideo {...PROPS} />)

    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('disconnects its observer on unmount', () => {
    const { unmount } = render(<DemoVideo {...PROPS} />)
    unmount()

    expect(disconnect).toHaveBeenCalled()
  })
})
