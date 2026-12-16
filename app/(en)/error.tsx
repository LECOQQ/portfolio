'use client'

import FrenchErrorPage from '@/app/(fr)/error'
import { ENGLISH_LOCALE } from '@/lib/i18n'

type EnglishErrorPageProps = {
  error: Error & { digest?: string }
  reset: () => void
}

export default function EnglishErrorPage(props: EnglishErrorPageProps) {
  return <FrenchErrorPage {...props} locale={ENGLISH_LOCALE} />
}
