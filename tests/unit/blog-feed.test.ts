// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { getBlogPosts } from '@/features/blog/application/posts'
import { getBlogFeed } from '@/features/blog/ui/blog-feed'
import { renderFeedContent } from '@/features/blog/ui/feed-content'
import { DEFAULT_LOCALE, ENGLISH_LOCALE, type Locale } from '@/lib/i18n'
import { siteConfig } from '@/lib/site-config'

const PAGE_URL = `${siteConfig.url}/blog/sample/`

/** Parses a feed with a strict XML parser: a malformed feed has a parsererror. */
function parseFeed(xml: string): Document {
  const document = new DOMParser().parseFromString(xml, 'application/xml')
  expect(document.querySelector('parsererror')?.textContent).toBeUndefined()
  return document
}

function render(source: string, locale: Locale = DEFAULT_LOCALE): string {
  return renderFeedContent({
    slug: 'sample',
    source,
    locale,
    pageUrl: PAGE_URL,
  })
}

/** Every address an HTML document holds, `srcset` candidates included. */
function addressesOf(html: Document): string[] {
  return [
    ...html.querySelectorAll('[href], [src], [poster], [srcset]'),
  ].flatMap((element) =>
    [
      element.getAttribute('href'),
      element.getAttribute('src'),
      element.getAttribute('poster'),
      ...(element.getAttribute('srcset')?.split(',') ?? []).map(
        (candidate) => candidate.trim().split(/\s+/)[0],
      ),
    ].filter((address): address is string => Boolean(address)),
  )
}

function parseHtml(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html')
}

const SAMPLE = `---
title: Sample
---

Intro with [a page](/about/), [a section](#part), [a mail](mailto:a@b.c) and ![inline](/images/inline.webp).

<Terminal command="echo ]]> done" output="done" />

<KeyTakeaways>

Keep **this** in mind.

</KeyTakeaways>

> [!NOTE]
> A side note.

> [!WARNING]
> Mind the gap.

<Quote author="Someone" source="A book">

Quoted words.

</Quote>

<KeyFigure value="50" unit="%">

What the number counts.

</KeyFigure>

<EditorialImage
  src="/images/figure.webp"
  alt="Figure alt"
  description="Figure caption"
  width={10}
  height={10}
/>

A claim.[^1]

[^1]: The footnote text.
`

function sample(locale: Locale = DEFAULT_LOCALE): Document {
  return parseHtml(render(SAMPLE, locale))
}

// The first article compiled in a worker pays for loading the MDX compiler.
describe('blog feed, full text', { timeout: 30_000 }, () => {
  it.each([DEFAULT_LOCALE, ENGLISH_LOCALE])(
    'gives every %s entry its content:encoded, with the abstract kept as description',
    (locale) => {
      const feed = parseFeed(getBlogFeed(locale).rss2())
      const items = [...feed.getElementsByTagName('item')]

      expect(items).toHaveLength(getBlogPosts(locale).length)

      for (const [index, post] of getBlogPosts(locale).entries()) {
        const item = items[index]!
        const content = item.getElementsByTagName('content:encoded')[0]

        expect(content?.textContent, post.slug).toContain('<p>')
        expect(item.getElementsByTagName('description')[0]?.textContent).toBe(
          post.description,
        )
      }
    },
  )

  it('declares the content namespace of RSS 2.0', () => {
    const rss = parseFeed(getBlogFeed().rss2()).documentElement

    expect(rss.getAttribute('xmlns:content')).toBe(
      'http://purl.org/rss/1.0/modules/content/',
    )
  })

  it('leaves no relative address in any entry', () => {
    for (const locale of [DEFAULT_LOCALE, ENGLISH_LOCALE]) {
      const feed = parseFeed(getBlogFeed(locale).rss2())

      for (const content of feed.getElementsByTagName('content:encoded')) {
        const addresses = addressesOf(parseHtml(content.textContent ?? ''))

        expect(addresses.length).toBeGreaterThan(0)
        for (const address of addresses) {
          expect(address).toMatch(/^(https:\/\/|mailto:)/)
        }
      }
    }
  })

  it('opens the first entry with its cover', () => {
    const [post] = getBlogPosts()
    expect(post?.cover).toBeDefined()

    const feed = parseFeed(getBlogFeed().rss2())
    const html = parseHtml(
      feed.getElementsByTagName('content:encoded')[0]?.textContent ?? '',
    )
    const first = html.body.firstElementChild?.querySelector('img')

    expect(first?.getAttribute('src')).toBe(
      new URL(post!.cover!, siteConfig.url).toString(),
    )
    expect(first?.getAttribute('alt')).toBe(post!.coverAlt)
  })

  it('names the article whose MDX does not compile', () => {
    expect(() => render('Some <Unclosed text')).toThrowError(
      /"sample" \(.*\/blog\/sample\/\)/,
    )
  })

  it('keeps the feed well formed when an article contains a CDATA terminator', () => {
    const html = render(SAMPLE)
    // The terminator of a CDATA section is escaped in the HTML itself.
    expect(html).not.toContain(']]>')
    expect(html).toContain(']]&gt;')

    const feed = getBlogFeed()
    feed.addItem({
      title: 'Terminator',
      id: PAGE_URL,
      link: PAGE_URL,
      date: new Date('2026-01-01'),
      content: html,
    })

    const items = parseFeed(feed.rss2()).getElementsByTagName('content:encoded')
    const added = [...items].find((item) =>
      item.textContent?.includes('echo ]]&gt; done'),
    )
    expect(added).toBeDefined()
  })
})

