import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const nginxTemplate = readFileSync('infra/nginx/default.conf.template', 'utf8')

describe('Nginx locale preference routing', () => {
  it('redirects both supported locale preferences at the request boundary', () => {
    expect(nginxTemplate).toContain('map "$cookie_locale:$uri"')
    expect(nginxTemplate).toContain('"en-US:/" /en/;')
    expect(nginxTemplate).toContain('~^fr-FR:/en/?$ /;')
    expect(nginxTemplate).toContain('about|activity|articles|contact')
    expect(nginxTemplate).toContain('return 307 $locale_redirect$is_args$args;')
  })

  it('keeps a default empty redirect and no rule for _next or images', () => {
    expect(nginxTemplate).toContain('default "";')
    expect(nginxTemplate).not.toMatch(/en-US:.*_next/)
    expect(nginxTemplate).not.toMatch(/en-US:.*images/)
  })

  it('leaves the reader counts outside the locale redirects', () => {
    const mapBlock = nginxTemplate.slice(0, nginxTemplate.indexOf('server {'))
    const patterns = [...mapBlock.matchAll(/^\s*~(\S+)\s/gm)].map(
      (match) => new RegExp(match[1]!),
    )
    const redirects = (key: string) =>
      patterns.some((pattern) => pattern.test(key))

    // The extraction itself must see the real rules.
    expect(redirects('en-US:/blog/an-article/')).toBe(true)
    expect(redirects('fr-FR:/en/blog/an-article/')).toBe(true)
    for (const cookie of ['en-US', 'fr-FR']) {
      expect(redirects(`${cookie}:/stats/readers.json`)).toBe(false)
      expect(redirects(`${cookie}:/en/stats/readers.json`)).toBe(false)
    }
  })
})

