import { LocalizedText } from '@/components/mdx/localized-text'
import {
  Children,
  type ComponentPropsWithoutRef,
  isValidElement,
  type ReactNode,
} from 'react'

/** Id remark-gfm gives the footnotes heading; the calls point at it. */
export const FOOTNOTES_LABEL_ID = 'footnote-label'

type SectionProps = ComponentPropsWithoutRef<'section'> & {
  /** Set by remark-gfm on the section that lists the footnotes. */
  'data-footnotes'?: boolean | string
}

function isGeneratedLabel(child: ReactNode) {
  return (
    isValidElement<{ id?: string }>(child) &&
    child.props.id === FOOTNOTES_LABEL_ID
  )
}

/**
 * The section remark-gfm appends for footnotes (`[^1]`). Its own heading,
 * English and visually hidden, gives way to a visible one in the page
 * language: an h2, so that the side outline ends on the notes.
 * Any other section of an article renders as is.
 */
export function MdxSection({
  'data-footnotes': footnotes,
  children,
  ...props
}: SectionProps) {
  if (footnotes === undefined) return <section {...props}>{children}</section>

  return (
    <section
      data-footnotes
      aria-labelledby={FOOTNOTES_LABEL_ID}
      className="not-prose text-site-foreground/70 marker:text-site-foreground/45 mt-12 border-t border-white/10 pt-6 text-sm leading-relaxed [&_li]:mt-2 [&_li]:scroll-mt-28 [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:m-0"
    >
      <h2
        id={FOOTNOTES_LABEL_ID}
        className="font-identity text-site-foreground/85 mb-3 scroll-mt-28 text-base font-semibold"
      >
        <LocalizedText text={(messages) => messages.editorial.footnotes} />
      </h2>
      {Children.toArray(children).filter((child) => !isGeneratedLabel(child))}
    </section>
  )
}
