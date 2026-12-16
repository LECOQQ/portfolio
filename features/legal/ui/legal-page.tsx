import { notFound } from 'next/navigation'
import { ContentLayout } from '@/components/content-layout'
import { getLegalDocument } from '@/features/legal/application/legal'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n'

const CONTENT_BASENAME_PATTERN = /^[a-z0-9-]+(\.[a-z]{2})?$/

type LegalPageProps = {
  slug: string
  locale?: Locale
}

/**
 * Renders a `content/legal/*.mdx` document in `locale`, falling back to the
 * canonical locale when no translation exists. Lives outside `app/` so the
 * route files keep the exact props contract Next.js validates for a page.
 */
export async function LegalPage({
  slug,
  locale = DEFAULT_LOCALE,
}: LegalPageProps) {
  const document = getLegalDocument(slug, locale)

  if (!document) notFound()

  // The basename comes from the content directory listing, never from a
  // request; the guard keeps the webpack context from widening by accident.
  if (!CONTENT_BASENAME_PATTERN.test(document.contentBasename)) {
    throw new Error(
      `Invalid legal document basename: ${document.contentBasename}.`,
    )
  }

  const { default: DocumentContent } = await import(
    `../../../content/legal/${document.contentBasename}.mdx`
  )

  return (
    <ContentLayout
      locale={locale}
      title={document.title}
      description={document.description}
      meta={document.meta}
    >
      <DocumentContent />
    </ContentLayout>
  )
}
