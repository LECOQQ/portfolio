// Creates the MDX files of a new article or project page.
// Usage: make article SLUG=<slug> | make project SLUG=<slug>
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { scaffoldContent } from '../lib/content-scaffold.ts'

function localDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

const [kind = '', slug = ''] = process.argv.slice(2)

try {
  const scaffold = scaffoldContent({ kind, slug, today: localDate(new Date()) })
  const existing = scaffold.files.filter((file) => existsSync(file.path))
  if (existing.length > 0) {
    throw new Error(
      `Existe déjà : ${existing.map((file) => file.path).join(', ')}`,
    )
  }

  for (const file of scaffold.files) {
    mkdirSync(dirname(file.path), { recursive: true })
    writeFileSync(file.path, file.content, { flag: 'wx' })
  }
  mkdirSync(scaffold.imagesDirectory, { recursive: true })

  console.log(
    [
      'Créé :',
      ...scaffold.files.map((file) => `  ${file.path}`),
      `  ${scaffold.imagesDirectory}/`,
      'Le build réclame title et description tant qu’ils sont vides.',
      `Aperçu sous make run : ${scaffold.files.map((file) => file.route).join(' et ')}`,
    ].join('\n'),
  )
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
