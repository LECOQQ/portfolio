import type { ActivitySource } from './types.ts'

/** Public sources whose releases and star counts the sync records. */
export const activitySources = [
  {
    type: 'github',
    owner: 'LECOQQ',
    repo: 'qbit-ops',
  },
  {
    type: 'github',
    owner: 'LECOQQ',
    repo: 'Waitarr',
  },
] as const satisfies readonly ActivitySource[]
