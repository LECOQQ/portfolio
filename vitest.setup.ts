import '@testing-library/jest-dom/vitest'

// jsdom plays no media: its `play()` returns nothing and logs that it is
// not implemented. A resolved promise stands in, as a browser that plays.
if (typeof HTMLMediaElement !== 'undefined') {
  HTMLMediaElement.prototype.play = () => Promise.resolve()
  HTMLMediaElement.prototype.pause = () => {}
}

// jsdom has no viewport, no media queries and no SVG clock: the drawings
// that move by themselves meet a screen that shows everything and asks for
// nothing, and a test that needs another answer stubs its own.
if (typeof window !== 'undefined') {
  window.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  } as unknown as typeof IntersectionObserver
  window.matchMedia ??= (() => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  Object.assign(SVGSVGElement.prototype, {
    pauseAnimations() {},
    unpauseAnimations() {},
  })

  // A lazy form waits on a module load and on React's reveal throttle: one
  // second is too short once the machine is shared. It stays under testTimeout.
  const { configure } = await import('@testing-library/react')
  configure({ asyncUtilTimeout: 4_000 })
}
