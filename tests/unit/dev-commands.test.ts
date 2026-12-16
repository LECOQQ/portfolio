import { describe, expect, it } from 'vitest'
import {
  appliesOn,
  DEV_COMMANDS,
  devCommandUrl,
  filterDevCommands,
  readDevCommand,
} from '@/features/dev-tools/application/dev-commands'
import { createCookieNoticeRemoval } from '@/lib/cookie-notice'

function command(id: string) {
  const found = DEV_COMMANDS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`No dev command ${id}.`)
  return found
}

describe('dev commands', () => {
  it('gives every command its own identifier', () => {
    const ids = DEV_COMMANDS.map((candidate) => candidate.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('reads the command named in the URL', () => {
    expect(readDevCommand('?dev=resume-dialog')?.id).toBe('resume-dialog')
    expect(readDevCommand('?q=x&dev=reset')?.id).toBe('reset')
  })

  it('ignores an unknown or missing command', () => {
    expect(readDevCommand('?dev=unknown')).toBeUndefined()
    expect(readDevCommand('')).toBeUndefined()
  })

  it('opens the page a command needs', () => {
    expect(devCommandUrl(command('empty-search'))).toBe(
      '/blog/?dev=empty-search',
    )
    expect(devCommandUrl(command('cookie-notice'))).toBe('/?dev=cookie-notice')
  })

  it('knows where a command applies', () => {
    expect(appliesOn(command('index-table'), '/projects/')).toBe(true)
    expect(appliesOn(command('index-table'), '/projects')).toBe(true)
    expect(appliesOn(command('index-table'), '/')).toBe(false)
    expect(appliesOn(command('cookie-notice'), '/about/')).toBe(true)
  })

  it('filters by words, accents and identifiers aside', () => {
    expect(filterDevCommands('encart').map((found) => found.id)).toEqual([
      'cookie-notice',
    ])
    expect(filterDevCommands('ETAT zero')).toEqual([])
    expect(filterDevCommands('remettre zero').map((found) => found.id)).toEqual(
      ['reset'],
    )
    expect(filterDevCommands('dialog').map((found) => found.id)).toEqual([
      'resume-dialog',
    ])
    expect(filterDevCommands('')).toHaveLength(DEV_COMMANDS.length)
  })

  it('expires the cookie notice dismissal on the whole site', () => {
    expect(createCookieNoticeRemoval()).toBe(
      'cookie-notice=; Path=/; Max-Age=0',
    )
  })
})
