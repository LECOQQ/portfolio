import { createElement, Fragment } from 'react'
import { describe, expect, it } from 'vitest'
import { toHtml } from '@/features/blog/ui/html-string'

const BASE = 'https://example.org/blog/post/'

describe('toHtml', () => {
  it('escapes the text of an element', () => {
    expect(toHtml(createElement('p', null, 'a & b < c > d "e"'))).toBe(
      '<p>a &amp; b &lt; c &gt; d "e"</p>',
    )
  })

  it('escapes the quotes, ampersands and angle brackets of an attribute', () => {
    expect(toHtml(createElement('img', { alt: '"a" & <b>', src: 'x' }))).toBe(
      '<img alt="&quot;a&quot; &amp; &lt;b&gt;" src="x">',
    )
  })

  it.each([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'source',
    'track',
    'wbr',
  ])('writes <%s> with no closing tag', (tag) => {
    expect(toHtml(createElement(tag))).toBe(`<${tag}>`)
  })

  it('closes an element that is not void', () => {
    expect(toHtml(createElement('div'))).toBe('<div></div>')
  })

  it('flattens fragments, arrays and nested elements', () => {
    expect(
      toHtml(
        createElement(
          Fragment,
          null,
          createElement('p', null, 'one'),
          [createElement('p', { key: 'a' }, 'two'), 'three'],
          createElement('p', null, createElement('em', null, 'four')),
        ),
      ),
    ).toBe('<p>one</p><p>two</p>three<p><em>four</em></p>')
  })

  it('calls function components with their props', () => {
    const Greeting = ({ name }: { name: string }) =>
      createElement('p', null, `Hello ${name}`)

    expect(toHtml(createElement(Greeting, { name: 'there' }))).toBe(
      '<p>Hello there</p>',
    )
  })

  it('writes nothing for null, undefined and booleans', () => {
    expect(
      toHtml(createElement('p', null, null, undefined, true, false, 'text', 0)),
    ).toBe('<p>text0</p>')
  })

  it('writes a true attribute as an empty one and drops a false or empty one', () => {
    expect(
      toHtml(
        createElement('input', {
          checked: true,
          disabled: false,
          title: undefined,
          alt: null,
        }),
      ),
    ).toBe('<input checked="">')
  })

  it('renames className, htmlFor and srcSet', () => {
    expect(
      toHtml(
        createElement('label', { className: 'a', htmlFor: 'b', srcSet: 'c' }),
      ),
    ).toBe('<label class="a" for="b" srcset="c"></label>')
  })

  it('writes a style object as CSS', () => {
    expect(
      toHtml(
        createElement('td', {
          style: { textAlign: 'left', WebkitLineClamp: 2, color: 'red' },
        }),
      ),
    ).toBe('<td style="text-align:left;-webkit-line-clamp:2;color:red"></td>')
  })

  it('refuses a style value it cannot write as CSS', () => {
    expect(() =>
      toHtml(createElement('td', { style: { color: { r: 1 } } })),
    ).toThrow(/style "color"/)
  })

  it.each([
    ['an object', { a: 1 }],
    ['a function', () => 'code'],
  ])('refuses an attribute that is %s', (_label, value) => {
    expect(() => toHtml(createElement('div', { title: value }))).toThrow(
      /attribute "title"/,
    )
  })

  it('leaves addresses as written without a base address', () => {
    expect(toHtml(createElement('a', { href: '/x' }, 'x'))).toBe(
      '<a href="/x">x</a>',
    )
  })

  it('makes href, src and poster absolute against the base address', () => {
    expect(
      toHtml(
        createElement(
          'div',
          null,
          createElement('a', { href: '../other/' }, 'a'),
          createElement('a', { href: '#part' }, 'b'),
          createElement('a', { href: 'mailto:a@b.c' }, 'c'),
          createElement('video', { poster: '/p.webp', src: 'clip.mp4' }),
        ),
        BASE,
      ),
    ).toBe(
      '<div><a href="https://example.org/blog/other/">a</a>' +
        '<a href="https://example.org/blog/post/#part">b</a>' +
        '<a href="mailto:a@b.c">c</a>' +
        '<video poster="https://example.org/p.webp" src="https://example.org/blog/post/clip.mp4"></video></div>',
    )
  })

  it('makes every candidate of a srcset absolute and keeps its descriptor', () => {
    expect(
      toHtml(createElement('img', { srcSet: '/a.webp 1x, b.webp 480w' }), BASE),
    ).toBe(
      '<img srcset="https://example.org/a.webp 1x, https://example.org/blog/post/b.webp 480w">',
    )
  })

  it('names the address it cannot resolve', () => {
    expect(() =>
      toHtml(createElement('a', { href: 'http://' }, 'x'), BASE),
    ).toThrow('Invalid address "http://".')
  })
})
