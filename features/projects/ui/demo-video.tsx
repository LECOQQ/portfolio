'use client'

import { Pause, Play } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import responsiveImageLoader from '@/lib/responsive-image-loader'

type DemoVideoProps = {
  src: string
  /** Still shown until the video plays, read through the image pipeline. */
  poster?: string | undefined
  label: string
  playLabel: string
  pauseLabel: string
}

/**
 * A short silent loop that shows a project at work. It plays only while on
 * screen, and starts on its own unless the reader asked the system for less
 * motion. A button pauses it, since a loop that moves for more than a few
 * seconds must be stoppable, and a pause chosen there holds until the reader
 * plays again. Without JavaScript the poster stays.
 */
export function DemoVideo({
  src,
  poster,
  label,
  playLabel,
  pauseLabel,
}: DemoVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduceMotion = useReducedMotion()
  const [playing, setPlaying] = useState(false)

  const heldByVisitor = useRef(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (reduceMotion) video.pause()
    const observer = new IntersectionObserver((entries) => {
      // Entries arrive oldest first: the last one is the current state.
      const entry = entries.at(-1)
      if (!entry) return
      if (!entry.isIntersecting) video.pause()
      else if (!reduceMotion && !heldByVisitor.current)
        video.play().catch(() => setPlaying(false))
    })
    observer.observe(video)
    return () => observer.disconnect()
  }, [reduceMotion])

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        poster={
          poster
            ? responsiveImageLoader({ src: poster, width: 960 })
            : undefined
        }
        aria-label={label}
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover"
      />
      <button
        type="button"
        aria-label={playing ? pauseLabel : playLabel}
        onClick={() => {
          const video = videoRef.current
          if (!video) return
          heldByVisitor.current = !video.paused
          if (video.paused) void video.play()
          else video.pause()
        }}
        className="absolute right-3 bottom-3 flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/85 backdrop-blur transition-colors duration-200 hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
      >
        {playing ? (
          <Pause aria-hidden="true" size={16} />
        ) : (
          <Play aria-hidden="true" size={16} />
        )}
      </button>
    </>
  )
}
