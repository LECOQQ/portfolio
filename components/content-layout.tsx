import { ArrowLeft } from 'lucide-react'
import { MAIN_CONTENT } from '@/lib/main-content'
import { getImageProps } from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ContentToc } from '@/components/content-toc'
import { MDX_PROSE_CLASSNAME } from '@/components/mdx/prose'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

const MDX_CONTENT_ID = 'mdx-content'

type ContentLayoutProps = {
  title: string
  description: string
  /** Page-specific metadata line (e.g. last updated date, publish date). */
  meta?: ReactNode
  /** Link back to the index this content belongs to (e.g. "Retour aux
   * écrits"), shown above the title. */
  back?: { href: string; label: string }
  cover?: {
    src: string
    alt: string
    focus?: { x: number; y: number }
  }
  footer?: ReactNode
  children: ReactNode
  locale?: Locale
}

/** The cover spans the reading column: 3xl, inside the page padding. */
const COVER_SIZES =
  '(min-width: 848px) 768px, (min-width: 640px) calc(100vw - 5rem), calc(100vw - 3rem)'

/**
 * The cover is the LCP image, served through the responsive variants the
 * custom loader maps. `getImageProps` gives a plain <img> with its srcset,
 * without shipping the next/image runtime to every page using this layout.
 *
 * The <picture> wrapper is deliberate: React emits an image preload hint for
 * any eager <img>, and the router would then fetch the cover of every
 * article linked from an index page. Inside <picture> it emits none, and the
 * eager high-priority <img> at the top of the page is found by the browser's
 * preload scanner anyway.
 */
function Cover({ src, alt, focus }: NonNullable<ContentLayoutProps['cover']>) {
  const { props } = getImageProps({
    src,
    alt,
    width: 1200,
    height: 675,
    sizes: COVER_SIZES,
    loading: 'eager',
    fetchPriority: 'high',
    className:
      'mt-6 aspect-video w-full rounded-2xl border border-white/7 object-cover',
    style: { objectPosition: `${focus?.x ?? 50}% ${focus?.y ?? 50}%` },
  })

  return (
    <picture>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img {...props} />
    </picture>
  )
}

/**
 * Generic page structure for MDX-backed content (legal pages and blog
 * articles): header chrome (title, description, meta) plus a prose
 * wrapper for the MDX body. Owns layout only - visual identity comes from
 * the MDX primitives and app/globals.css, not from this component.
 *
 * The page chrome (header, rule) and MDX body share a 66ch reading column so
 * their left and right edges stay aligned. The TOC is fixed in the left
 * viewport margin on xl+ so it stays on screen while scrolling.
 */
export function ContentLayout({
  title,
  description,
  meta,
  back,
  cover,
  footer,
  children,
  locale = DEFAULT_LOCALE,
}: ContentLayoutProps) {
  return (
    <main
      {...MAIN_CONTENT}
      className={`flex-1 px-6 pt-24 sm:px-10 ${footer ? 'pb-6' : 'pb-24'}`}
    >
      <ContentToc containerId={MDX_CONTENT_ID} locale={locale} />

      <div className="mx-auto w-full max-w-3xl">
        <article data-particle-muted>
          {back ? (
            <div className="mx-auto mb-4 max-w-[66ch]">
              <Link
                href={back.href}
                className="font-identity text-site-foreground/50 hover:text-site-accent focus-visible:ring-site-accent/40 -ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none"
              >
                <ArrowLeft aria-hidden="true" size={15} />
                {back.label}
              </Link>
            </div>
          ) : null}

          <header className="mx-auto max-w-[66ch] border-b border-white/7 pb-6">
            <h1
              aria-label={title.replace(/\s+/g, ' ')}
              className="font-identity text-3xl font-semibold tracking-tight whitespace-pre-line sm:text-4xl"
            >
              {title}
            </h1>
            <div className="mt-4">
              <p className="text-site-foreground/65 text-base leading-relaxed">
                {description}
              </p>
              {meta ? (
                <p className="text-site-foreground/45 mt-1 font-mono text-xs tracking-[0.02em] uppercase">
                  {meta}
                </p>
              ) : null}
            </div>
          </header>

          {cover ? <Cover {...cover} /> : null}

          <div className="relative mt-6">
            <div
              id={MDX_CONTENT_ID}
              className={`${MDX_PROSE_CLASSNAME} relative mx-auto max-w-[66ch] py-1 font-normal`}
            >
              {children}
            </div>
          </div>

          {footer ? (
            <footer className="mx-auto mt-16 max-w-[66ch]">{footer}</footer>
          ) : null}
        </article>
      </div>
    </main>
  )
}
