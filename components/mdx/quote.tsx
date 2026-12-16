import type { ComponentPropsWithoutRef } from 'react'

type QuoteProps = ComponentPropsWithoutRef<'blockquote'> & {
  author: string
  /** Title of the quoted work (speech, book, article), after the author. */
  source?: string
}

/**
 * Editorial quotation with its attribution. The attribution sits outside the
 * blockquote, in the figure's caption, as HTML requires, and the quotation
 * marks follow the page language (app/globals.css). Use this MDX primitive
 * for sourced quotations; the basic blockquote stays for remarks.
 */
export function Quote({
  author,
  source,
  className,
  children,
  ...props
}: QuoteProps) {
  return (
    <figure className="not-prose relative my-8 py-2 pr-4 pl-5">
      <span
        aria-hidden="true"
        className="bg-site-accent/60 absolute inset-y-2 left-0 w-px origin-left scale-x-50"
      />
      <blockquote
        className={`font-identity text-site-foreground/85 text-lg leading-relaxed italic [&>p]:m-0 [&>p+p]:mt-3 [&>p:first-child]:before:content-[open-quote] [&>p:last-child]:after:content-[close-quote] ${className ?? ''}`.trim()}
        {...props}
      >
        {children}
      </blockquote>
      <figcaption className="text-site-foreground/50 mt-4 flex items-center gap-2 text-sm">
        <span aria-hidden="true" className="bg-site-accent/70 h-px w-5" />
        <span className="font-identity">
          {author}
          {source ? (
            <>
              , <cite className="italic">{source}</cite>
            </>
          ) : null}
        </span>
      </figcaption>
    </figure>
  )
}
