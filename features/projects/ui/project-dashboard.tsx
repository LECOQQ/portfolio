import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { INDEX_TABLE_ROW } from '@/components/index-table'
import { MAIN_CONTENT } from '@/lib/main-content'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { getActivityJournal } from '@/features/activity/activity'
import { ActivityTable } from '@/features/activity/ui/activity-table'
import { getCoverObjectPosition } from '@/features/blog/application/cover'
import { getBlogPost } from '@/features/blog/application/posts'
import type { Project } from '@/features/projects/application/projects'
import { PROJECT_TYPE_ACCENT_CLASS } from '@/features/projects/ui/project-colors'
import { getProjectFigures } from '@/features/projects/ui/project-figures'
import { ProjectStatusBadge } from '@/features/projects/ui/project-status'
import { DecisionsCarousel } from '@/features/projects/ui/decisions-carousel'
import { DemoVideo } from '@/features/projects/ui/demo-video'
import { ScreensGallery } from '@/features/projects/ui/screens-gallery'
import { ThrottleVisual } from '@/features/projects/ui/throttle-visual'
import type { ProjectDemo } from '@/lib/content-frontmatter'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { createProjectStructuredData } from '@/lib/structured-data'
import { JsonLd } from '@/ui/json-ld'

type ProjectDashboardProps = {
  project: Project
  /** Short MDX narrative on how the project is built, styled by the `prose`
   * wrapper below, not by the MDX authoring itself (ADR-004). */
  children: ReactNode
  locale?: Locale
}

const SECTION_TITLE_CLASSNAME =
  'font-identity text-site-label text-sm font-semibold tracking-[0.14em] uppercase'
const LINK_CLASSNAME =
  'group/link font-identity text-site-accent/80 hover:text-site-accent focus-visible:ring-site-accent/40 inline-flex items-center gap-1.5 rounded text-sm font-medium transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none'

const VIDEO_PATTERN = /\.(?:mp4|webm)$/i

/**
 * A sheet visual: a video loops with its poster first, a GIF keeps its
 * animation outside the image pipeline, any other image goes through it.
 */
function SheetMedia({
  item,
  sizes,
  priority = false,
  videoLabels,
}: {
  item: ProjectDemo
  sizes: string
  priority?: boolean
  videoLabels?: { play: string; pause: string }
}) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/8 bg-white/4">
      {VIDEO_PATTERN.test(item.src) ? (
        <DemoVideo
          src={item.src}
          poster={item.poster}
          label={item.alt}
          playLabel={videoLabels?.play ?? ''}
          pauseLabel={videoLabels?.pause ?? ''}
        />
      ) : item.src.toLowerCase().endsWith('.gif') ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.src}
          alt={item.alt}
          loading={priority ? 'eager' : 'lazy'}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <Image
          src={item.src}
          alt={item.alt}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover"
        />
      )}
    </div>
  )
}

/**
 * A project told as a case study, for someone who wants to know why it
 * exists and what its author learnt: the header and the project at work,
 * the figures, why, the choices with the screens that show them, the
 * strengths under the hood (or, without them, how it is built), then its
 * latest releases. Every section after
 * the header shows only when the sheet has something to say in it.
 */
