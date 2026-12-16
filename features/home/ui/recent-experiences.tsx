import { Award } from 'lucide-react'
import { getProfessionalExperiences } from '@/features/resume/application/experiences'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type RecentExperiencesProps = {
  locale?: Locale
}

/**
 * Compact career timeline used in the home dashboard. One clear hierarchy
 * per entry, as in Apple's lists: the role leads, the period trails on its
 * line, the company and the context follow in softer tones. The current
 * entry shows by its filled dot, not by a badge. Two entries only, each
 * told in a sentence or two.
 */
export function RecentExperiences({
  locale = DEFAULT_LOCALE,
}: RecentExperiencesProps) {
  const recentExperiences = getProfessionalExperiences(locale).slice(0, 2)

  return (
    <ol
      aria-label={getUiMessages(locale).home.recentExperiences}
      className="relative -mt-4 grid gap-10 before:absolute before:top-2 before:bottom-2 before:left-[4.5px] before:w-px before:bg-white/8 before:content-['']"
    >
      {recentExperiences.map((experience) => (
        <li key={experience.id} className="relative pl-6">
          <span
            aria-hidden="true"
            className={`absolute top-[0.4rem] left-0 z-10 size-2.5 rounded-full ${
              experience.current
                ? 'bg-site-accent shadow-[0_0_8px_color-mix(in_srgb,var(--color-site-accent)_55%,transparent)]'
                : 'bg-site-background border border-white/25'
            }`}
          />

          <div className="flex items-baseline justify-between gap-3">
            <p className="font-identity text-site-foreground min-w-0 text-sm font-semibold">
              {experience.role}
            </p>
            <p className="font-identity text-site-label shrink-0 text-[0.8125rem] font-medium whitespace-nowrap tabular-nums">
              {experience.period}
            </p>
          </div>
          <p className="text-site-foreground/60 mt-1 text-sm">
            {experience.company}
          </p>
          {experience.recognition && (
            <p className="text-site-label mt-2.5 flex items-start gap-1.5 text-[0.8125rem] font-medium">
              <Award
                aria-hidden="true"
                size={15}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0"
              />
              <span className="min-w-0 flex-1">{experience.recognition}</span>
            </p>
          )}
          <p className="text-site-foreground/50 mt-2.5 text-sm leading-relaxed text-pretty whitespace-pre-line">
            {experience.context}
          </p>
        </li>
      ))}
    </ol>
  )
}
