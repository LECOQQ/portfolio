'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import { notify } from '@/lib/pagination-state'

function RouterSearchWatcher() {
  const search = useSearchParams()
  useEffect(notify, [search])
  return null
}

/**
 * Tells the indexes that the router changed the address (a link to the same
 * page without its filters), which fires no `popstate`. It renders nothing:
 * the Suspense boundary keeps the client-side rendering `useSearchParams`
 * asks for off the pages, whose lists stay in the static HTML.
 */
export function UrlSearchSync() {
  return (
    <Suspense fallback={null}>
      <RouterSearchWatcher />
    </Suspense>
  )
}
