import {
  ArrowRight,
  ArrowUpRight,
  FileText,
  GraduationCap,
  Heart,
} from 'lucide-react'
import Link from 'next/link'
import { getLandmarks } from '@/features/resume/application/landmarks'
import type { Publication } from '@/features/resume/application/publications'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

function PublicationEntry({
  publication,
  locale,
}: {
  publication: Publication
  locale: Locale
}) {
  const messages = getUiMessages(locale).about

  const content = (
    <>
      <h4 className="font-identity text-site-foreground group-hover/publication:text-site-accent text-base leading-snug font-semibold transition-colors duration-200">
        {publication.title}
      </h4>
      <p
        data-publication-meta
        className={`${landmarkDetailClassName} flex flex-wrap items-center gap-x-1.5`}
      >
        <span className={landmarkDateClassName}>{publication.year}</span>
        <span aria-hidden="true">·</span>
        {publication.conferenceAbbr}
        {publication.resource ? (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-site-accent/70 group-hover/publication:text-site-accent inline-flex items-center gap-1 transition-colors duration-200">
              {publication.resource.kind === 'article'
                ? messages.readArticle
                : messages.viewAbstract}
              <ArrowUpRight aria-hidden="true" size={13} strokeWidth={1.75} />
            </span>
          </>
        ) : null}
      </p>
    </>
  )

  if (!publication.resource) return <div>{content}</div>

  return (
    <a
      href={publication.resource.url}
      target="_blank"
      rel="noreferrer"
      className="group/publication block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      {content}
    </a>
  )
}

/** One mould for every entry of the three columns, as Apple's lists: the
 * title leads on the full width of its column, then one softer line that
 * opens with the date in the label colour. */
const landmarkTitleClassName =
  'font-identity text-site-foreground min-w-0 text-base leading-snug font-semibold text-pretty'
const landmarkDateClassName =
  'font-identity text-site-label font-medium whitespace-nowrap tabular-nums'
const landmarkDetailClassName = 'text-site-foreground/50 mt-1 text-[0.8125rem]'

function ResponsiveLandmarkSeparator() {
  return (
    <div data-landmark-separator aria-hidden="true" className="py-5 lg:hidden">
      <div className="via-site-accent/15 h-px bg-linear-to-r from-transparent to-transparent" />
    </div>
  )
}

type AboutLandmarksProps = {
  locale?: Locale
}

/**
 * Education, publications and personal interests presented as the final
 * editorial section before the contact call to action. Two publications only,
 * so the three columns keep about the same height; the link opens the rest.
 */
export function AboutLandmarks({
  locale = DEFAULT_LOCALE,
}: AboutLandmarksProps) {
  const landmarks = getLandmarks(locale)
  const messages = getUiMessages(locale).about

  return (
    <section data-particle-muted aria-labelledby="landmarks-title">
      <header className="max-w-3xl">
        <h2
          id="landmarks-title"
          className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase"
        >
          {landmarks.eyebrow}
        </h2>
        <p className="font-identity text-site-foreground mt-3 text-xl font-semibold tracking-tight sm:text-2xl">
          {landmarks.description}
        </p>
      </header>

      <div className="mt-8 grid gap-0 lg:grid-cols-[minmax(0,33fr)_minmax(0,43fr)_minmax(0,24fr)]">
        <article className="lg:pr-8">
          <div className="flex items-center gap-3">
            <span className="text-site-accent">
              <GraduationCap aria-hidden="true" size={22} strokeWidth={1.7} />
            </span>
            <h3 className="font-identity text-site-foreground text-lg font-semibold tracking-tight">
              {messages.degreesHeading}
            </h3>
          </div>

          <ol aria-label={messages.degreesLabel} className="mt-5 grid gap-5">
            {landmarks.degrees.map((degree) => (
              <li key={degree.id}>
                <h4 className={landmarkTitleClassName}>
                  {degree.subtitle}
                  {'\u00a0'}· {degree.title}
                </h4>
                <p className={landmarkDetailClassName}>
                  <span className={landmarkDateClassName}>{degree.period}</span>
                  {' · '}
                  {degree.institution}
                </p>
              </li>
            ))}
            {landmarks.additionalPrograms.map((program) => (
              <li key={program.id}>
                <h4 className={landmarkTitleClassName}>
                  {program.institution}
                  {'\u00a0'}· {program.title}
                </h4>
                <p className={landmarkDetailClassName}>
                  <span className={landmarkDateClassName}>
                    {program.period}
                  </span>
                  {' · '}
                  {messages.additionalTraining}
                </p>
              </li>
            ))}
          </ol>
        </article>

        <ResponsiveLandmarkSeparator />

        <article className="border-white/8 lg:border-l lg:px-8">
          <div className="flex items-center gap-3">
            <span className="text-site-accent">
              <FileText aria-hidden="true" size={22} strokeWidth={1.7} />
            </span>
            <h3 className="font-identity text-site-foreground text-lg font-semibold tracking-tight">
              {messages.latestPublications}
            </h3>
          </div>

          <ol
            aria-label={messages.latestPublications}
            className="mt-5 grid gap-5"
          >
            {landmarks.latestPublications.map((publication) => (
              <li key={publication.id}>
                <PublicationEntry publication={publication} locale={locale} />
              </li>
            ))}
          </ol>

          <Link
            href={localizePath('/articles', locale)}
            className="group/publications font-identity text-site-accent/75 hover:text-site-accent mt-6 ml-auto flex w-fit items-center gap-1.5 text-sm font-medium transition-colors duration-300"
          >
            <span className="relative">
              {messages.explorePublications}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover/publications:w-full motion-reduce:transition-none"
              />
            </span>
            <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
          </Link>
        </article>

        <ResponsiveLandmarkSeparator />

        <article className="border-white/8 lg:border-l lg:pl-8">
          <div className="flex items-center gap-3">
            <span className="text-site-accent">
              <Heart aria-hidden="true" size={22} strokeWidth={1.7} />
            </span>
            <h3 className="font-identity text-site-foreground text-lg font-semibold tracking-tight">
              {messages.outsideWork}
            </h3>
          </div>

          <ul aria-label={messages.interestsLabel} className="mt-5 grid gap-5">
            {landmarks.interests.map((interest) => (
              <li key={interest.id}>
                <h4 className={landmarkTitleClassName}>{interest.title}</h4>
                <p className={landmarkDetailClassName}>
                  {interest.description}
                </p>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  )
}
