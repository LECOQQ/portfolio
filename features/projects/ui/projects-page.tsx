import { EndCta } from '@/components/end-cta'
import { MAIN_CONTENT } from '@/lib/main-content'
import { getRecentActivity } from '@/features/activity/activity'
import { RecentActivity } from '@/features/activity/ui/recent-activity'
import { getProjects } from '@/features/projects/application/projects'
import { ProjectsIndex } from '@/features/projects/ui/projects-index'
import { SpotlightProject } from '@/features/projects/ui/spotlight-project'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type ProjectsPageProps = {
  locale?: Locale
}

/**
 * Projects index. Lives outside `app/` so the route files keep the exact
 * props contract Next.js validates for a page.
 */
export function ProjectsPage({ locale = DEFAULT_LOCALE }: ProjectsPageProps) {
  const projects = getProjects(locale)
  const spotlightProject = projects.find((project) => project.spotlight)
  const messages = getUiMessages(locale).projects

  return (
    <main
      {...MAIN_CONTENT}
      className="flex-1 px-6 pt-24 pb-[clamp(1.5rem,5vw,5rem)] sm:px-10"
    >
      <div className="mx-auto w-full max-w-6xl">
        <section
          data-particle-muted
          className="mb-8 border-b border-white/10 pb-8"
        >
          <header className="border-b border-white/10 pb-8">
            <p className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
              {messages.eyebrow}
            </p>
            <h1 className="font-identity mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              {messages.title}
            </h1>
            <p className="text-site-foreground/65 mt-4 leading-relaxed">
              {messages.intro}
            </p>
          </header>

          {spotlightProject ? (
            <div className="mt-8">
              <SpotlightProject project={spotlightProject} locale={locale} />
            </div>
          ) : null}
        </section>

        <ProjectsIndex
          projects={projects}
          featuredSlug={spotlightProject?.slug}
          locale={locale}
        />

        {/* Releases are a different kind of object than a project sheet, so
            the page shows them as their own block rather than linking out
            with a bare line the reader would read as one more project. */}
        <RecentActivity
          items={getRecentActivity(5, locale)}
          locale={locale}
          className="mt-14 border-t border-white/7 pt-10"
        />

        <EndCta
          eyebrow={messages.endCtaEyebrow}
          body={messages.endCtaBody}
          locale={locale}
        />
      </div>
    </main>
  )
}
