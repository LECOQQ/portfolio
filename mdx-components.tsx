import type { MDXComponents } from 'mdx/types'
import { Blockquote } from '@/components/mdx/blockquote'
import { CodeBlock, InlineCode } from '@/components/mdx/code-block'
import { EditorialImage } from '@/components/mdx/editorial-image'
import { MdxSection } from '@/components/mdx/footnotes'
import { Heading } from '@/components/mdx/heading'
import { KeyFigure } from '@/components/mdx/key-figure'
import { KeyTakeaways } from '@/components/mdx/key-takeaways'
import { MdxImage } from '@/components/mdx/image'
import { MdxLink } from '@/components/mdx/link'
import { Quote } from '@/components/mdx/quote'
import { Terminal } from '@/components/mdx/terminal'

/**
 * Required by @next/mdx to render MDX content in the App Router. Only maps
 * the elements owned by primitives (headings, links, images, code,
 * blockquotes and their callouts, the footnotes section) - everything else
 * (p, ul, ol, li, hr, tables) falls back to native HTML, styled by Tailwind
 * Typography (see app/globals.css). HTML written in an article, such as
 * <details>, is kept as is by MDX and never reaches this map.
 */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h1: (props) => <Heading level={1} {...props} />,
    h2: (props) => <Heading level={2} {...props} />,
    h3: (props) => <Heading level={3} {...props} />,
    h4: (props) => <Heading level={4} {...props} />,
    a: MdxLink,
    img: MdxImage,
    pre: CodeBlock,
    code: InlineCode,
    blockquote: Blockquote,
    section: MdxSection,
    EditorialImage,
    KeyFigure,
    KeyTakeaways,
    Quote,
    Terminal,
    ...components,
  }
}
