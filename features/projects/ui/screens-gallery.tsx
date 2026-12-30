'use client'

import { type KeyboardEvent, useId, useRef, useState } from 'react'
import type { ProjectScreen } from '@/lib/content-frontmatter'
import { ScreenImage } from '@/ui/screen-image'

const SCREEN = { width: 1920, height: 1290 }

/**
 * The screens of an application, large, one at a time behind a row of tabs:
 * the tabs pattern of the WAI-ARIA practices, where the arrows move and show.
 * Only the screen on show is in the page, so the others load when asked for.
 */
export function ScreensGallery({
  screens,
  label,
}: {
  screens: readonly ProjectScreen[]
  label: string
}) {
  const id = useId()
  const [active, setActive] = useState(0)
  const tabsRef = useRef<HTMLDivElement>(null)
  const screen = screens[active]
  if (!screen) return null

  const onKeyDown = (event: KeyboardEvent) => {
    const last = screens.length - 1
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setActive(next)
    tabsRef.current?.querySelectorAll('button')[next]?.focus()
  }

  return (
    <div>
      <div
        ref={tabsRef}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="-mx-6 flex [scrollbar-width:none] gap-1 overflow-x-auto px-6 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {screens.map(({ name }, index) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={index === active}
            aria-controls={`${id}-panel`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            className={`font-identity shrink-0 cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none motion-reduce:transition-none ${index === active ? 'text-site-foreground bg-white/12' : 'text-site-foreground/55 hover:text-site-foreground hover:bg-white/6'}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${active}`}
        tabIndex={0}
        className="mt-6 rounded-2xl focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
      >
        <ScreenImage
          key={screen.image.src}
          {...SCREEN}
          src={screen.image.src}
          alt={screen.image.alt}
          sizes="(min-width: 1104px) 64rem, calc(100vw - 3rem)"
          className="h-auto w-full rounded-2xl"
        />
        <p className="text-site-foreground/65 mt-5 max-w-2xl leading-relaxed text-pretty sm:text-lg">
          {screen.body}
        </p>
      </div>
    </div>
  )
}
