import { describe, expect, it } from 'vitest'
import {
  blogFrontmatterSchema,
  legalFrontmatterSchema,
  parseFrontmatter,
  projectFrontmatterSchema,
  SLUG_PATTERN,
  splitFrontmatter,
} from '@/lib/content-frontmatter'

describe('isoDateSchema', () => {
  it.each(['2026-07-04', '2024-02-29'])('accepts %s', (date) => {
    expect(
      parseFrontmatter(
        legalFrontmatterSchema,
        { title: 'T', description: 'D', updatedAt: date },
        'content/legal/privacy.mdx',
      ).updatedAt,
    ).toBe(date)
  })

  it.each(['2026-13-45', '2026-02-30', '2026-00-10', '2025-02-29', '2026-7-4'])(
    'rejects %s, naming the file',
    (date) => {
      expect(() =>
        parseFrontmatter(
          legalFrontmatterSchema,
          { title: 'T', description: 'D', updatedAt: date },
          'content/legal/privacy.mdx',
        ),
      ).toThrowError(/content\/legal\/privacy\.mdx[\s\S]*updatedAt/)
    },
  )
})

describe('splitFrontmatter', () => {
  it('splits the header from the body', () => {
    expect(splitFrontmatter('---\ntitle: A\n---\nBody\n')).toEqual({
      yaml: 'title: A',
      body: 'Body\n',
    })
  })

  it('reads a CRLF file the same way', () => {
    expect(splitFrontmatter('---\r\ntitle: A\r\n---\r\nBody\r\n')).toEqual({
      yaml: 'title: A',
      body: 'Body\r\n',
    })
  })

  it('closes at the first fence that starts a line, not at one in a value', () => {
    expect(
      splitFrontmatter('---\ntitle: a---b\nnote: x\n---\nBody\n---\nMore\n'),
    ).toEqual({ yaml: 'title: a---b\nnote: x', body: 'Body\n---\nMore\n' })
  })

  it('does not take a longer dash run for a closing fence', () => {
    expect(splitFrontmatter('---\ntitle: A\n----\nBody\n').yaml).toBe('')
  })

  it('accepts an empty header and a header with no body', () => {
    expect(splitFrontmatter('---\n---\nBody')).toEqual({
      yaml: '',
      body: 'Body',
    })
    expect(splitFrontmatter('---\ntitle: A\n---')).toEqual({
      yaml: 'title: A',
      body: '',
    })
  })

  it('treats a source without a closed header as all body', () => {
    expect(splitFrontmatter('Body\n---\nx\n---\n')).toEqual({
      yaml: '',
      body: 'Body\n---\nx\n---\n',
    })
    expect(splitFrontmatter('---\ntitle: A\n')).toEqual({
      yaml: '',
      body: '---\ntitle: A\n',
    })
  })
})

describe('SLUG_PATTERN', () => {
  it.each(['one', 'a-b-2', '2026-recap'])('accepts %s', (slug) => {
    expect(SLUG_PATTERN.test(slug)).toBe(true)
  })

  it.each(['', 'Upper', 'a_b', '-a', 'a-', 'a--b', 'a b'])(
    'rejects "%s"',
    (slug) => {
      expect(SLUG_PATTERN.test(slug)).toBe(false)
    },
  )
})

