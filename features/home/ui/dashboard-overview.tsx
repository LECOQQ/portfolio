import { Fragment } from 'react'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { ActivityItem } from '@/features/activity/types'
import { RecentActivity } from '@/features/activity/ui/recent-activity'
import { getDashboard } from '@/features/home/application/dashboard'
import { RecentExperiences } from '@/features/home/ui/recent-experiences'
import { RecentPosts } from '@/features/blog/ui/recent-posts'
import { RecentProjects } from '@/features/projects/ui/recent-projects'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

// Experiences and projects share a row: a hairline centred in the gutter
// separates them.
const dividerByVariant = {
  experiences: '',
  projects:
    "md:relative md:before:absolute md:before:inset-y-0 md:before:-left-6 md:before:w-px md:before:bg-white/7 md:before:content-['']",
  writings: '',
} as const

const columnSpanByVariant = {
  experiences: 'md:col-span-2',
  projects: 'md:col-span-3',
  writings: 'md:col-span-5',
} as const

type DashboardOverviewProps = {
  activityItems?: readonly ActivityItem[]
  locale?: Locale
}

/**
 * Entry sections highlighted below the home hero, open on the page like the
 * workshop releases: a title, its link, the content. Each section's width and
 * body are driven by its `variant`, not its position, so reordering or
 * removing one can't silently break another one's layout.
 */
export function DashboardOverview({
  activityItems = [],
  locale = DEFAULT_LOCALE,
}: DashboardOverviewProps) {
  return (
    <section
      aria-label={getUiMessages(locale).home.overview}
      className="z-10 grid w-full max-w-5xl gap-x-12 gap-y-16 md:grid-cols-5"
    >
      {getDashboard(locale).overview.map((card) => {
        const hasHeaderCta =
          card.variant === 'projects' || card.variant === 'writings'

        return (
          <Fragment key={card.title}>
            <article
              data-particle-muted
              className={`flex flex-col gap-8 ${columnSpanByVariant[card.variant]} ${dividerByVariant[card.variant]}`}
            >
              <div
                className={
                  hasHeaderCta
                    ? 'flex items-center justify-between gap-4'
                    : undefined
                }
              >
                <h2 className="font-identity text-site-foreground/75 text-lg font-semibold tracking-widest [font-variant-caps:small-caps] sm:text-xl">
                  {card.title}
                </h2>
                {hasHeaderCta && (
                  <Link
                    href={localizePath(card.cta.href, locale)}
                    className="group/cta font-identity text-site-accent/75 hover:text-site-accent inline-flex shrink-0 items-center gap-1.5 text-sm font-medium transition-colors duration-300"
                  >
                    <span className="relative">
                      {card.cta.label}
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/cta:w-full motion-reduce:transition-none"
                      />
                    </span>
                    <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
                  </Link>
                )}
              </div>

              <div className="flex flex-1 flex-col">
                {card.variant === 'experiences' && (
                  <RecentExperiences locale={locale} />
                )}
                {card.variant === 'projects' && (
                  <RecentProjects limit={2} locale={locale} />
                )}
                {card.variant === 'writings' && <RecentPosts locale={locale} />}

                {!hasHeaderCta && (
                  <div className="mt-auto flex justify-end pt-4">
                    <Link
                      href={localizePath(card.cta.href, locale)}
                      className="group/cta font-identity text-site-accent/75 hover:text-site-accent inline-flex items-center gap-1.5 text-sm font-medium transition-colors duration-300"
                    >
                      <span className="relative">
                        {card.cta.label}
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/cta:w-full motion-reduce:transition-none"
                        />
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        size={15}
                        strokeWidth={2}
                      />
                    </Link>
                  </div>
                )}
              </div>
            </article>

            {card.variant === 'projects' && (
              <RecentActivity items={activityItems} locale={locale} />
            )}
          </Fragment>
        )
      })}
    </section>
  )
}
