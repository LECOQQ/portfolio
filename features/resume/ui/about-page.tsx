import { EndCta } from '@/components/end-cta'
import { MAIN_CONTENT } from '@/lib/main-content'
import { ResumeRequestDialog } from '@/features/contact/ui/resume-request-dialog'
import { getAbout } from '@/features/resume/application/about'
import { AboutHeroAchievements } from '@/features/resume/ui/about-hero-achievements'
import { AboutHeroPortrait } from '@/features/resume/ui/about-hero-portrait'
import { AboutLandmarks } from '@/features/resume/ui/about-landmarks'
import { AboutRecentExperiences } from '@/features/resume/ui/about-recent-experiences'
import { AboutSkillsPlayground } from '@/features/resume/ui/about-skills-playground'
import { getSkillsPlayground } from '@/features/resume/application/skills-playground'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type AboutPageProps = {
  locale?: Locale
}

/**
 * About page. Lives outside `app/` so the route files keep the exact props
 * contract Next.js validates for a page.
 */
export function AboutPage({ locale = DEFAULT_LOCALE }: AboutPageProps) {
  const about = getAbout(locale)
  const skillsPlayground = getSkillsPlayground(locale)
  const aboutMessages = getUiMessages(locale).about

  return (
    <main
      {...MAIN_CONTENT}
      className="flex-1 px-6 pt-24 pb-[clamp(1.5rem,5vw,5rem)] sm:px-10"
    >
      <div className="mx-auto w-full max-w-[77.5rem]">
        <section
          data-particle-muted
          className="grid gap-10 lg:grid-cols-[minmax(0,5.45fr)_minmax(0,2.4fr)_minmax(0,3.75fr)] lg:pl-[max(0px,calc((100%_-_72rem)/2))]"
        >
          <header className="flex flex-col lg:h-full lg:justify-center">
            <div className="lg:mt-4">
              <p className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
                {about.hero.eyebrow}
              </p>
              <h1 className="font-identity mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
                {about.hero.title}
              </h1>
              <p className="text-site-foreground/65 mt-5 max-w-xl leading-relaxed">
                {about.hero.body.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
            </div>
          </header>

          <AboutHeroPortrait
            photo={about.hero.photo}
            className="mt-10 lg:mt-0"
          />

          {/* The voice on the left, the portrait, the proof on the right. */}
          <div className="flex flex-col justify-center lg:pl-24">
            <AboutHeroAchievements
              achievements={about.hero.achievements}
              locale={locale}
            />
          </div>
        </section>
      </div>

      <div className="mx-auto w-full max-w-6xl">
        <div
          aria-hidden="true"
          className="via-site-accent/20 mt-10 mb-8 h-px bg-linear-to-r from-transparent to-transparent lg:mt-1"
        />

        <section
          data-particle-muted
          className="grid gap-8 lg:grid-cols-[minmax(0,24fr)_minmax(0,76fr)] lg:items-start lg:gap-12"
        >
          <div className="lg:sticky lg:top-24">
            <h2 className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
              {aboutMessages.journeyEyebrow}
            </h2>
            <p className="font-identity text-site-foreground mt-3 text-2xl font-semibold tracking-tight">
              {aboutMessages.journeyTitle}
            </p>
            <p className="text-site-foreground/60 mt-4 text-sm leading-relaxed">
              {aboutMessages.journeyIntro}
            </p>

            <div className="mt-6">
              <ResumeRequestDialog
                analyticsLocation="about-recent-experiences"
                locale={locale}
              />
            </div>
          </div>

          <AboutRecentExperiences locale={locale} />
        </section>

        <div
          aria-hidden="true"
          className="via-site-accent/20 mt-10 mb-8 h-px bg-linear-to-r from-transparent to-transparent"
        />

        <section
          data-particle-muted
          className="grid gap-8 lg:grid-cols-[minmax(0,76fr)_minmax(0,24fr)] lg:items-start lg:gap-12"
        >
          {/* The heading on the right here, on the left for the journey
              above: the page alternates its sections. */}
          <div className="lg:sticky lg:top-24 lg:order-2">
            <h2 className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
              {skillsPlayground.eyebrow}
            </h2>
            <p className="font-identity text-site-foreground mt-3 text-2xl font-semibold tracking-tight">
              {skillsPlayground.title}
            </p>
            <p className="text-site-foreground/60 mt-4 text-sm leading-relaxed">
              {skillsPlayground.description}
            </p>
          </div>

          <AboutSkillsPlayground locale={locale} />
        </section>

        <div
          aria-hidden="true"
          className="via-site-accent/20 mt-10 mb-8 h-px bg-linear-to-r from-transparent to-transparent"
        />

        <AboutLandmarks locale={locale} />

        <EndCta
          eyebrow={aboutMessages.endCtaEyebrow}
          body={aboutMessages.endCtaBody}
          locale={locale}
        />
      </div>
    </main>
  )
}
