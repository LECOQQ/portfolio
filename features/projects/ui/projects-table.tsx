import Link from 'next/link'
import {
  INDEX_TABLE_CELL,
  INDEX_TABLE_HEADER_CELL,
  INDEX_TABLE_ROW,
  INDEX_TABLE_WRAPPER,
} from '@/components/index-table'
import type { Project } from '@/features/projects/application/projects'
import { PROJECT_TYPE_ACCENT_CLASS } from '@/features/projects/ui/project-colors'
import { ProjectStatusBadge } from '@/features/projects/ui/project-status'
import { localizePath, type Locale } from '@/lib/i18n'
import { getUiMessages } from '@/lib/i18n-messages'

type ProjectsTableProps = {
  projects: Project[]
  locale: Locale
}

const headerCellClassName = INDEX_TABLE_HEADER_CELL
const metaCellClassName = `font-identity text-site-foreground/45 px-4 py-3.5 whitespace-nowrap [font-variant-caps:small-caps] ${INDEX_TABLE_CELL}`

export function ProjectsTable({ projects, locale }: ProjectsTableProps) {
  const messages = getUiMessages(locale).projects

  return (
    <div data-particle-muted className={`mt-3 ${INDEX_TABLE_WRAPPER}`}>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{messages.catalogue}</caption>
        <thead className="font-identity text-site-foreground/45 text-xs tracking-[0.08em] [font-variant-caps:small-caps]">
          <tr className="border-b border-white/12">
            <th scope="col" className={headerCellClassName}>
              {messages.tableColumns.project}
            </th>
            <th
              scope="col"
              className={`${headerCellClassName} hidden sm:table-cell`}
            >
              {messages.tableColumns.type}
            </th>
            <th scope="col" className={`${headerCellClassName} sm:w-full`}>
              {messages.tableColumns.status}
            </th>
            <th
              scope="col"
              className={`${headerCellClassName} hidden md:table-cell`}
            >
              {messages.tableColumns.version}
            </th>
            <th
              scope="col"
              className={`${headerCellClassName} hidden md:table-cell`}
            >
              {messages.tableColumns.date}
            </th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.slug} className={INDEX_TABLE_ROW}>
              <td
                className={`px-4 py-3.5 sm:whitespace-nowrap ${INDEX_TABLE_CELL}`}
              >
                <Link
                  href={localizePath(`/projects/${project.slug}`, locale)}
                  className="font-identity text-site-foreground hover:text-site-accent focus-visible:ring-site-accent/40 rounded font-semibold transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
                >
                  {project.title}
                </Link>
              </td>
              <td
                className={`${metaCellClassName} hidden sm:table-cell ${PROJECT_TYPE_ACCENT_CLASS[project.type]}`}
              >
                {project.typeLabel}
              </td>
              <td
                className={`px-4 py-3.5 max-md:rounded-r-xl max-md:pr-3 ${INDEX_TABLE_CELL}`}
              >
                <ProjectStatusBadge
                  status={project.status}
                  label={project.statusLabel}
                  locale={project.contentLocale}
                />
              </td>
              <td className={`${metaCellClassName} hidden md:table-cell`}>
                {project.version ? `v${project.version}` : null}
              </td>
              <td className={`${metaCellClassName} hidden md:table-cell`}>
                {project.startedAtLabel}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
