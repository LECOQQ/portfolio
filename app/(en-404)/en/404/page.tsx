import type { Metadata } from 'next'
import NotFound from '@/app/(fr)/not-found'
import { ENGLISH_LOCALE } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'
import { NOT_INDEXED_ROBOTS } from '@/lib/site-config'

const messages = getUiMessages(ENGLISH_LOCALE).status

// The web server answers a dead `/en/...` link with this page and a 404
// status (see infra/nginx/default.conf.template). It is not listed in the
// registry, the sitemap or llms.txt.
export const metadata: Metadata = {
  title: messages.notFoundTitle,
  description: messages.notFoundDescription,
  robots: NOT_INDEXED_ROBOTS,
}

export default function EnglishNotFound() {
  return <NotFound locale={ENGLISH_LOCALE} />
}
