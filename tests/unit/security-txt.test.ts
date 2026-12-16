import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { siteConfig } from '@/lib/site-config'

const DAY_MS = 24 * 60 * 60 * 1000
const MIN_DAYS_LEFT = 30
const MAX_DAYS_LEFT = 365

function readFields(text: string) {
  const fields = new Map<string, string[]>()

  for (const line of text.split(/\r?\n/)) {
    if (line === '' || line.startsWith('#')) continue
    const separator = line.indexOf(':')
    const name = line.slice(0, separator)
    const value = line.slice(separator + 1).trim()
    fields.set(name, [...(fields.get(name) ?? []), value])
  }

  return fields
}

/** What is wrong with an Expires value at the given time, if anything. */
function expiryProblem(expires: string, now: Date) {
  // RFC 9116 asks for an RFC 3339 date-time, so the time zone is explicit.
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(
      expires,
    )
  ) {
    return `Expires is not an RFC 3339 date-time: ${expires}`
  }
  const daysLeft = (new Date(expires).getTime() - now.getTime()) / DAY_MS

  if (Number.isNaN(daysLeft)) return `Expires is not a date: ${expires}`
  if (daysLeft < MIN_DAYS_LEFT) {
    return `Expires in ${Math.floor(daysLeft)} days: renew security.txt`
  }
  if (daysLeft > MAX_DAYS_LEFT) {
    return `Expires in ${Math.floor(daysLeft)} days, more than a year away`
  }
  return null
}

describe('security.txt', () => {
  const text = readFileSync('public/.well-known/security.txt', 'utf8')
  const fields = readFields(text)

  it('is not close to its expiry, nor more than a year away', () => {
    expect(fields.get('Expires')).toHaveLength(1)
    expect(expiryProblem(fields.get('Expires')![0]!, new Date())).toBeNull()
  })

  it('judges the expiry against the clock it is given', () => {
    const expires = '2027-06-01T00:00:00Z'
    const daysBefore = (days: number) =>
      new Date(new Date(expires).getTime() - days * DAY_MS)

    expect(expiryProblem(expires, daysBefore(31))).toBeNull()
    expect(expiryProblem(expires, daysBefore(29))).toMatch(/renew/)
    expect(expiryProblem(expires, daysBefore(400))).toMatch(/more than a year/)
    expect(expiryProblem('2027-06-01', daysBefore(100))).toMatch(/RFC 3339/)
    expect(expiryProblem('', daysBefore(100))).toMatch(/RFC 3339/)
  })

  it('names the contact the site already publishes', () => {
    const contacts = fields.get('Contact') ?? []
    const published = readFileSync('content/legal/privacy.mdx', 'utf8')

    expect(contacts).toHaveLength(1)
    expect(contacts[0]).toMatch(/^mailto:[^\s@]+@[^\s@]+$/)
    expect(published).toContain(`(${contacts[0]})`)
  })

  it('declares its languages and its own address', () => {
    expect(fields.get('Preferred-Languages')).toEqual(['fr, en'])
    expect(fields.get('Canonical')).toEqual([
      `${siteConfig.url}/.well-known/security.txt`,
    ])
    expect(siteConfig.url).toMatch(/^https:\/\//)
  })

  it('holds only fields RFC 9116 defines', () => {
    const defined = [
      'Acknowledgments',
      'Canonical',
      'Contact',
      'Encryption',
      'Expires',
      'Hiring',
      'Policy',
      'Preferred-Languages',
    ]

    expect(
      [...fields.keys()].filter((name) => !defined.includes(name)),
    ).toEqual([])
  })
})
