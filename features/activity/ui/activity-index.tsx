import { ArrowLeft } from 'lucide-react'
import { MAIN_CONTENT } from '@/lib/main-content'
import Link from 'next/link'
import { getActivityJournal } from '@/features/activity/activity'
import { ActivityLog } from '@/features/activity/ui/activity-log'
import { DEFAULT_LOCALE, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type ActivityIndexProps = {
  locale?: Locale
}

export function ActivityIndex({ locale = DEFAULT_LOCALE }: ActivityIndexProps) {
  const messages = getUiMessages(locale).activity
  // The whole journal, newest first, folded as the home excerpt is.
  const items = getActivityJournal(locale)

  return (
    <main
      {...MAIN_CONTENT}
      className="flex flex-1 px-6 pt-24 pb-[clamp(1.5rem,5vw,5rem)] sm:px-10"
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* The log holds nothing but project releases, so it hands the
            reader back to the projects they belong to. */}
        <div className="pt-12 sm:pt-20">
          <Link
            href={localizePath('/projects', locale)}
            className="font-identity text-site-foreground/50 hover:text-site-accent focus-visible:ring-site-accent/40 -ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none"
          >
            <ArrowLeft aria-hidden="true" size={15} />
            {getUiMessages(locale).projects.backToIndex}
          </Link>
        </div>

        {/* Kept tight: the log follows straight on. */}
        <header
          data-particle-muted
          className="max-w-2xl pt-4 pb-2 sm:pt-6 sm:pb-4"
        >
          <p className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
            {messages.indexEyebrow}
          </p>
          <h1 className="font-identity mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            {messages.indexTitle}
          </h1>
          <p className="text-site-foreground/60 mt-5 max-w-xl leading-relaxed">
            {messages.indexIntro}
          </p>
        </header>

        <section
          data-particle-muted
          aria-label={messages.indexListLabel}
          className="pb-12"
        >
          <ActivityLog items={items} locale={locale} />
        </section>
      </div>
    </main>
  )
}
