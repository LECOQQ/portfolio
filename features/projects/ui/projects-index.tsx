'use client'

import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { FilterDropdown } from '@/components/filter-dropdown'
import { SegmentedFilter } from '@/components/index-controls'
import { Pagination } from '@/components/pagination'
import { ViewToggle } from '@/components/view-toggle'
import { getProjectTypeLabels } from '@/features/projects/application/project-types'
import type { Project } from '@/features/projects/application/projects'
import { PROJECT_TYPE_ACCENT_CLASS } from '@/features/projects/ui/project-colors'
import { ProjectCover } from '@/features/projects/ui/project-cover'
import { ProjectsTable } from '@/features/projects/ui/projects-table'
import {
  getProjectStatusLabels,
  ProjectStatusBadge,
} from '@/features/projects/ui/project-status'
import { TechIconStack } from '@/features/projects/ui/tech-icon-stack'
import { ThrottleVisual } from '@/features/projects/ui/throttle-visual'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages, pluralize } from '@/lib/i18n-messages'
import {
  ALL_CHOICES,
  STATUS_PARAMETER,
  TYPE_PARAMETER,
  useChoiceParameter,
} from '@/lib/index-filters'
import { useIndexView } from '@/lib/index-view'
import { usePagination } from '@/lib/pagination-state'

type ProjectsIndexProps = {
  projects: Project[]
  /** Shown above the index: left out of the list while nothing filters it. */
  featuredSlug?: string | undefined
  locale?: Locale
}

type OpenFilter = 'status' | null

