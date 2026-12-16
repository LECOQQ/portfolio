import { ArrowLeft, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { BlogPost } from '@/features/blog/application/posts'
import { DEFAULT_LOCALE, labelled, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type NavigationPost = Pick<BlogPost, 'slug' | 'title'>

type PostNavigationProps = {
  previous: NavigationPost | undefined
  next: NavigationPost | undefined
  locale?: Locale
}

const linkClassName =
  'group flex min-w-0 max-w-full items-center gap-2 rounded-lg py-1.5 text-site-foreground/45 transition-colors duration-300 hover:text-site-accent focus-visible:text-site-accent focus-visible:ring-2 focus-visible:ring-site-accent/40 focus-visible:outline-none'

export function PostNavigation({
  previous,
  next,
  locale = DEFAULT_LOCALE,
}: PostNavigationProps) {
  if (!previous && !next) return null

  const messages = getUiMessages(locale).blog

  return (
    <nav
      aria-label={messages.articleNavigation}
      className="grid grid-cols-2 gap-4 border-t border-white/7 pt-3"
    >
      {previous ? (
        <Link
          href={localizePath(`/blog/${previous.slug}`, locale)}
          rel="prev"
          aria-label={labelled(
            messages.previousArticle,
            previous.title,
            locale,
          )}
          className={`${linkClassName} justify-self-start`}
        >
          <ArrowLeft
            aria-hidden="true"
            className="shrink-0 transition-transform duration-300 group-hover:-translate-x-1"
            size={16}
          />
          <span className="font-identity truncate text-xs font-medium sm:text-sm">
            {previous.title}
          </span>
        </Link>
      ) : null}

      {next ? (
        <Link
          href={localizePath(`/blog/${next.slug}`, locale)}
          rel="next"
          aria-label={labelled(messages.nextArticle, next.title, locale)}
          className={`${linkClassName} justify-self-end text-right ${previous ? '' : 'col-start-2'}`}
        >
          <span className="font-identity truncate text-xs font-medium sm:text-sm">
            {next.title}
          </span>
          <ArrowRight
            aria-hidden="true"
            className="shrink-0 transition-transform duration-300 group-hover:translate-x-1"
            size={16}
          />
        </Link>
      ) : null}
    </nav>
  )
}
