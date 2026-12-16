import { HomePage } from '@/features/home/ui/home-page'
import { ENGLISH_LOCALE } from '@/lib/i18n'
import { FallbackContent } from '@/ui/fallback-content'

export default function EnglishHomeRoute() {
  return (
    <FallbackContent contentLocale={ENGLISH_LOCALE}>
      <HomePage locale={ENGLISH_LOCALE} />
    </FallbackContent>
  )
}
