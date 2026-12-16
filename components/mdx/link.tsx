import type { ComponentPropsWithoutRef } from 'react'
import NextLink from 'next/link'
import { LocalizedText } from '@/components/mdx/localized-text'

type MdxLinkProps = ComponentPropsWithoutRef<'a'> & {
  /** Set by remark-gfm on a footnote call, and on the way back to it. */
  'data-footnote-ref'?: boolean | string
  'data-footnote-backref'?: boolean | string
}

const footnoteLinkClassName =
  'focus-visible:ring-site-accent/40 rounded no-underline transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none'

const linkClassName =
  'text-site-foreground/85 decoration-site-accent/55 hover:text-site-accent focus-visible:text-site-accent underline underline-offset-4 transition-colors duration-300 hover:decoration-site-accent focus-visible:decoration-site-accent focus-visible:outline-none'

/**
 * Link primitive for MDX content. Internal routes and in-page anchors use
 * next/link for client-side navigation; anything else is treated as an
 * external link, matching the pattern already used in ui/footer.tsx.
 */
export function MdxLink({ href, className, children, ...props }: MdxLinkProps) {
  // A footnote call: a small number that keeps the attributes tying it to
  // the notes, which the internal route branch below would drop.
  if (props['data-footnote-ref'] !== undefined) {
    return (
      <a
        href={href}
        id={props.id}
        aria-describedby={props['aria-describedby']}
        data-footnote-ref
        className={`${footnoteLinkClassName} text-site-accent hover:text-site-foreground ml-0.5 scroll-mt-28 px-0.5 text-[0.75em] font-semibold`}
      >
        {children}
      </a>
    )
  }

  // The way back from a note. remark-gfm names it in English: it reads in
  // the language of the page instead, with the number of the call.
  if (props['data-footnote-backref'] !== undefined) {
    const call = /\d+(?:-\d+)?$/.exec(props['aria-label'] ?? '')?.[0] ?? ''
    return (
      <a
        href={href}
        data-footnote-backref
        className={`${footnoteLinkClassName} text-site-foreground/45 hover:text-site-accent ml-1`}
      >
        <span aria-hidden="true">{'\u21A9\uFE0E'}</span>
        <LocalizedText
          className="sr-only"
          text={(messages) => `${messages.editorial.footnoteBack} ${call}`}
        />
      </a>
    )
  }

  const resolvedClassName = `${linkClassName} ${className ?? ''}`.trim()

  if (!href) {
    return (
      <a className={resolvedClassName} {...props}>
        {children}
      </a>
    )
  }

  const isInternalRoute = href.startsWith('/') || href.startsWith('#')

  if (isInternalRoute) {
    // next/link's props don't accept the broader <a> handler types allowed
    // by exactOptionalPropertyTypes, so only the attributes MDX content
    // actually produces are forwarded here (id, title...), not event handlers.
    const { id, title } = props
    return (
      <NextLink href={href} id={id} title={title} className={resolvedClassName}>
        {children}
      </NextLink>
    )
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={resolvedClassName}
      {...props}
    >
      {children}
    </a>
  )
}
