/* eslint-disable @next/next/no-img-element -- plain HTML for feed readers, not a page */
import { evaluateSync } from '@mdx-js/mdx'
import type { MDXComponents } from 'mdx/types'
import {
  Children,
  type ComponentProps,
  type ComponentPropsWithoutRef,
  isValidElement,
  type ReactNode,
} from 'react'
import * as runtime from 'react/jsx-runtime'
import { isCalloutKind } from '@/components/mdx/callout'
import { FOOTNOTES_LABEL_ID } from '@/components/mdx/footnotes'
import type { SelectionField } from '@/components/mdx/selection-field'
import type { TrackerWires } from '@/components/mdx/tracker-wires'
import type { FeedArticle } from '@/features/blog/application/feed'
import { toHtml } from '@/features/blog/ui/html-string'
import { getUiMessages } from '@/lib/i18n-messages'
import { rehypePlugins, remarkPlugins } from '@/mdx.config'

type LinkProps = ComponentPropsWithoutRef<'a'> & {
  /** Set by remark-gfm on a footnote call, and on the way back to it. */
  'data-footnote-ref'?: boolean | string
  'data-footnote-backref'?: boolean | string
}

type SectionProps = ComponentPropsWithoutRef<'section'> & {
  'data-footnotes'?: boolean | string
}

type BlockquoteProps = ComponentPropsWithoutRef<'blockquote'> & {
  /** Set by lib/remark-callouts.mjs on a GitHub alert (`> [!NOTE]`). */
  'data-callout'?: string
}

function FeedFigure({
  src,
  alt,
  description,
}: {
  src: string
  alt: string
  description: string
}) {
  return (
    <figure>
      <img src={src} alt={alt} />
      <figcaption>{description}</figcaption>
    </figure>
  )
}

/**
 * The elements of an article in a feed reader: plain HTML a reader can show
 * anywhere, without the site's styles, scripts or in-page anchors. Every
 * custom component of `mdx-components.tsx` has its counterpart here (headings,
 * `pre` and `code` fall back to native HTML), so that an article that renders
 * on the site renders in the feed too. Addresses stay as
 * written: `toHtml` makes them absolute.
 */
function createFeedComponents(locale: FeedArticle['locale']): MDXComponents {
  const { editorial } = getUiMessages(locale)

  return {
    a: ({ href, children, ...props }: LinkProps) => {
      // A reader has no page to jump within: the call keeps its number and
      // the notes follow as a plain list, with no way back.
      if (props['data-footnote-backref'] !== undefined) return null
      if (props['data-footnote-ref'] !== undefined) return <>{children}</>

      return <a href={href}>{children}</a>
    },
    img: ({ src, alt }: ComponentPropsWithoutRef<'img'>) => (
      <img src={typeof src === 'string' ? src : undefined} alt={alt ?? ''} />
    ),
    blockquote: ({ 'data-callout': callout, children }: BlockquoteProps) => (
      <blockquote>
        {isCalloutKind(callout) ? (
          <p>
            <strong>{editorial[callout]}</strong>
          </p>
        ) : null}
        {children}
      </blockquote>
    ),
    section: ({
      'data-footnotes': footnotes,
      children,
      ...props
    }: SectionProps) => {
      if (footnotes === undefined)
        return <section {...props}>{children}</section>

      return (
        <section>
          <h2>{editorial.footnotes}</h2>
          {Children.toArray(children).filter(
            (child) =>
              !(
                isValidElement<{ id?: string }>(child) &&
                child.props.id === FOOTNOTES_LABEL_ID
              ),
          )}
        </section>
      )
    },
    Terminal: ({ command, output }: { command: string; output: string }) => (
      <pre>
        <code>{`$ ${command}\n${output}`}</code>
      </pre>
    ),
    KeyTakeaways: ({ children }: { children?: ReactNode }) => (
      <blockquote>
        <p>
          <strong>{editorial.keyTakeaways}</strong>
        </p>
        {children}
      </blockquote>
    ),
    Quote: ({
      author,
      source,
      children,
    }: {
      author: string
      source?: string
      children?: ReactNode
    }) => (
      <blockquote>
        {children}
        <p>
          {author}
          {source ? (
            <>
              , <cite>{source}</cite>
            </>
          ) : null}
        </p>
      </blockquote>
    ),
    KeyFigure: ({
      value,
      unit,
      children,
    }: {
      value: string
      unit?: string
      children?: ReactNode
    }) => (
      <>
        <p>
          <strong>{unit ? `${value} ${unit}` : value}</strong>
        </p>
        {children}
      </>
    ),
    EditorialImage: FeedFigure,
    ScreenFigure: FeedFigure,
    // The two drawings are SVG set by the site's styles: a reader gets what
    // they say.
    SelectionField: ({
      totalLabel,
      selectedLabel,
    }: ComponentProps<typeof SelectionField>) => (
      <p>
        {totalLabel}. <strong>{selectedLabel}.</strong>
      </p>
    ),
    TrackerWires: ({ panels }: ComponentProps<typeof TrackerWires>) => (
      <ul>
        {panels.map(({ title, command, note }) => (
          <li key={title}>
            {command ? <code>{title}</code> : <strong>{title}</strong>}. {note}
          </li>
        ))}
      </ul>
    ),
  }
}

/**
 * Renders one article to the HTML of its `content:encoded`, from the same MDX
 * the site compiles, with the components of {@link createFeedComponents}. A
 * failure names the article, so that a broken build says which one to fix.
 */
export function renderFeedContent({
  slug,
  source,
  locale,
  pageUrl,
  cover,
}: FeedArticle): string {
  try {
    const { default: Content } = evaluateSync(source, {
      ...runtime,
      remarkPlugins,
      rehypePlugins,
    })

    return toHtml(
      <>
        {cover ? (
          <p>
            <img src={cover.src} alt={cover.alt} />
          </p>
        ) : null}
        <Content components={createFeedComponents(locale)} />
      </>,
      pageUrl,
    )
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(
      `Cannot render the feed entry of "${slug}" (${pageUrl}): ${reason}`,
      { cause: error },
    )
  }
}