describe('feed components', { timeout: 30_000 }, () => {
  it('renders a terminal as a pre and code', () => {
    const code = sample().querySelector('pre > code')

    expect(code?.textContent).toContain('$ echo ]]> done')
    expect(code?.textContent).toContain('done')
  })

  it('renders the key takeaways as a labelled blockquote', () => {
    const quote = sample().querySelector('blockquote:has(strong)')

    expect(quote?.querySelector('strong')?.textContent).toBe('À retenir')
    expect(quote?.textContent).toContain('Keep this in mind.')
    expect(sample(ENGLISH_LOCALE).querySelector('strong')?.textContent).toBe(
      'Key takeaway',
    )
  })

  it('renders a note and a warning as labelled blockquotes', () => {
    const quotes = [...sample().querySelectorAll('blockquote')]
    const note = quotes.find((quote) =>
      quote.textContent?.includes('side note'),
    )
    const warning = quotes.find((quote) =>
      quote.textContent?.includes('Mind the gap'),
    )

    expect(note?.querySelector('strong')?.textContent).toBe('Note')
    expect(note?.textContent).not.toContain('[!NOTE]')
    expect(warning?.querySelector('strong')?.textContent).toBe('Attention')
  })

  it('renders a quote as a blockquote followed by its author and source', () => {
    const quote = [...sample().querySelectorAll('blockquote')].find((element) =>
      element.textContent?.includes('Quoted words.'),
    )

    expect(quote?.textContent).toContain('Someone')
    expect(quote?.querySelector('cite')?.textContent).toBe('A book')
  })

  it('renders a key figure as a highlighted paragraph', () => {
    const figure = [...sample().querySelectorAll('p')].find((paragraph) =>
      paragraph.querySelector('strong')?.textContent?.includes('50'),
    )

    expect(figure?.querySelector('strong')?.textContent).toBe('50 %')
    expect(sample().body.textContent).toContain('What the number counts.')
  })

  it('renders an editorial image as an absolute image and its caption', () => {
    const figure = sample().querySelector('figure')

    expect(figure?.querySelector('img')?.getAttribute('src')).toBe(
      `${siteConfig.url}/images/figure.webp`,
    )
    expect(figure?.querySelector('img')?.getAttribute('alt')).toBe('Figure alt')
    expect(figure?.querySelector('figcaption')?.textContent).toBe(
      'Figure caption',
    )
  })

  it('renders footnotes as a plain list, without links to the page', () => {
    const html = sample()
    const notes = html.querySelectorAll('ol > li')

    expect(html.querySelector('sup')?.textContent).toBe('1')
    expect(notes).toHaveLength(1)
    expect(notes[0]?.textContent).toContain('The footnote text.')
    expect(html.querySelector('a[href*="user-content"]')).toBeNull()
    expect(html.body.textContent).not.toContain('↩')
  })

  it('fails on a component the feed has no counterpart for', () => {
    // A component dropped silently would cut a piece out of the article.
    expect(() => render('<Unknown />')).toThrow(/Unknown/)
  })

  it('names the article and the address when an address is invalid', () => {
    expect(() => render('[broken](http://)')).toThrow(
      /"sample".*Invalid address "http:\/\/"/,
    )
  })

  it('writes the alignment of a table column as CSS', () => {
    const html = render('| Name |\n| :--- |\n| Cell |')

    expect(html).toContain('style="text-align:left"')
    expect(html).not.toContain('[object Object]')
  })

  it('makes the addresses of raw HTML absolute, srcset and poster included', () => {
    const html = parseHtml(
      render(
        [
          '<a href="/raw">raw</a>',
          '<picture><source srcset="/a.webp 1x, /b.webp 2x" /><img src="/c.webp" srcset="/c2.webp 2x" alt="" /></picture>',
          '<video poster="/poster.webp" src="/clip.mp4"></video>',
        ].join('\n\n'),
      ),
    )
    const addresses = addressesOf(html)

    expect(addresses).toHaveLength(7)
    for (const address of addresses) {
      expect(address).toMatch(new RegExp(`^${siteConfig.url}/`))
    }
    expect(html.querySelector('source')?.getAttribute('srcset')).toBe(
      `${siteConfig.url}/a.webp 1x, ${siteConfig.url}/b.webp 2x`,
    )
  })

  it('leaves no hoisted link in the entry', () => {
    // A React renderer hoists a <link rel="preload"> for each image.
    const html = render(SAMPLE)

    expect(html).not.toContain('<link')
  })

  it('resolves page, section and image addresses against the article', () => {
    const html = sample()

    expect(html.querySelector('a[href$="/about/"]')?.getAttribute('href')).toBe(
      `${siteConfig.url}/about/`,
    )
    expect(html.querySelector('a[href*="#part"]')?.getAttribute('href')).toBe(
      `${PAGE_URL}#part`,
    )
    expect(html.querySelector('a[href^="mailto:"]')).not.toBeNull()
    expect(html.querySelector('img[alt="inline"]')?.getAttribute('src')).toBe(
      `${siteConfig.url}/images/inline.webp`,
    )
  })
})
