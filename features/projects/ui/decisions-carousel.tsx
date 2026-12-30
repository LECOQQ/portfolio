'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AgentsVisual } from '@/features/projects/ui/agents-visual'
import type {
  ProjectDecision,
  ProjectGalleryItem,
} from '@/lib/content-frontmatter'

type DecisionsCarouselProps = {
  decisions: readonly ProjectDecision[]
  /** The project's logo, at the hub of a composed visual. */
  logo?: ProjectGalleryItem | undefined
  label: string
  previousLabel: string
  nextLabel: string
  /** Name of each slide, with `{index}` and `{total}` filled in. */
  slideLabel: string
  /** Names of the pause button of a visual that moves. */
  motionLabels: { play: string; pause: string }
}

/**
 * A terminal drawn in HTML for a decision no screenshot shows: a window on
 * the project's backdrop, as the screenshots are framed. A line that starts with
 * `$ ` is a command, with its prompt in the accent colour; `#` starts a
 * comment; any other line is printed as it is. On a phone, where the lines
 * wrap, the window grows with them. The text stays real text,
 * read by a screen reader and sharp at every size.
 */
function TerminalVisual({
  lines,
  backdrop,
  className = '',
}: {
  lines: readonly string[]
  /** A decorative picture behind the window; a plain gradient without it. */
  backdrop?: string | undefined
  className?: string
}) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(120%_120%_at_0%_0%,#2f6f5e_0%,#1f3f5c_55%,#2b2f6b_100%)] p-[6%] sm:aspect-video ${className}`}
    >
      {backdrop ? (
        <Image
          src={backdrop}
          alt=""
          fill
          sizes="(min-width: 1024px) 36rem, 100vw"
          className="object-cover"
        />
      ) : null}
      <div className="relative flex w-full flex-col overflow-hidden rounded-xl bg-[#0d131b] shadow-[0_24px_60px_rgb(0_0_0/0.45)] ring-1 ring-white/10 sm:h-full">
        <div
          aria-hidden="true"
          className="mb-2.5 flex gap-1.5 bg-[#3b393c] px-3.5 py-2"
        >
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </div>
        <pre className="flex-1 overflow-hidden px-4 pb-4 font-mono text-[0.68rem] leading-relaxed text-white/80 sm:text-xs lg:text-[0.72rem]">
          {lines.map((line, index) => (
            <span
              key={`${index}-${line}`}
              className="block min-h-[1lh] whitespace-pre-wrap"
            >
              {line.startsWith('$ ') ? (
                <>
                  <span className="text-site-accent">$</span> {line.slice(2)}
                </>
              ) : line.startsWith('#') ? (
                <span className="text-white/40">{line}</span>
              ) : (
                line
              )}
            </span>
          ))}
        </pre>
      </div>
    </div>
  )
}

const PADDLE_CLASSNAME =
  'flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/8 text-site-foreground/80 transition-colors duration-200 hover:bg-white/14 hover:text-site-foreground focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-white/8'

/**
 * The decisions as a gallery of cards, as Apple's product pages scroll
 * theirs: a card per decision with its screen, swiped or scrolled by touch
 * and trackpad, and two paddles with a row of dots under it. The scroll
 * snaps to each card; the dots follow the scroll.
 */
