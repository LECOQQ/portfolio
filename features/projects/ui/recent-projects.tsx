import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { getFeaturedProjects } from '@/features/projects/application/projects'
import Image from 'next/image'
import { ProjectCover } from '@/features/projects/ui/project-cover'
import { ProjectStatusBadge } from '@/features/projects/ui/project-status'
import { TechIconStack } from '@/features/projects/ui/tech-icon-stack'
import { ThrottleVisual } from '@/features/projects/ui/throttle-visual'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'

type RecentProjectsProps = {
  limit?: number
  locale?: Locale
}

export function RecentProjects({
  limit = 2,
  locale = DEFAULT_LOCALE,
}: RecentProjectsProps) {
  const projects = getFeaturedProjects(limit, locale)

  if (projects.length === 0) {
    return (
      <p className="font-identity text-site-foreground/40 text-sm">
        Aucun projet mis en avant pour l&apos;instant.
      </p>
    )
  }

  return (
    <ul className="-mt-6 grid flex-1 gap-5 sm:grid-cols-2 sm:gap-6">
      {projects.map((project, index) => (
        <li key={project.slug} className="relative h-full min-w-0">
          <div className="group/project relative flex h-full flex-col rounded-xl">
            {/* Stretched link: the whole card is clickable. It needs z-10 to
                paint above the image/content siblings below (both `relative`,
                so without an explicit z-index they'd stack on top per DOM
                order and swallow every click). Each tech icon carries its own
                z-20 (see TechIcon) so it stays independently clickable - but
                the arrow and the rest of this row are left unelevated on
                purpose, so a click there still falls through to this link
                instead of being silently swallowed. */}
            <Link
              href={localizePath(`/projects/${project.slug}`, locale)}
              aria-label={project.title}
              className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none focus-visible:ring-inset"
            />

            <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-white/4">
              {project.cover ? (
                <ProjectCover
                  src={project.cover}
                  alt=""
                  focus={project.coverFocus}
                  backdropSrc={project.coverBackdrop}
                  sizes="(min-width: 640px) 260px, calc(100vw - 4rem)"
                />
              ) : project.illustration ? (
                // The image is 16:9, as the drawing: it fills it exactly.
                <ThrottleVisual
                  alt={project.illustration.alt}
                  className="absolute inset-0 w-full"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="text-site-foreground/15 absolute inset-0 flex items-center justify-center text-2xl font-bold"
                >
                  {project.title[0]}
                </span>
              )}
            </div>
            {/* The mascot stands over the image's corner and leans in when
                the card is hovered, as on the projects page. */}
            {project.logo ? (
              <Image
                src={project.logo.src}
                alt=""
                width={480}
                height={480}
                sizes="6rem"
                className="pointer-events-none absolute -top-4 -right-5 z-20 w-16 drop-shadow-[0_10px_16px_rgb(0_0_0/0.45)] transition-transform duration-300 group-hover/project:-translate-y-1.5 group-hover/project:scale-105 group-hover/project:-rotate-6 motion-reduce:transition-none sm:w-[4.5rem]"
              />
            ) : null}

            {/* Fixed-height content block: status/date, title and description
                always reserve the same vertical space regardless of content
                length. Any leftover height (from the shared row's floor)
                collects above the stack/arrow row via mt-auto, never as a
                dead gap below it. */}
            <div className="flex min-w-0 flex-1 flex-col pt-3 pb-2">
              <div className="flex flex-nowrap items-baseline justify-between gap-x-2">
                <ProjectStatusBadge
                  status={project.status}
                  label={project.statusLabel}
                  locale={project.contentLocale}
                />
                <span className="font-identity text-site-foreground/40 shrink-0 text-sm whitespace-nowrap [font-variant-caps:small-caps]">
                  {project.startedAtLabel}
                </span>
              </div>
              <p className="font-identity text-site-foreground group-hover/project:text-site-accent mt-1 truncate text-base font-semibold transition-colors duration-300">
                {project.title}
              </p>
              <p className="text-site-foreground/50 mt-1 line-clamp-4 min-h-[5.7rem] text-sm leading-relaxed">
                {project.description}
              </p>

              <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                <TechIconStack stack={project.stack} limit={5} />
                <ArrowRight
                  aria-hidden="true"
                  size={18}
                  strokeWidth={1.75}
                  className="text-site-accent shrink-0 translate-x-0 transition-transform duration-200 group-hover/project:translate-x-1"
                />
              </div>
            </div>
          </div>

          {/* Separators sit beside the card, not inside it, so their
              negative offsets stay centred in the grid gutters. */}
          {index < projects.length - 1 && (
            <>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-2.5 h-px bg-white/7 sm:hidden"
              />
              <span
                aria-hidden="true"
                className="absolute inset-y-0 -right-3 hidden w-px bg-white/7 sm:block"
              />
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
