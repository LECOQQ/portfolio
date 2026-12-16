import { describe, expect, it } from 'vitest'
import { CALLOUTS, isCalloutKind } from '@/components/mdx/callout'
import remarkCallouts, { CALLOUT_KINDS } from '@/lib/remark-callouts.mjs'

type Node = {
  type: string
  value?: string
  children?: Node[]
  data?: { hProperties?: Record<string, unknown> }
}

function blockquote(...paragraphs: string[]): Node {
  return {
    type: 'blockquote',
    children: paragraphs.map((value) => ({
      type: 'paragraph',
      children: [{ type: 'text', value }],
    })),
  }
}

function transform(node: Node): Node {
  const tree: Node = { type: 'root', children: [node] }
  remarkCallouts()(tree)
  return tree.children?.[0] ?? tree
}

function firstText(node: Node) {
  return node.children?.[0]?.children?.[0]?.value
}

describe('remarkCallouts', () => {
  it('turns a GitHub note into a callout and drops its marker', () => {
    const callout = transform(blockquote('[!NOTE]\nUne précision.'))

    expect(callout.data?.hProperties?.dataCallout).toBe('note')
    expect(firstText(callout)).toBe('Une précision.')
  })

  it('drops a marker that stands alone in its paragraph', () => {
    const callout = transform(blockquote('[!WARNING]', 'Le texte.'))

    expect(callout.data?.hProperties?.dataCallout).toBe('warning')
    expect(callout.children).toHaveLength(1)
    expect(firstText(callout)).toBe('Le texte.')
  })

  it('reads the marker in any case', () => {
    expect(
      transform(blockquote('[!note]\nx')).data?.hProperties?.dataCallout,
    ).toBe('note')
  })

  it('leaves other blockquotes and alert kinds as they are', () => {
    for (const value of ['[!TIP]\nAstuce.', 'Un extrait.']) {
      const quote = transform(blockquote(value))

      expect(quote.data).toBeUndefined()
      expect(firstText(quote)).toBe(value)
    }
  })

  it('recognises exactly the kinds the Callout component draws', () => {
    expect([...CALLOUT_KINDS].sort()).toEqual(Object.keys(CALLOUTS).sort())

    for (const kind of CALLOUT_KINDS) {
      const callout = transform(blockquote(`[!${kind.toUpperCase()}]\nx`))

      expect(callout.data?.hProperties?.dataCallout).toBe(kind)
    }
  })
})

describe('isCalloutKind', () => {
  it('accepts the kinds of CALLOUTS and nothing else', () => {
    for (const kind of Object.keys(CALLOUTS)) {
      expect(isCalloutKind(kind)).toBe(true)
    }
    for (const value of ['toString', '__proto__', 'constructor', 'tip', '']) {
      expect(isCalloutKind(value)).toBe(false)
    }
    for (const value of [undefined, null, 1, ['note'], { note: true }]) {
      expect(isCalloutKind(value)).toBe(false)
    }
  })
})