describe('parseFrontmatter', () => {
  it('accepts valid legal frontmatter', () => {
    const frontmatter = parseFrontmatter(
      legalFrontmatterSchema,
      {
        title: 'Confidentialité',
        description: 'Politique de confidentialité du site.',
        updatedAt: '2026-07-04',
      },
      'content/legal/privacy.mdx',
    )

    expect(frontmatter).toEqual({
      title: 'Confidentialité',
      description: 'Politique de confidentialité du site.',
      updatedAt: '2026-07-04',
    })
  })

  it('accepts valid blog frontmatter', () => {
    const frontmatter = parseFrontmatter(
      blogFrontmatterSchema,
      {
        title: 'Un article',
        description: "Résumé de l'article.",
        publishedAt: '2026-01-15',
        tags: ['next', 'mdx'],
        type: 'article',
        cover: '/images/blog/un-article/cover.webp',
        coverAlt: "Couverture de l'article.",
        coverFocus: { x: 55, y: 28 },
      },
      'content/blog/un-article.mdx',
    )

    expect(frontmatter.tags).toEqual(['next', 'mdx'])
    expect(frontmatter.type).toBe('article')
    expect(frontmatter.coverFocus).toEqual({ x: 55, y: 28 })
  })

  it('rejects a GIF blog cover', () => {
    expect(() =>
      parseFrontmatter(
        blogFrontmatterSchema,
        {
          title: 'Un article',
          description: "Résumé de l'article.",
          publishedAt: '2026-01-15',
          tags: [],
          type: 'article',
          cover: '/images/blog/un-article/demo.gif',
        },
        'content/blog/un-article.mdx',
      ),
    ).toThrowError(/cover/)
  })

  it('rejects cover focus coordinates outside the image bounds', () => {
    expect(() =>
      parseFrontmatter(
        blogFrontmatterSchema,
        {
          title: 'Un article',
          description: "Résumé de l'article.",
          publishedAt: '2026-01-15',
          tags: [],
          type: 'article',
          coverFocus: { x: 101, y: -1 },
        },
        'content/blog/un-article.mdx',
      ),
    ).toThrowError(/coverFocus/)
  })

  it('names the file in the error of an invalid frontmatter', () => {
    expect(() =>
      parseFrontmatter(
        legalFrontmatterSchema,
        { title: '', updatedAt: 'not-a-date' },
        'content/legal/privacy.mdx',
      ),
    ).toThrowError(/content\/legal\/privacy\.mdx/)
  })

  it('rejects a missing required field', () => {
    expect(() =>
      parseFrontmatter(legalFrontmatterSchema, {}, 'content/legal/privacy.mdx'),
    ).toThrowError(/title/)
  })

  it('accepts valid project frontmatter', () => {
    const frontmatter = parseFrontmatter(
      projectFrontmatterSchema,
      {
        title: 'Un projet',
        description: 'Résumé du projet.',
        publishedAt: '2026-01-15',
        stack: ['Next.js', 'TypeScript'],
        type: 'product',
        status: 'in-progress',
      },
      'content/projects/un-projet.mdx',
    )

    expect(frontmatter.status).toBe('in-progress')
    expect(frontmatter.stack).toEqual(['Next.js', 'TypeScript'])
  })

  it('rejects an invalid project status', () => {
    expect(() =>
      parseFrontmatter(
        projectFrontmatterSchema,
        {
          title: 'Un projet',
          description: 'Résumé du projet.',
          publishedAt: '2026-01-15',
          stack: [],
          type: 'product',
          status: 'archived',
        },
        'content/projects/un-projet.mdx',
      ),
    ).toThrowError(/status/)
  })

  it('rejects a GIF project cover', () => {
    expect(() =>
      parseFrontmatter(
        projectFrontmatterSchema,
        {
          title: 'Un projet',
          description: 'Résumé du projet.',
          publishedAt: '2026-01-15',
          stack: [],
          type: 'product',
          status: 'in-progress',
          cover: '/images/projects/un-projet/demo.gif',
        },
        'content/projects/un-projet.mdx',
      ),
    ).toThrowError(/cover/)
  })

  it('rejects an invalid project type', () => {
    expect(() =>
      parseFrontmatter(
        projectFrontmatterSchema,
        {
          title: 'Un projet',
          description: 'Résumé du projet.',
          publishedAt: '2026-01-15',
          stack: [],
          type: 'inconnu',
          status: 'in-progress',
        },
        'content/projects/un-projet.mdx',
      ),
    ).toThrowError(/type/)
  })
})
