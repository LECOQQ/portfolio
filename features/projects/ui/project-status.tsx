import type { ProjectStatus } from '@/lib/content-frontmatter'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

const STATUS_DOT_CLASS: Record<ProjectStatus, string> = {
  done: 'bg-sage',
  maintained: 'bg-sage',
  'in-progress': 'bg-ochre',
  'on-hold': 'bg-site-muted',
}

const STATUS_LABELS_BY_LOCALE: Record<Locale, Record<ProjectStatus, string>> = {
  'fr-FR': {
    done: 'Terminé',
    maintained: 'Maintenu',
    'in-progress': 'En cours de développement',
    'on-hold': 'En pause',
  },
  'en-US': {
    done: 'Completed',
    maintained: 'Maintained',
    'in-progress': 'In development',
    'on-hold': 'On hold',
  },
}

/** Default status labels, e.g. for a status filter - frontmatter can still
 * override the wording per project via `statusLabel`. */
export function getProjectStatusLabels(
  locale: Locale = DEFAULT_LOCALE,
): Record<ProjectStatus, string> {
  return STATUS_LABELS_BY_LOCALE[locale]
}

type ProjectStatusBadgeProps = {
  status: ProjectStatus
  label?: string | undefined
  locale?: Locale
}

/**
 * "Maintained" is a finished tool that still ships releases, as opposed to
 * "done", which no longer changes.
 *
 * "On hold" means the project is considered done for now - not actively
 * worked on, but not necessarily feature-complete either - as opposed to
 * "in-progress" which is under active development.
 *
 * `status` always drives the dot color; `label` lets frontmatter override
 * the wording (e.g. "Exploration" instead of "En cours de développement")
 * without touching what color that status renders as. `locale` is the locale
 * the sheet is written in, so an override authored in a translation is
 * honoured and an untranslated sheet keeps its French wording.
 */
export function ProjectStatusBadge({
  status,
  label: labelOverride,
  locale = DEFAULT_LOCALE,
}: ProjectStatusBadgeProps) {
  const dotClassName = STATUS_DOT_CLASS[status]
  const displayLabel = labelOverride ?? STATUS_LABELS_BY_LOCALE[locale][status]

  return (
    <p className="font-identity text-site-foreground/70 flex min-w-0 items-center gap-1.5 text-sm font-semibold tracking-[0.04em] [font-variant-caps:small-caps]">
      <span className="relative flex size-2 shrink-0" aria-hidden="true">
        <span
          className={`absolute inline-flex size-full animate-ping rounded-full opacity-75 motion-reduce:hidden ${dotClassName}`}
        />
        <span
          className={`relative inline-flex size-2 rounded-full ${dotClassName}`}
        />
      </span>
      <span className="truncate">{displayLabel}</span>
    </p>
  )
}
