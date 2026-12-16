'use client'

import dynamic from 'next/dynamic'
import type { Locale } from '@/lib/i18n'

// Under `next build`, NODE_ENV is "production": the condition folds to null
// and the palette module never reaches the export (scripts/build.sh checks).
const DevPalette =
  process.env.NODE_ENV === 'development'
    ? dynamic(
        () =>
          import('@/features/dev-tools/ui/dev-palette').then(
            (module) => module.DevPalette,
          ),
        { ssr: false },
      )
    : null

type DevToolsProps = {
  locale: Locale
}

export function DevTools({ locale }: DevToolsProps) {
  return DevPalette ? <DevPalette locale={locale} /> : null
}