export function ProjectDashboard({
  project,
  children,
  locale = DEFAULT_LOCALE,
}: ProjectDashboardProps) {
  const messages = getUiMessages(locale).projects
  const activityMessages = getUiMessages(locale).activity
  const relatedPosts = project.relatedPosts
    .map((slug) => getBlogPost(slug, locale))
    .filter((post) => post !== undefined)
  // The header links to the first one; the end of the sheet lists them all.
  const [relatedPost] = relatedPosts
  // A composed illustration stands in for a demo, before the cover.
  const heroIllustration = project.demo ? undefined : project.illustration
  const heroMedia: ProjectDemo | undefined =
    project.demo ??
    (project.cover && !heroIllustration
      ? { src: project.cover, alt: project.coverAlt ?? project.title }
      : undefined)
  const hasHero = Boolean(heroMedia ?? heroIllustration)
  const figures = getProjectFigures(project, messages)
  // The first line of the why leads in large type, as a press lede; the
  // lines after it follow in body size, one beat each.
  const [whyLede, ...whyBeats] = (project.why ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const latestReleases = project.releaseProject
    ? getActivityJournal(locale)
        .filter((entry) => entry.project === project.releaseProject)
        .slice(0, 3)
    : []

  return (
    <main {...MAIN_CONTENT} className="flex-1 px-6 pt-24 pb-24 sm:px-10">
      <JsonLd data={createProjectStructuredData(project, locale)} />
      <div className="mx-auto w-full max-w-5xl" data-particle-muted>
        <Link
          href={localizePath('/projects', locale)}
          className="font-identity text-site-foreground/50 hover:text-site-accent focus-visible:ring-site-accent/40 -ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none"
        >
          <ArrowLeft aria-hidden="true" size={15} />
          {messages.backToIndex}
        </Link>

        <header
          className={`mt-8 grid items-center gap-6 sm:gap-8 lg:gap-12 ${project.logo ? 'sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_auto]' : 'lg:grid-cols-[minmax(0,1fr)_auto]'}`}
        >
          {project.logo ? (
            <Image
              src={project.logo.src}
              alt={project.logo.alt}
              width={176}
              height={176}
              priority
              className="size-28 shrink-0 sm:size-40 lg:size-44"
            />
          ) : null}
          <div className="min-w-0 lg:self-end">
            <h1 className="font-identity text-4xl font-semibold tracking-tight sm:text-5xl">
              {project.title}
            </h1>
            <p className="text-site-foreground/70 mt-3 max-w-xl leading-relaxed text-pretty sm:text-lg">
              {project.description}
            </p>
            {/* Follows the description it goes on from, and keeps the column of
                the facts no taller than this one. */}
            {project.site ? (
              <div className="mt-4 flex">
                <a
                  href={project.site}
                  target="_blank"
                  rel="noreferrer"
                  data-umami-event="project-site-click"
                  data-umami-event-location="project-detail"
                  data-umami-event-project={project.slug}
                  className={LINK_CLASSNAME}
                >
                  {messages.viewSite.replace('{project}', project.title)}
                  <ArrowUpRight aria-hidden="true" size={15} />
                </a>
              </div>
            ) : null}
          </div>
          {/* The facts and the ways out weigh the right of the header, as an
              app store puts the action across from the name. */}
          <div
            className={`flex flex-col gap-4 lg:col-span-1 lg:items-end lg:self-end lg:text-right ${project.site ? '' : 'lg:pb-1'} ${project.logo ? 'sm:col-span-2' : ''}`}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 lg:flex-col lg:items-end">
              <p
                className={`font-identity text-sm font-semibold tracking-[0.08em] [font-variant-caps:small-caps] ${PROJECT_TYPE_ACCENT_CLASS[project.type]}`}
              >
                {project.typeLabel}
              </p>
              <ProjectStatusBadge
                status={project.status}
                label={project.statusLabel}
                locale={project.contentLocale}
              />
              <span className="font-identity text-site-foreground/45 text-sm [font-variant-caps:small-caps]">
                {messages.since} {project.startedAtLabel}
              </span>
              {project.mentions.map((mention) => (
                <a
                  key={mention.href}
                  href={mention.href}
                  target="_blank"
                  rel="noreferrer"
                  className="font-identity text-site-foreground/45 hover:text-site-accent focus-visible:ring-site-accent/40 inline-flex items-center gap-1 rounded text-sm transition-colors duration-300 [font-variant-caps:small-caps] focus-visible:ring-2 focus-visible:outline-none"
                >
                  {mention.label}
                  <ArrowUpRight aria-hidden="true" size={13} />
                </a>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 lg:justify-end">
              {project.link ? (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noreferrer"
                  data-umami-event="project-link-click"
                  data-umami-event-location="project-detail"
                  data-umami-event-project={project.slug}
                  className={LINK_CLASSNAME}
                >
                  {messages.viewCode}
                  <ArrowUpRight aria-hidden="true" size={15} />
                </a>
              ) : null}
              {relatedPost ? (
                <Link
                  href={localizePath(`/blog/${relatedPost.slug}`, locale)}
                  className={LINK_CLASSNAME}
                >
                  {messages.readArticle}
                  <ArrowRight aria-hidden="true" size={15} />
                </Link>
              ) : null}
            </div>
          </div>
        </header>

        {hasHero || figures.length > 0 ? (
          <div className="mt-12 grid items-center gap-8 lg:grid-cols-12 lg:gap-12 lg:pl-8">
            {heroIllustration ? (
              <div
                className={
                  figures.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'
                }
              >
                <ThrottleVisual
                  alt={heroIllustration.alt}
                  motionLabels={{
                    play: messages.playDemo,
                    pause: messages.pauseDemo,
                  }}
                  className="rounded-2xl border border-white/8"
                />
              </div>
            ) : heroMedia ? (
              <div
                className={
                  figures.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'
                }
              >
                <SheetMedia
                  item={heroMedia}
                  sizes={
                    figures.length > 0
                      ? '(min-width: 1024px) 42rem, 100vw'
                      : '(min-width: 1024px) 64rem, 100vw'
                  }
                  priority
                  videoLabels={{
                    play: messages.playDemo,
                    pause: messages.pauseDemo,
                  }}
                />
              </div>
            ) : null}
            {figures.length > 0 ? (
              <section
                aria-label={messages.figures}
                className={
                  hasHero
                    ? 'lg:col-span-4 lg:self-stretch lg:pl-10'
                    : 'lg:col-span-12'
                }
              >
                <dl
                  className={`grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 ${hasHero ? 'lg:h-full lg:grid-cols-1 lg:content-center lg:gap-y-9' : 'lg:grid-cols-4'}`}
                >
                  {/* Beside the demo, each figure reads as a line of a spec
                      sheet: the number, then what it counts, so the column
                      fills its width instead of leaving a void on the right. */}
                  {figures.map((figure) => (
                    <div
                      key={figure.label}
                      className={`flex flex-col ${hasHero ? 'lg:grid lg:grid-cols-[3.5rem_1fr] lg:items-center lg:gap-x-4' : ''}`}
                    >
                      <dt
                        className={`font-identity text-site-foreground/55 order-2 mt-2 text-sm font-semibold tracking-[0.08em] [font-variant-caps:small-caps] ${hasHero ? `lg:col-start-2 lg:mt-0 ${figure.detail ? 'lg:self-end' : 'lg:row-span-2'}` : ''}`}
                      >
                        {figure.label}
                      </dt>
                      <dd
                        className={`font-identity text-site-label order-1 text-4xl leading-none font-semibold tracking-tight sm:text-5xl lg:text-4xl ${hasHero ? 'lg:col-start-1 lg:row-span-2 lg:row-start-1' : ''}`}
                      >
                        {figure.value}
                      </dd>
                      {figure.detail ? (
                        <dd
                          className={`text-site-foreground/45 order-3 mt-0.5 text-sm ${hasHero ? 'lg:col-start-2 lg:self-start' : ''}`}
                        >
                          {figure.detail}
                        </dd>
                      ) : null}
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
        ) : null}

        {project.why ? (
          <section
            aria-labelledby="project-why"
            className="mt-24 grid gap-6 lg:grid-cols-12 lg:gap-12"
          >
            <h2
              id="project-why"
              className={`${SECTION_TITLE_CLASSNAME} lg:col-span-3 lg:pt-2`}
            >
              {messages.why}
            </h2>
            <div className="lg:col-span-9">
              <p className="font-identity text-site-foreground/85 text-xl leading-snug font-medium tracking-tight text-pretty sm:text-2xl">
                {whyLede}
              </p>
              {whyBeats.length > 0 ? (
                <div className="mt-5 grid gap-1.5">
                  {whyBeats.map((beat) => (
                    <p
                      key={beat}
                      className="text-site-foreground/70 text-lg leading-relaxed text-pretty"
                    >
                      {beat}
                    </p>
                  ))}
                </div>
              ) : null}
              {project.whyAnswer ? (
                <p className="text-site-foreground/90 mt-5 text-lg leading-relaxed font-medium text-pretty">
                  {project.whyAnswer}
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        {project.screens.length > 0 ? (
          <section aria-labelledby="project-screens" className="mt-28">
            <h2 id="project-screens" className={SECTION_TITLE_CLASSNAME}>
              {messages.screens}
            </h2>
            <div className="mt-8">
              <ScreensGallery
                screens={project.screens}
                label={messages.screens}
              />
            </div>
          </section>
        ) : null}

        {project.decisions.length > 0 ? (
          <section aria-labelledby="project-decisions" className="mt-28">
            {/* The intro follows the title on its line, as an aside. */}
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h2 id="project-decisions" className={SECTION_TITLE_CLASSNAME}>
                {messages.decisions}
              </h2>
              {project.decisionsIntro ? (
                <p className="text-site-foreground/45 text-base italic">
                  {/* Under the title on a phone, the dash would open the line. */}
                  <span aria-hidden="true" className="hidden sm:inline">
                    -{' '}
                  </span>
                  {project.decisionsIntro}
                </p>
              ) : null}
            </div>
            <div className="mt-10">
              <DecisionsCarousel
                decisions={project.decisions}
                logo={project.logo}
                label={messages.decisions}
                previousLabel={messages.previousDecision}
                nextLabel={messages.nextDecision}
                slideLabel={messages.slideOf}
                motionLabels={{
                  play: messages.playDemo,
                  pause: messages.pauseDemo,
                }}
              />
            </div>
          </section>
        ) : null}

        {project.guides.length > 0 ? (
          <section aria-labelledby="project-guides" className="mt-28">
            <h2 id="project-guides" className={SECTION_TITLE_CLASSNAME}>
              {messages.guides}
            </h2>
            {/* One line per problem, as in the tables of the site: the
                problem, its answer, the way there. The hover band reaches
                past the column, so the text keeps its edge. */}
            <ul className="-mx-3 mt-5">
              {project.guides.map((guide) => (
                <li key={guide.href} className={INDEX_TABLE_ROW}>
                  <a
                    href={guide.href}
                    target="_blank"
                    rel="noreferrer"
                    data-umami-event="project-guide-click"
                    data-umami-event-project={project.slug}
                    className="group/guide focus-visible:ring-site-accent/40 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-1 rounded-xl px-3 py-4 transition-colors duration-300 hover:bg-white/4 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none sm:grid-cols-[16rem_minmax(0,1fr)_auto]"
                  >
                    <h3 className="font-identity text-site-foreground group-hover/guide:text-site-accent text-lg leading-snug font-semibold tracking-tight transition-colors duration-300 motion-reduce:transition-none">
                      {guide.title}
                    </h3>
                    <p className="text-site-foreground/65 col-start-1 leading-relaxed text-pretty sm:col-start-2">
                      {guide.body}
                    </p>
                    <ArrowUpRight
                      aria-hidden="true"
                      size={18}
                      className="text-site-accent col-start-2 row-start-1 self-center transition-transform duration-300 group-hover/guide:translate-x-0.5 group-hover/guide:-translate-y-0.5 motion-reduce:transition-none sm:col-start-3"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {project.highlights.length > 0 ? (
          <section aria-labelledby="project-hood" className="mt-28">
            <h2 id="project-hood" className={SECTION_TITLE_CLASSNAME}>
              {messages.underTheHood}
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {project.highlights.map((highlight) => (
                <li
                  key={highlight.title}
                  className="rounded-2xl border border-white/8 bg-white/4 p-6 sm:p-7"
                >
                  {highlight.label ? (
                    <p className="font-identity text-site-label mb-2 text-sm font-semibold tracking-[0.08em] [font-variant-caps:small-caps]">
                      {highlight.label}
                    </p>
                  ) : null}
                  <h3 className="font-identity text-site-foreground text-lg font-semibold tracking-tight">
                    {highlight.title}
                  </h3>
                  <p className="text-site-foreground/65 mt-3 leading-relaxed text-pretty">
                    {highlight.body}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : project.hasBody ? (
          <section
            aria-labelledby="project-behind"
            className="mt-28 grid gap-6 lg:grid-cols-12 lg:gap-12"
          >
            <h2
              id="project-behind"
              className={`${SECTION_TITLE_CLASSNAME} lg:col-span-3 lg:pt-1`}
            >
              {messages.behindTheScenes}
            </h2>
            <div className="lg:col-span-9">
              <div className="prose prose-sm sm:prose-base prose-p:mt-0 prose-p:mb-5 prose-li:my-0.5 prose-code:before:content-none prose-code:after:content-none max-w-3xl font-normal">
                {children}
              </div>
            </div>
          </section>
        ) : null}

        {latestReleases.length > 0 ? (
          <section aria-labelledby="project-releases" className="mt-28">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="project-releases" className={SECTION_TITLE_CLASSNAME}>
                {messages.latestReleases}
              </h2>
              <Link
                href={localizePath('/activity', locale)}
                className={LINK_CLASSNAME}
              >
                {activityMessages.allActivity}
                <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>
            <ActivityTable
              items={latestReleases}
              label={messages.latestReleases}
              locale={locale}
              className="mt-5"
            />
          </section>
        ) : null}

        {relatedPosts.length > 0 ? (
          <section aria-labelledby="project-learn-more" className="mt-28">
            <h2 id="project-learn-more" className={SECTION_TITLE_CLASSNAME}>
              {messages.learnMore}
            </h2>
            <ul className="mt-6 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={localizePath(`/blog/${post.slug}`, locale)}
                    className="group/card focus-visible:ring-offset-site-background block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-4 focus-visible:outline-none"
                  >
                    <article className="flex h-full flex-col">
                      <div className="relative aspect-video overflow-hidden rounded-xl border border-white/8 bg-white/4 transition-colors duration-300 group-hover/card:border-white/20">
                        {post.cover ? (
                          <Image
                            src={post.cover}
                            alt={post.coverAlt ?? ''}
                            fill
                            className="object-cover"
                            style={{
                              objectPosition: getCoverObjectPosition(
                                post.coverFocus,
                              ),
                            }}
                            sizes="(min-width: 1024px) 20rem, (min-width: 640px) 50vw, calc(100vw - 3rem)"
                          />
                        ) : null}
                      </div>
                      <p className="font-identity text-site-label mt-4 text-sm font-semibold tracking-[0.08em] [font-variant-caps:small-caps]">
                        {post.typeLabel}
                      </p>
                      <h3 className="font-identity group-hover/card:text-site-accent mt-1 text-lg leading-tight font-semibold whitespace-pre-line transition-colors duration-300">
                        {post.displayTitle}
                      </h3>
                      <p className="text-site-foreground/55 mt-2 line-clamp-3 text-sm leading-relaxed">
                        {post.description}
                      </p>
                      <div className="mt-auto flex items-end justify-between gap-4 pt-4">
                        <p className="font-identity text-site-foreground/40 text-xs [font-variant-caps:small-caps]">
                          {post.meta}
                        </p>
                        <ArrowRight
                          aria-hidden="true"
                          size={20}
                          className="text-site-accent shrink-0 transition-transform duration-300 group-hover/card:translate-x-1"
                        />
                      </div>
                    </article>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  )
}