describe('Nginx locale redirect captures', () => {
  const mapBlock = nginxTemplate.slice(0, nginxTemplate.indexOf('server {'))
  const patterns = [...mapBlock.matchAll(/^\s*~(\S+)\s/gm)].map(
    (match) => new RegExp(match[1]!),
  )
  const capturedBy = (key: string) =>
    patterns.flatMap((pattern) => {
      const match = pattern.exec(key)
      return match ? match.slice(1).filter((text) => text !== undefined) : []
    })

  // $uri is decoded before the map sees it: %0d%0a arrives as a real CR LF.
  it.each([
    '\r\nSet-Cookie: injected=1/',
    '\nSet-Cookie: injected=1/',
    '\r\n',
    '\rSet-Cookie: injected=1/',
    '\r',
  ])('never captures a line break from the request path (%j)', (injection) => {
    const keys = [
      `en-US:/projects/x${injection}`,
      `en-US:/blog/x${injection}`,
      `fr-FR:/en/projects/x${injection}`,
      `fr-FR:/en/blog/x${injection}`,
    ]

    for (const key of keys) {
      expect(capturedBy(key).join('')).not.toMatch(/[\r\n]/)
    }
  })

  it('still redirects every published project and article slug', () => {
    const published = ['blog', 'projects'].flatMap((section) =>
      readdirSync(`content/${section}`).map((file) => ({
        section,
        slug: file.replace(/(\.en)?\.mdx$/, ''),
      })),
    )

    expect(published.length).toBeGreaterThan(0)
    for (const { section, slug } of published) {
      // A slug outside the class needs the class widened in both captures.
      const hint = `slug "${slug}" of ${section} is outside [A-Za-z0-9-]+: widen the slug class of both captures in infra/nginx/default.conf.template`

      expect(capturedBy(`en-US:/${section}/${slug}/`), hint).toEqual([
        `/${section}/${slug}/`,
      ])
      expect(capturedBy(`fr-FR:/en/${section}/${slug}`), hint).toEqual([
        `/${section}/${slug}`,
      ])
    }
  })

  it('still redirects the blog feed, with and without a trailing slash', () => {
    for (const suffix of ['', '/']) {
      expect(capturedBy(`en-US:/blog/rss.xml${suffix}`)).toEqual([
        `/blog/rss.xml${suffix}`,
      ])
      expect(capturedBy(`fr-FR:/en/blog/rss.xml${suffix}`)).toEqual([
        `/blog/rss.xml${suffix}`,
      ])
    }
  })

  it('emits only the redirect target and the query string in a response', () => {
    // A new variable in a response line is a new decoded input to review.
    const emitting = nginxTemplate
      .split('\n')
      .filter((line) => /^\s*(return|add_header|rewrite)\s/.test(line))
    const variables = new Set(
      emitting.flatMap((line) =>
        [...line.matchAll(/\$(?!\{)\w+/g)].map((match) => match[0]),
      ),
    )

    expect([...variables].sort()).toEqual([
      '$args',
      '$is_args',
      '$locale_redirect',
    ])
  })
})

const block = (header: string) =>
  nginxTemplate.match(
    new RegExp(`${header.replace(/[/.=]/g, '\\$&')} \\{[\\s\\S]*?\\n {4}\\}`),
  )?.[0]

describe('Nginx 404 file names', () => {
  const frenchNames = ['/404.html', '/404', '/404/', '/404/index.html']
  const englishNames = ['/en/404/', '/en/404/index.html']

  it.each([...frenchNames, ...englishNames])(
    'answers %s as an error page only, never to a request of its own',
    (name) => {
      const page = block(`location = ${name}`)

      expect(page, name).toBeDefined()
      expect(page).toContain('internal;')
      // `=200` would turn the page into a soft 404.
      expect(page).not.toMatch(/error_page 404 =/)
      expect(page).not.toMatch(/add_header|Set-Cookie/i)
    },
  )

  it('keeps the English file names on the English page', () => {
    // The server-level error_page would send a direct request to the French one.
    for (const name of englishNames) {
      expect(block(`location = ${name}`), name).toContain(
        'error_page 404 /en/404/;',
      )
    }
  })
})

describe('Nginx English 404', () => {
  const english = block('location /en/')
  const page = block('location = /en/404/')

  it('answers a dead English link with the English page, not the French one', () => {
    expect(english).toBeDefined()
    expect(english).toContain('error_page 404 /en/404/;')
    expect(page).toBeDefined()
    expect(page).toContain('internal;')
    // The page itself is the one the direct request falls back to.
    expect(page).toContain('error_page 404 /en/404/;')
  })

  it('keeps the status of the error and leaves the language cookie alone', () => {
    // `error_page 404 =200 ...` would turn the page into a soft 404, and a
    // header of its own would be a place to set a cookie.
    expect(english).not.toMatch(/error_page 404 =/)
    expect(english).not.toMatch(/add_header|Set-Cookie/i)
  })

  it('does not redirect a dead English link on the saved language', () => {
    const mapBlock = nginxTemplate.slice(0, nginxTemplate.indexOf('server {'))
    const patterns = [...mapBlock.matchAll(/^\s*~(\S+)\s/gm)].map(
      (match) => new RegExp(match[1]!),
    )

    for (const cookie of ['en-US', 'fr-FR']) {
      for (const path of ['/en/nowhere/', '/en/404/', '/en/blog/a/b/']) {
        expect(
          patterns.some((pattern) => pattern.test(`${cookie}:${path}`)),
          `${cookie}:${path}`,
        ).toBe(false)
      }
    }
  })
})

describe('Nginx reader counts', () => {
  // Whole directives, so a file that drifts in one block is caught.
  const includeLines = (block: string) =>
    [...block.matchAll(/^\s*(include .*;)\s*$/gm)].map((match) => match[1]!)
  const serverIncludes = includeLines(
    nginxTemplate
      .slice(nginxTemplate.indexOf('server {'))
      .split(/^\s+location /m)[0]!,
  )
  const location = nginxTemplate.match(
    /location = \/stats\/readers\.json \{[\s\S]*?\n {4}\}/,
  )?.[0]

  it('serves the mounted file without caching it', () => {
    expect(location).toBeDefined()
    expect(location).toContain('alias /usr/share/nginx/stats/readers.json;')
    expect(location).toContain('add_header Cache-Control "no-cache";')
  })

  it('includes the security headers of the server', () => {
    expect(serverIncludes.length).toBeGreaterThan(0)
    expect(includeLines(location ?? '')).toEqual(serverIncludes)
  })

  it('is mounted read-only', () => {
    const compose = readFileSync('infra/docker-compose.yml', 'utf8')

    expect(compose).toContain('./stats/data:/usr/share/nginx/stats:ro')
  })
})
