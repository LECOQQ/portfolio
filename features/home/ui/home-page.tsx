import { EndCta } from '@/components/end-cta'
import { MAIN_CONTENT } from '@/lib/main-content'
import { getRecentActivity } from '@/features/activity/activity'
import { HeroSection } from '@/features/home/ui/hero-section'
import { DashboardOverview } from '@/features/home/ui/dashboard-overview'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type HomePageProps = {
  locale?: Locale
}

/**
 * Home dashboard. Lives outside `app/` so the route files keep the exact
 * props contract Next.js validates for a page.
 */
export function HomePage({ locale = DEFAULT_LOCALE }: HomePageProps) {
  const activityItems = getRecentActivity(3, locale)
  const messages = getUiMessages(locale).home

  return (
    <main
      {...MAIN_CONTENT}
      className="relative isolate flex flex-1 flex-col items-center justify-center gap-10 overflow-hidden px-[clamp(1.5rem,5vw,5rem)] pt-24 pb-[clamp(1.5rem,5vw,5rem)]"
    >
      <HeroSection locale={locale} />
      <DashboardOverview activityItems={activityItems} locale={locale} />

      <div className="z-10 w-full max-w-5xl">
        <EndCta
          eyebrow={messages.endCtaEyebrow}
          body={messages.endCtaBody}
          topSpacingClassName=""
          locale={locale}
        />
      </div>
    </main>
  )
}
