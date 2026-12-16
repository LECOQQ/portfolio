import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type EndCtaProps = {
  /** Short accent line above the body, e.g. "La suite est en cours". */
  eyebrow: string
  /** One line per sentence, kept tight (no paragraph-style leading). */
  body: readonly string[]
  /** Space above the divider. Defaults to `mt-10` (2.5rem), matching the
   * homepage's `gap-10` between sections - the reference spacing every page
   * with an EndCta should match. Pages that already space their sections via
   * a flex/grid `gap` (e.g. the homepage itself) should pass `""` so the two
   * don't add up. */
  topSpacingClassName?: string
  locale?: Locale
}

/**
 * Closing band of a page (home, about, blog, projects):
 * an accent divider plus a short pitch nudging the reader toward /contact.
 * Sits between the page's content and the site footer. The CTA mirrors the
 * dashboard cards' link style (underline-on-hover, no filled button) so it
 * doesn't outweigh the rest of the page.
 */
export function EndCta({
  eyebrow,
  body,
  topSpacingClassName = 'mt-10',
  locale = DEFAULT_LOCALE,
}: EndCtaProps) {
  return (
    <section
      data-particle-muted
      aria-label="Contact"
      className={topSpacingClassName}
    >
      <div
        aria-hidden="true"
        className="via-site-accent/40 mb-8 h-px bg-linear-to-r from-transparent to-transparent"
      />
      <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:text-left">
        <div className="max-w-xl">
          <p className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
            {eyebrow}
          </p>
          <div className="text-site-foreground/60 mt-2">
            {body.map((line) => (
              <p key={line} className="leading-snug">
                {line}
              </p>
            ))}
          </div>
        </div>

        <Link
          href={localizePath('/contact', locale)}
          className="group/cta font-identity text-site-accent/75 hover:text-site-accent inline-flex shrink-0 items-center gap-1.5 text-sm font-medium transition-colors duration-300"
        >
          <span className="relative">
            {getUiMessages(locale).common.contactMe}
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/cta:w-full motion-reduce:transition-none"
            />
          </span>
          <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
        </Link>
      </div>
    </section>
  )
}
