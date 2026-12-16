import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Project } from '@/features/projects/application/projects'
import { PROJECT_TYPE_ACCENT_CLASS } from '@/features/projects/ui/project-colors'
import { ProjectCover } from '@/features/projects/ui/project-cover'
import { getProjectFigures } from '@/features/projects/ui/project-figures'
import { ProjectStatusBadge } from '@/features/projects/ui/project-status'
import { TechIconStack } from '@/features/projects/ui/tech-icon-stack'
import { DEFAULT_LOCALE, labelled, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type SpotlightProjectProps = {
  project: Project
  locale?: Locale
}

/**
 * The project curated via `spotlight` in frontmatter, laid out as the blog's
 * featured article: the cover on the first column of the cards' grid, the
 * text across the two others. Picked
 * explicitly (unlike the blog's "latest post"), since project relevance
 * doesn't track publish recency the way articles do.
 */
export function SpotlightProject({
  project,
  locale = DEFAULT_LOCALE,
}: SpotlightProjectProps) {
  const messages = getUiMessages(locale).projects
  // The two figures that read alone, releases and stars: the spotlight
  // teases the sheet, it does not repeat it.
  const figures = getProjectFigures(project, messages).slice(0, 2)

  return (
    <article className="group/featured relative grid gap-x-8 gap-y-5 lg:grid-cols-3">
      {/* Stretched link (not a wrapping <Link>): the tech icons below are
          themselves anchors, and nesting an <a> inside an <a> is invalid
          HTML that breaks hydration. See RecentProjects for the same
          pattern. */}
      <Link
        href={localizePath(`/projects/${project.slug}`, locale)}
        aria-label={labelled(messages.viewFeatured, project.title, locale)}
        className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-8 focus-visible:ring-offset-transparent focus-visible:outline-none"
      />

      <div className="relative aspect-video min-w-0 overflow-hidden rounded-xl border border-white/8 bg-white/4 transition-colors duration-300 group-hover/featured:border-white/20 lg:aspect-auto lg:min-h-56">
        {project.cover ? (
          <ProjectCover
            src={project.cover}
            alt={project.coverAlt ?? ''}
            focus={project.coverFocus}
            backdropSrc={project.coverBackdrop}
            priority
            sizes="(min-width: 1024px) 360px, calc(100vw - 3rem)"
          />
        ) : (
          <span
            aria-hidden="true"
            className="text-site-foreground/15 font-identity absolute inset-0 flex items-center justify-center text-5xl font-semibold"
          >
            {project.title[0]}
          </span>
        )}
      </div>

      <div className="relative flex min-w-0 flex-col lg:col-span-2">
        {/* The mascot weighs the right of the block, across from the name,
            as on the project's sheet. */}
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <p className="font-identity text-xs font-semibold tracking-[0.14em] uppercase">
              <span className="text-site-label">{messages.featured}</span>
              <span aria-hidden="true" className="text-site-foreground/30">
                {' · '}
              </span>
              <span className={PROJECT_TYPE_ACCENT_CLASS[project.type]}>
                {project.typeLabel}
              </span>
            </p>
            <h2 className="font-identity group-hover/featured:text-site-accent mt-3 text-2xl leading-tight font-semibold transition-colors duration-300 sm:text-3xl lg:text-4xl">
              {project.title}
            </h2>
            <div className="mt-3 flex items-center gap-4">
              <ProjectStatusBadge
                status={project.status}
                label={project.statusLabel}
                locale={project.contentLocale}
              />
              <span className="font-identity text-site-foreground/45 text-sm [font-variant-caps:small-caps]">
                {messages.since} {project.startedAtLabel}
              </span>
            </div>
          </div>
          {project.logo ? (
            <Image
              src={project.logo.src}
              alt=""
              width={128}
              height={128}
              className="size-20 shrink-0 transition-transform duration-300 group-hover/featured:-rotate-6 motion-reduce:transition-none sm:size-28"
            />
          ) : null}
        </div>
        <p className="text-site-foreground/60 mt-4 line-clamp-4 max-w-2xl text-sm leading-relaxed sm:text-base">
          {project.description}
        </p>
        <div className="relative mt-5 flex flex-wrap items-end justify-between gap-4">
          {figures.length > 0 ? (
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
              {figures.map((figure) => (
                <div
                  key={figure.label}
                  className="flex flex-row-reverse items-baseline justify-end gap-2"
                >
                  <dt className="font-identity text-site-foreground/50 text-sm font-semibold tracking-[0.08em] [font-variant-caps:small-caps]">
                    {figure.label}
                  </dt>
                  <dd className="font-identity text-site-label text-2xl leading-none font-semibold tracking-tight">
                    {figure.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <TechIconStack stack={project.stack} singleLine limit={5} />
          )}
          <span className="text-site-foreground/60 group-hover/featured:text-site-accent font-identity flex shrink-0 items-center gap-2 text-sm font-medium transition-colors">
            {messages.viewProject}
            <ArrowRight
              aria-hidden="true"
              size={18}
              className="transition-transform duration-300 group-hover/featured:translate-x-1"
            />
          </span>
        </div>
      </div>
    </article>
  )
}