export function ProjectsIndex({
  projects,
  featuredSlug,
  locale = DEFAULT_LOCALE,
}: ProjectsIndexProps) {
  const messages = getUiMessages(locale).projects
  const viewLabels = getUiMessages(locale).common.indexView
  const [view, setView] = useIndexView()
  // Only the types that have a project: a choice that leads nowhere is noise.
  const typeFilterOptions = [
    { value: 'all', label: messages.allTypes },
    ...Object.entries(getProjectTypeLabels(locale))
      .filter(([value]) => projects.some((project) => project.type === value))
      .map(([value, label]) => ({ value, label })),
  ]
  const statusFilterOptions = [
    {
      value: 'all',
      label: messages.allStatuses,
    },
    ...Object.entries(getProjectStatusLabels(locale))
      .filter(([value]) => projects.some((project) => project.status === value))
      .map(([value, label]) => ({ value, label })),
  ]
  // With a single status, the filter would offer the whole list twice.
  const hasStatusChoice = statusFilterOptions.length > 2
  const [type, setType] = useChoiceParameter(
    TYPE_PARAMETER,
    typeFilterOptions.map((option) => option.value),
    ALL_CHOICES,
  )
  const [status, setStatus] = useChoiceParameter(
    STATUS_PARAMETER,
    hasStatusChoice
      ? statusFilterOptions.map((option) => option.value)
      : [ALL_CHOICES],
    ALL_CHOICES,
  )
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null)

  const isUnfiltered = type === 'all' && status === 'all'
  const filteredProjects = projects
    .filter((project) => !(isUnfiltered && project.slug === featuredSlug))
    .filter((project) => type === 'all' || project.type === type)
    .filter((project) => status === 'all' || project.status === status)
  const pagination = usePagination(filteredProjects)
  const visibleProjects = pagination.items

  return (
    <section aria-label={messages.allProjects} className="mt-14">
      <search
        data-particle-muted
        className="flex flex-wrap items-center gap-x-8 gap-y-4"
      >
        <SegmentedFilter
          label={messages.filterByType}
          value={type}
          options={typeFilterOptions}
          onChange={setType}
        />

        <div className="ml-auto flex items-center gap-3">
          {hasStatusChoice ? (
            <FilterDropdown
              id="status-filter"
              label={messages.filterByStatus}
              value={status}
              options={statusFilterOptions}
              open={openFilter === 'status'}
              onToggle={() =>
                setOpenFilter((current) =>
                  current === 'status' ? null : 'status',
                )
              }
              onChange={(value) => {
                setStatus(value)
                setOpenFilter(null)
              }}
              compact
            />
          ) : null}
          <ViewToggle view={view} onChange={setView} labels={viewLabels} />
        </div>
      </search>

      <p
        aria-live="polite"
        className="font-identity text-site-label mt-4 text-sm font-medium tracking-[0.08em] [font-variant-caps:small-caps]"
      >
        {filteredProjects.length}{' '}
        {pluralize(locale, filteredProjects.length, {
          one: messages.countOne,
          other: messages.countOther,
        })}
      </p>

      {view === 'table' ? (
        filteredProjects.length > 0 ? (
          <ProjectsTable projects={visibleProjects} locale={locale} />
        ) : (
          <p className="text-site-foreground/50 mt-10 text-sm">
            {messages.empty}
          </p>
        )
      ) : (
        <>
          {visibleProjects.length > 0 ? (
            <ol
              aria-label={messages.catalogue}
              data-particle-muted
              className="mt-3 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
            >
              {visibleProjects.map((project) => (
                <li key={project.slug}>
                  {/* Stretched link (not a wrapping <Link>): the tech icons
                  below are themselves anchors, and nesting an <a> inside
                  an <a> is invalid HTML that breaks hydration. See
                  RecentProjects for the same pattern. */}
                  <article className="group/card relative flex h-full flex-col rounded-xl">
                    <Link
                      href={localizePath(`/projects/${project.slug}`, locale)}
                      aria-label={project.title}
                      className="focus-visible:ring-offset-site-background absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-4 focus-visible:outline-none"
                    />

                    <div className="relative aspect-video overflow-hidden rounded-xl border border-white/8 bg-white/4 transition-colors duration-300 group-hover/card:border-white/20">
                      {project.cover ? (
                        <ProjectCover
                          src={project.cover}
                          alt={project.coverAlt ?? ''}
                          focus={project.coverFocus}
                          backdropSrc={project.coverBackdrop}
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, calc(100vw - 4rem)"
                        />
                      ) : project.illustration ? (
                        <ThrottleVisual
                          alt={project.illustration.alt}
                          className="h-full w-full"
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
                    {/* The mascot stands over the card's corner, out of its
                        frame, and leans in when the card is hovered. */}
                    {project.logo ? (
                      <Image
                        src={project.logo.src}
                        alt=""
                        width={480}
                        height={480}
                        sizes="7rem"
                        className="pointer-events-none absolute -top-9 -right-4 z-20 w-24 drop-shadow-[0_10px_16px_rgb(0_0_0/0.45)] transition-transform duration-300 group-hover/card:-translate-y-1.5 group-hover/card:scale-105 group-hover/card:-rotate-6 motion-reduce:transition-none sm:-right-10 sm:w-28"
                      />
                    ) : null}

                    <div className="relative mt-4 flex items-baseline justify-between gap-x-4">
                      <p
                        className={`font-identity text-sm font-semibold tracking-[0.08em] [font-variant-caps:small-caps] ${PROJECT_TYPE_ACCENT_CLASS[project.type]}`}
                      >
                        {project.typeLabel}
                      </p>
                      <span className="font-identity text-site-foreground/40 shrink-0 text-sm whitespace-nowrap [font-variant-caps:small-caps]">
                        {project.startedAtLabel}
                      </span>
                    </div>
                    <h3 className="font-identity group-hover/card:text-site-accent mt-1 text-lg leading-tight font-semibold transition-colors duration-300 sm:text-xl">
                      {project.title}
                    </h3>
                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <ProjectStatusBadge
                        status={project.status}
                        label={project.statusLabel}
                        locale={project.contentLocale}
                      />
                      {project.version ? (
                        <span className="font-identity text-site-foreground/40 shrink-0 text-sm whitespace-nowrap [font-variant-caps:small-caps]">
                          v{project.version}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-site-foreground/55 mt-2 line-clamp-3 text-sm leading-relaxed">
                      {project.description}
                    </p>

                    <div className="relative mt-auto flex items-center justify-between gap-3 pt-4">
                      <TechIconStack stack={project.stack} limit={5} />
                      <ArrowRight
                        aria-hidden="true"
                        size={20}
                        className="text-site-accent shrink-0 transition-transform duration-300 group-hover/card:translate-x-1"
                      />
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-site-foreground/50 mt-10 text-sm">
              {messages.empty}
            </p>
          )}
        </>
      )}

      <Pagination
        pagination={pagination}
        itemsLabel={messages.countOther}
        locale={locale}
      />
    </section>
  )
}
