import { getJourneyChapters } from '@/features/resume/application/journey'
import type { JourneyDotTone } from '@/features/resume/application/journey'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

const dotClassByTone: Record<JourneyDotTone, string> = {
  live: 'bg-site-accent shadow-[0_0_6px_color-mix(in_srgb,var(--color-site-accent)_45%,transparent)]',
  accent: 'bg-site-accent/60',
  muted: 'bg-site-muted',
}

type AboutRecentExperiencesProps = {
  locale?: Locale
}

/**
 * Three-chapter narrative timeline for the About page: one node per chapter
 * on an open vertical line. Each chapter leads with its editorial title in
 * the label colour, the story it tells,
 * then one line for the role, the company and the period, then its summary
 * and two points. The current chapter's node is the glowing one.
 */
export function AboutRecentExperiences({
  locale = DEFAULT_LOCALE,
}: AboutRecentExperiencesProps) {
  const journeyChapters = getJourneyChapters(locale)

  return (
    <ol
      aria-label={getUiMessages(locale).about.journeyChapters}
      className="relative grid gap-12 before:absolute before:top-2 before:-bottom-1 before:left-[5px] before:w-px before:bg-white/8 before:content-['']"
    >
      {journeyChapters.map((chapter) => {
        const entry = (
          <li key={chapter.id} className="relative pl-8">
            <span
              aria-hidden="true"
              className={`absolute top-2 -left-px z-10 size-3 rounded-full ring-1 ring-white/25 ${dotClassByTone[chapter.dot]}`}
            />

            <div className="flex items-start gap-6">
              <div className="min-w-0 flex-1">
                <h3 className="font-identity text-site-label text-xl leading-snug font-semibold tracking-tight">
                  {chapter.title}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-identity text-site-foreground/70 text-sm font-medium">
                    {chapter.role} · {chapter.company}
                  </p>
                  <p className="font-identity text-site-foreground/45 shrink-0 text-[0.8125rem] font-medium whitespace-nowrap tabular-nums">
                    {chapter.period}
                  </p>
                </div>

                <p className="text-site-foreground/60 mt-3 text-sm leading-relaxed text-pretty">
                  {chapter.summary}
                </p>

                <ul className="mt-3 grid gap-1.5">
                  {chapter.points.map((point) => (
                    <li
                      key={point}
                      className="text-site-foreground/50 relative pl-4 text-sm leading-relaxed before:absolute before:top-[0.55em] before:left-0 before:size-1 before:rounded-full before:bg-white/25 before:content-['']"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Every chapter keeps the drawing's column, so the periods line
                  up even under a chapter without a drawing. */}
              {chapter.illustration ? (
                <div className="relative hidden h-40 w-52 shrink-0 self-center lg:block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={chapter.illustration.src}
                    alt={chapter.illustration.alt}
                    // Hidden on a phone and below the fold: loaded only near
                    // the screen, so a phone never downloads it.
                    loading="lazy"
                    decoding="async"
                    className="relative size-full object-contain"
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="hidden w-52 shrink-0 lg:block"
                />
              )}
            </div>
          </li>
        )

        return entry
      })}
    </ol>
  )
}
