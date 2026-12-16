import { ArticlesList } from '@/features/resume/ui/articles-list'
import { MAIN_CONTENT } from '@/lib/main-content'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type ArticlesPageProps = {
  locale?: Locale
}

/**
 * Research papers, in the shape of the other index pages: the page header,
 * then the filtered and sorted list. Publications keep their published English
 * titles in both locales.
 */
export function ArticlesPage({ locale = DEFAULT_LOCALE }: ArticlesPageProps) {
  const messages = getUiMessages(locale).articles

  return (
    <main
      {...MAIN_CONTENT}
      className="flex-1 px-6 pt-24 pb-[clamp(1.5rem,5vw,5rem)] sm:px-10"
    >
      <div className="mx-auto w-full max-w-6xl">
        <header data-particle-muted>
          <p className="font-identity text-site-label text-sm font-semibold tracking-widest uppercase">
            {messages.eyebrow}
          </p>
          <h1 className="font-identity mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            {messages.title}
          </h1>
          <p className="text-site-foreground/65 mt-5 max-w-2xl leading-relaxed text-pretty">
            {messages.intro}
          </p>
        </header>

        <ArticlesList locale={locale} />
      </div>
    </main>
  )
}
