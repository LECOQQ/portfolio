'use client'

import { ArrowRight } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
  SearchField,
  SegmentedFilter,
  SortToggle,
} from '@/components/index-controls'
import { Pagination } from '@/components/pagination'
import { ViewToggle } from '@/components/view-toggle'
import { getBlogPostTypeLabels } from '@/features/blog/application/post-types'
import { getCoverObjectPosition } from '@/features/blog/application/cover'
import type { BlogPost } from '@/features/blog/application/posts'
import { BlogTable } from '@/features/blog/ui/blog-table'
import { ReaderCount } from '@/features/blog/ui/reader-count'
import { DEFAULT_LOCALE, labelled, localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages, pluralize } from '@/lib/i18n-messages'
import {
  ALL_CHOICES,
  type DateSort,
  SORT_PARAMETER,
  TYPE_PARAMETER,
  useChoiceParameter,
  useSearchParameter,
} from '@/lib/index-filters'
import { useIndexView } from '@/lib/index-view'
import { usePagination } from '@/lib/pagination-state'

type BlogIndexProps = {
  posts: BlogPost[]
  /** Shown above the index: left out of the list while nothing filters it. */
  featuredSlug?: string | undefined
  locale?: Locale
}

const LIST_TRANSITION = {
  duration: 0.6,
  ease: [0.4, 0, 0.2, 1] as const,
}

function normalize(value: string, locale: Locale): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase(locale)
}

