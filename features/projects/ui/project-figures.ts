import type { Project } from '@/features/projects/application/projects'
import type { getUiMessages } from '@/lib/i18n-messages'

export type ProjectFigure = {
  label: string
  value: string
  detail?: string | undefined
}

/**
 * What a reader can check and weigh, shared by the sheet and the spotlight:
 * how much shipped, the stars, then the authored facts. The latest version
 * rides along as the detail of the count.
 */
export function getProjectFigures(
  project: Project,
  messages: ReturnType<typeof getUiMessages>['projects'],
): ProjectFigure[] {
  return [
    ...(project.releaseCount
      ? [
          {
            label: messages.releaseCount,
            value: String(project.releaseCount),
            detail: project.version
              ? `${messages.latestPrefix}v${project.version}`
              : undefined,
          },
        ]
      : []),
    ...(project.stars !== undefined && project.forge
      ? [
          {
            label: messages.stars.replace('{forge}', project.forge),
            value: String(project.stars),
          },
        ]
      : []),
    ...project.indicators,
  ]
}
