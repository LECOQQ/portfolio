'use client'

import { Pause, Play } from 'lucide-react'
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const readReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches
const subscribeNever = () => () => {}

type AmbientMotionProps = {
  alt: string
  /** Names of the pause button. Without them the picture is still. */
  labels?: { play: string; pause: string } | undefined
  className?: string
  style?: CSSProperties
  children: ReactNode
}

/**
 * The frame of a drawing that moves by itself: its SMIL and CSS animations
 * run while the frame is on screen, the reader has not paused them and the
 * system does not ask for less motion, which also takes the button away.
 * The SMIL clock is paused by script and the CSS animations by a rule on the
 * frame, which also holds an animation made after the pause.
 * The button is outside the image, since an image has no operable content.
 * A hidden tab already stops the browser's own animation clock.
 */
export function AmbientMotion({
  alt,
  labels,
  className,
  style,
  children,
}: AmbientMotionProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    readReducedMotion,
    () => false,
  )
  // Without JavaScript the button would do nothing: it comes with hydration.
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  )
  const [onScreen, setOnScreen] = useState(true)
  const [paused, setPaused] = useState(false)
  const running = onScreen && !paused && !reduceMotion

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setOnScreen(entry.isIntersecting)
    })
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const svg = frame.querySelector('svg')
    if (running) svg?.unpauseAnimations()
    else svg?.pauseAnimations()
  }, [running])

  return (
    <div
      ref={frameRef}
      data-paused={running ? undefined : ''}
      className={`${className ?? ''} data-paused:**:[animation-play-state:paused]!`}
      style={style}
    >
      <div role="img" aria-label={alt} className="absolute inset-0">
        {children}
      </div>
      {labels && hydrated && !reduceMotion ? (
        <button
          type="button"
          aria-label={paused ? labels.play : labels.pause}
          onClick={() => setPaused(!paused)}
          className="absolute top-[52%] right-3 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/85 backdrop-blur transition-colors duration-200 after:absolute after:-inset-[5px] hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none md:top-auto md:bottom-3 md:size-9 md:translate-y-0 md:after:hidden"
        >
          {paused ? (
            <Play aria-hidden="true" size={16} />
          ) : (
            <Pause aria-hidden="true" size={16} />
          )}
        </button>
      ) : null}
    </div>
  )
}