export function BlogIndex({
  posts,
  featuredSlug,
  locale = DEFAULT_LOCALE,
}: BlogIndexProps) {
  const [catalogueHeight, setCatalogueHeight] = useState<number | null>(null)
  const catalogueContentRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const [view, setView] = useIndexView()

  // Measured again when the cards come back: the table view has no catalogue.
  useEffect(() => {
    const content = catalogueContentRef.current
    if (!content || typeof ResizeObserver === 'undefined') return

    const updateHeight = () => {
      setCatalogueHeight(content.getBoundingClientRect().height)
    }
    const observer = new ResizeObserver(updateHeight)

    updateHeight()
    observer.observe(content)

    return () => observer.disconnect()
  }, [view])

  const messages = getUiMessages(locale).blog
  const viewLabels = getUiMessages(locale).common.indexView
  // Only the types that have an article: a choice that leads nowhere is noise.
  const typeOptions = [
    { value: 'all', label: messages.allTypes },
    ...Object.entries(getBlogPostTypeLabels(locale))
      .filter(([value]) => posts.some((post) => post.type === value))
      .map(([value, label]) => ({ value, label })),
  ]
  const [type, setType] = useChoiceParameter(
    TYPE_PARAMETER,
    typeOptions.map((option) => option.value),
    ALL_CHOICES,
  )
  const [sort, setSort] = useChoiceParameter<DateSort>(
    SORT_PARAMETER,
    ['newest', 'oldest'],
    'newest',
  )
  const [query, setQuery] = useSearchParameter()
  const normalizedQuery = normalize(query.trim(), locale)
  const isUnfiltered = type === 'all' && !normalizedQuery
  const filteredPosts = posts
    .filter((post) => !(isUnfiltered && post.slug === featuredSlug))
    .filter((post) => type === 'all' || post.type === type)
    .filter((post) => {
      if (!normalizedQuery) return true

      return normalize(
        `${post.title} ${post.description} ${post.tags.join(' ')}`,
        locale,
      ).includes(normalizedQuery)
    })
    .sort((first, second) =>
      sort === 'newest'
        ? second.publishedAt.localeCompare(first.publishedAt)
        : first.publishedAt.localeCompare(second.publishedAt),
    )
  const pagination = usePagination(filteredPosts)
  const visiblePosts = pagination.items

  return (
    <section aria-label={messages.allArticles} className="mt-6">
      <search
        data-particle-muted
        className="flex flex-wrap items-center gap-x-8 gap-y-4"
      >
        <SegmentedFilter
          label={messages.filterByType}
          value={type}
          options={typeOptions}
          onChange={setType}
        />

        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 sm:ml-auto sm:w-auto sm:flex-nowrap">
          <SearchField
            label={messages.searchLabel}
            placeholder={messages.searchPlaceholder}
            value={query}
            onChange={setQuery}
          />
          {/* On a phone, under the full-width search, on the right. */}
          <div className="ml-auto flex items-center gap-3">
            <SortToggle
              label={messages.sortByDate}
              newest={messages.newest}
              oldest={messages.oldest}
              locale={locale}
              value={sort}
              onChange={setSort}
            />
            <ViewToggle view={view} onChange={setView} labels={viewLabels} />
          </div>
        </div>
      </search>

      <p
        aria-live="polite"
        className="font-identity text-site-label mt-4 text-sm font-medium tracking-[0.08em] [font-variant-caps:small-caps]"
      >
        {filteredPosts.length}{' '}
        {pluralize(locale, filteredPosts.length, {
          one: messages.countOne,
          other: messages.countOther,
        })}
      </p>

      {view === 'table' ? (
        filteredPosts.length > 0 ? (
          <BlogTable posts={visiblePosts} locale={locale} />
        ) : (
          <p className="text-site-foreground/50 mt-10 text-sm">
            {messages.empty}
          </p>
        )
      ) : (
        <motion.div
          data-testid="blog-catalogue-flow"
          initial={false}
          animate={{
            height:
              reduceMotion || catalogueHeight === null
                ? 'auto'
                : catalogueHeight,
          }}
          transition={{
            height: reduceMotion ? { duration: 0 } : LIST_TRANSITION,
          }}
          className={
            reduceMotion || catalogueHeight === null
              ? undefined
              : 'overflow-hidden'
          }
        >
          <div
            ref={catalogueContentRef}
            data-testid="blog-catalogue-content"
            className="flow-root"
          >
            {visiblePosts.length > 0 ? (
              <ol
                aria-label={messages.catalogue}
                data-particle-muted
                className="mt-3 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
              >
                <AnimatePresence initial={false} mode="popLayout">
                  {visiblePosts.map((post) => (
                    <motion.li
                      key={post.slug}
                      layout={!reduceMotion}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: 14, scale: 0.985 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        reduceMotion
                          ? { opacity: 1, y: 0, scale: 1 }
                          : { opacity: 0, y: -10, scale: 0.985 }
                      }
                      transition={{
                        duration: reduceMotion ? 0 : LIST_TRANSITION.duration,
                        ease: LIST_TRANSITION.ease,
                      }}
                    >
                      <Link
                        href={localizePath(`/blog/${post.slug}`, locale)}
                        aria-label={labelled(
                          messages.readArticle,
                          post.title,
                          locale,
                        )}
                        className="group/card focus-visible:ring-offset-site-background block h-full cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-4 focus-visible:outline-none"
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
                                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, calc(100vw - 4rem)"
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className="text-site-foreground/15 font-identity absolute inset-0 flex items-center justify-center text-5xl font-semibold"
                              >
                                {post.title[0]}
                              </span>
                            )}
                          </div>

                          <p className="font-identity text-site-label mt-4 text-sm font-semibold tracking-[0.08em] [font-variant-caps:small-caps]">
                            {post.typeLabel}
                          </p>
                          <h3 className="font-identity group-hover/card:text-site-accent mt-1 text-lg leading-tight font-semibold whitespace-pre-line transition-colors duration-300 sm:text-xl">
                            {post.displayTitle}
                          </h3>
                          <p className="text-site-foreground/55 mt-2 line-clamp-3 text-sm leading-relaxed">
                            {post.description}
                          </p>

                          <div className="mt-auto flex items-end justify-between gap-4 pt-4">
                            <p className="font-identity text-site-foreground/40 text-xs [font-variant-caps:small-caps]">
                              {post.meta}
                              <ReaderCount slug={post.slug} locale={locale} />
                            </p>
                            <ArrowRight
                              aria-hidden="true"
                              size={20}
                              className="text-site-accent shrink-0 transition-transform duration-300 group-hover/card:translate-x-1"
                            />
                          </div>
                        </article>
                      </Link>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
            ) : (
              <p className="text-site-foreground/50 mt-10 text-sm">
                {messages.empty}
              </p>
            )}
          </div>
        </motion.div>
      )}

      <Pagination
        pagination={pagination}
        itemsLabel={messages.countOther}
        locale={locale}
      />
    </section>
  )
}
