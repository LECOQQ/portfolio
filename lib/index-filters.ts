import { useState } from 'react'
import {
  PAGE_PARAMETER,
  useUrlSearch,
  writeUrlParameters,
} from '@/lib/pagination-state'

/**
 * The search, filters and sort of an index live in the address, next to the
 * page: Back, a reload and a shared link show the same list. The static
 * export renders the unfiltered list; the address applies once the page runs
 * in the browser. A value the page does not know is left out, without error.
 */
export const QUERY_PARAMETER = 'q'
export const TYPE_PARAMETER = 'type'
export const STATUS_PARAMETER = 'status'
export const SORT_PARAMETER = 'sort'

export const ALL_CHOICES = 'all'

export type DateSort = 'newest' | 'oldest'

/**
 * One choice among a few, held in the address. The fallback is the choice of
 * the page without a parameter. Choosing opens a history entry, on the first
 * page, so that Back returns to the previous list.
 */
export function useChoiceParameter<T extends string>(
  name: string,
  allowed: readonly T[],
  fallback: T,
): [T, (_value: T) => void] {
  const requested = new URLSearchParams(useUrlSearch()).get(name)
  const value = allowed.find((candidate) => candidate === requested) ?? fallback

  return [
    value,
    (next) =>
      writeUrlParameters(
        { [name]: next === fallback ? null : next, [PAGE_PARAMETER]: null },
        'push',
      ),
  ]
}

/**
 * The text of a search field, held in the address. The field keeps its own
 * text, so that typing never waits on the address; the address is written in
 * place, without a history entry per keystroke, and the field follows it
 * when Back or Forward changes it.
 */
export function useSearchParameter(): [string, (_value: string) => void] {
  const inAddress =
    new URLSearchParams(useUrlSearch()).get(QUERY_PARAMETER) ?? ''
  const [typed, setTyped] = useState(inAddress)
  const [seen, setSeen] = useState(inAddress)
  if (seen !== inAddress) {
    setSeen(inAddress)
    setTyped(inAddress)
  }

  return [
    typed,
    (next) => {
      setTyped(next)
      writeUrlParameters(
        {
          [QUERY_PARAMETER]: next === '' ? null : next,
          [PAGE_PARAMETER]: null,
        },
        'replace',
      )
    },
  ]
}
