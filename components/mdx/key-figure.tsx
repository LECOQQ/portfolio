import type { ReactNode } from 'react'

type KeyFigureProps = {
  /** The number as it should read: « 50 », « 2 % », « 1,8 M ». */
  value: string
  /** What the number counts, set smaller after it. */
  unit?: string
  /** The legend: what the number means, and its source when it has one. */
  children: ReactNode
}

/** One number an essay rests on, large, with its legend. */
export function KeyFigure({ value, unit, children }: KeyFigureProps) {
  return (
    <figure className="not-prose my-8 border-t border-white/10 pt-5">
      <p className="font-identity text-site-foreground text-5xl font-semibold tracking-tight tabular-nums">
        {value}
        {unit ? (
          <span className="text-site-foreground/60 ml-0.5 text-2xl font-medium tracking-normal">
            {/* A real space, so that the number and its unit read as two words. */}{' '}
            {unit}
          </span>
        ) : null}
      </p>
      <figcaption className="text-site-foreground/65 mt-2 max-w-[52ch] text-sm leading-relaxed [&>p]:m-0">
        {children}
      </figcaption>
    </figure>
  )
}
