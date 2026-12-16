/**
 * The UI states a person or an agent can put the site in under `next dev`.
 * The palette (Cmd+K) runs a command on the current page, `?dev=<id>` runs it
 * once a page has loaded, and the catalogue (/dev/ui) links each component to
 * the command that shows it in its page. None of it ships: the palette is
 * left out of the export, and the catalogue is a `page.dev.tsx` route that
 * only `next dev` serves.
 */
export type DevCommandId =
  | 'cookie-notice'
  | 'resume-dialog'
  | 'index-table'
  | 'index-cards'
  | 'empty-search'
  | 'locale-en'
  | 'locale-fr'
  | 'not-found'
  | 'reset'

export type DevCommand = {
  id: DevCommandId
  label: string
  /** Pages, without locale prefix, where the command applies; elsewhere the
   * palette opens the first one. Absent: any page. */
  pages?: readonly string[]
}

export const DEV_COMMANDS: readonly DevCommand[] = [
  {
    id: 'cookie-notice',
    label: 'Réafficher l’encart cookies',
  },
  { id: 'resume-dialog', label: 'Ouvrir le dialogue de CV' },
  {
    id: 'index-table',
    label: 'Index en tableau',
    pages: ['/blog/', '/projects/'],
  },
  {
    id: 'index-cards',
    label: 'Index en cartes',
    pages: ['/blog/', '/projects/'],
  },
  {
    id: 'empty-search',
    label: 'Recherche sans résultat',
    pages: ['/blog/'],
  },
  { id: 'locale-en', label: 'Passer en anglais' },
  { id: 'locale-fr', label: 'Passer en français' },
  {
    id: 'not-found',
    label: 'Page introuvable',
    pages: ['/page-introuvable/'],
  },
  {
    id: 'reset',
    label: 'Tout remettre à zéro (cookies, stockage local)',
  },
]

export function readDevCommand(search: string): DevCommand | undefined {
  const id = new URLSearchParams(search).get('dev')
  return DEV_COMMANDS.find((command) => command.id === id)
}

/** The page where a command shows its state, with the command to run there. */
export function devCommandUrl(command: DevCommand): string {
  return `${command.pages?.[0] ?? '/'}?dev=${command.id}`
}

export function appliesOn(command: DevCommand, basePath: string): boolean {
  const page = basePath.endsWith('/') ? basePath : `${basePath}/`
  return !command.pages || command.pages.includes(page)
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function filterDevCommands(query: string): DevCommand[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)

  return DEV_COMMANDS.filter((command) => {
    const text = normalize(`${command.label} ${command.id}`)
    return words.every((word) => text.includes(word))
  })
}
