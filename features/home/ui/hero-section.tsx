import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { getDashboard } from '@/features/home/application/dashboard'
import { DashboardHeroCard } from '@/features/home/ui/dashboard-hero'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type HeroSectionProps = {
  locale?: Locale
}

/**
 * Home hero section: the identity card sitting next to the name/tagline intro.
 */
export function HeroSection({ locale = DEFAULT_LOCALE }: HeroSectionProps) {
  const { intro } = getDashboard(locale)

  return (
    <div className="z-10 flex w-full max-w-5xl flex-col items-center gap-10 md:flex-row md:items-center md:justify-center md:gap-12 md:pb-12 lg:gap-16">
      {/* The photo spans the body of the header: its bottom on the links,
          its top on the name; the contact icons hang below it. */}
      <div className="order-2 md:order-none md:self-end">
        <DashboardHeroCard locale={locale} />
      </div>

      <section
        data-particle-muted
        className="order-1 max-w-2xl p-[clamp(1.5rem,4vw,3.5rem)] md:order-none md:p-0"
        aria-labelledby="home-title"
      >
        <div className="mb-6 flex items-center justify-end gap-3">
          <span aria-hidden="true" className="bg-site-accent/70 h-0.5 w-18" />
          <p className="font-identity text-site-foreground/65 text-sm font-medium tracking-[0.18em] whitespace-nowrap [font-variant-caps:small-caps]">
            {intro.eyebrow}
          </p>
        </div>

        <h1
          id="home-title"
          className="font-identity text-[clamp(2.75rem,8vw,6.5rem)] leading-[0.75] font-semibold tracking-[-0.04em] [font-variant-caps:small-caps]"
        >
          <span className="block">{intro.name.lead}</span>{' '}
          <span className="block">{intro.name.accent}</span>
        </h1>

        <p className="font-identity text-site-foreground/85 mt-12 text-[clamp(1rem,1.6vw,1.2rem)] leading-relaxed font-medium">
          {intro.pitch}
        </p>
        <p className="text-site-foreground/70 mt-3 text-[clamp(0.95rem,1.5vw,1.15rem)] leading-relaxed text-pretty">
          {intro.currentRole} {intro.sideProjects}
        </p>

        <nav
          aria-label={getUiMessages(locale).home.shortcuts}
          className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3"
        >
          {intro.ctas.map((cta) => (
            <Link
              key={cta.href}
              href={localizePath(cta.href, locale)}
              className="font-identity text-site-accent/75 hover:text-site-accent group inline-flex items-center gap-1.5 text-sm font-medium transition-colors duration-300"
            >
              <span className="relative">
                {cta.label}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 left-0 h-0.5 w-0 bg-current transition-[width] duration-300 ease-out group-hover:w-full motion-reduce:transition-none"
                />
              </span>
              <ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
            </Link>
          ))}
        </nav>
      </section>
    </div>
  )
}