export function DecisionsCarousel({
  decisions,
  logo,
  label,
  previousLabel,
  nextLabel,
  slideLabel,
  motionLabels,
}: DecisionsCarouselProps) {
  const trackRef = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(0)
  const total = decisions.length

  const readActive = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const slides = [...track.children] as HTMLElement[]
    let closest = 0
    let distance = Number.POSITIVE_INFINITY
    slides.forEach((slide, index) => {
      const offset = Math.abs(slide.offsetLeft - track.scrollLeft)
      if (offset < distance) {
        distance = offset
        closest = index
      }
    })
    // The last card may not reach the left edge: at the end of the track,
    // it is the one shown.
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2
    setActive(atEnd ? slides.length - 1 : closest)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(readActive)
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      track.removeEventListener('scroll', onScroll)
    }
  }, [readActive])

  const showSlide = (index: number) => {
    const track = trackRef.current
    const slide = track?.children[index] as HTMLElement | undefined
    if (!track || !slide) return
    // No `behavior` here: the track's `scroll-smooth` class gives the smooth
    // scroll, and `motion-reduce:scroll-auto` takes it away.
    track.scrollTo({ left: slide.offsetLeft })
  }

  return (
    // The carousel pattern of the WAI-ARIA practices: a named group, since
    // the section around it is already the region.
    <div role="group" aria-roledescription="carousel" aria-label={label}>
      <ol
        ref={trackRef}
        className="relative -mx-1 flex snap-x snap-mandatory [scrollbar-width:none] gap-5 overflow-x-auto scroll-smooth px-1 pb-2 motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
      >
        {decisions.map((decision, index) => (
          <li
            key={decision.title}
            aria-roledescription="slide"
            aria-label={slideLabel
              .replace('{index}', String(index + 1))
              .replace('{total}', String(total))}
            className="w-full shrink-0 snap-start"
          >
            <article className="grid items-center gap-6 lg:grid-cols-12 lg:gap-12">
              {decision.image ? (
                <div className="relative aspect-video overflow-hidden rounded-2xl lg:col-span-7">
                  <Image
                    src={decision.image.src}
                    alt={decision.image.alt}
                    fill
                    sizes="(min-width: 1024px) 36rem, 100vw"
                    className="object-cover"
                  />
                </div>
              ) : decision.terminal ? (
                <TerminalVisual
                  lines={decision.terminal}
                  backdrop={decision.terminalBackdrop}
                  className="lg:col-span-7"
                />
              ) : decision.visual?.kind === 'agents' ? (
                <AgentsVisual
                  logo={logo}
                  alt={decision.visual.alt}
                  motionLabels={motionLabels}
                  server={decision.visual.server}
                  tools={decision.visual.tools}
                  className="lg:col-span-7"
                />
              ) : null}
              <div className="lg:col-span-5">
                <p
                  aria-hidden="true"
                  className="font-identity text-site-label text-sm font-semibold tracking-[0.14em]"
                >
                  {String(index + 1).padStart(2, '0')}
                </p>
                <div className="font-identity mt-4 text-lg leading-snug font-semibold tracking-tight text-pretty sm:text-xl">
                  <h3 className="text-site-foreground">
                    {/[.!?…]$/.test(decision.title)
                      ? decision.title
                      : `${decision.title}.`}
                  </h3>
                  <p className="text-site-foreground/45 mt-2">
                    {decision.body}
                  </p>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ol>

      {total > 1 ? (
        <div className="mt-5 flex items-center justify-between gap-4">
          <div aria-hidden="true" className="flex items-center gap-2">
            {decisions.map((decision, index) => (
              <span
                key={decision.title}
                className={`h-2 rounded-full transition-all duration-300 motion-reduce:transition-none ${index === active ? 'bg-site-foreground/80 w-6' : 'w-2 bg-white/20'}`}
              />
            ))}
          </div>
          {/* `aria-disabled`, not `disabled`: a paddle that reaches the end
              keeps the keyboard focus instead of dropping it on the page. */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={previousLabel}
              aria-disabled={active === 0}
              onClick={() => {
                if (active > 0) showSlide(active - 1)
              }}
              className={PADDLE_CLASSNAME}
            >
              <ChevronLeft aria-hidden="true" size={20} />
            </button>
            <button
              type="button"
              aria-label={nextLabel}
              aria-disabled={active === total - 1}
              onClick={() => {
                if (active < total - 1) showSlide(active + 1)
              }}
              className={PADDLE_CLASSNAME}
            >
              <ChevronRight aria-hidden="true" size={20} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
