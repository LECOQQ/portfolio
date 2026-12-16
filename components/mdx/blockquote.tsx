import type { ComponentPropsWithoutRef } from 'react'
import { Callout, isCalloutKind } from '@/components/mdx/callout'

type BlockquoteProps = ComponentPropsWithoutRef<'blockquote'> & {
  /** Set by lib/remark-callouts.mjs on a GitHub alert (`> [!NOTE]`). */
  'data-callout'?: string
}

/**
 * Markdown blockquote (>): an unattributed excerpt or a remark. It carries
 * neither quotation marks nor italics, so that a remark does not read as a
 * quotation; a sourced quotation uses Quote, a note or a warning the GitHub
 * alert syntax.
 */
export function Blockquote({
  'data-callout': callout,
  className,
  children,
  ...props
}: BlockquoteProps) {
  if (isCalloutKind(callout)) {
    return <Callout kind={callout}>{children}</Callout>
  }

  return (
    <blockquote
      className={`not-prose text-site-foreground/70 [&_strong]:text-site-foreground/90 my-6 border-l-2 border-white/20 pl-4 [&_strong]:font-semibold [&>p]:m-0 [&>p+p]:mt-3 ${className ?? ''}`.trim()}
      {...props}
    >
      {children}
    </blockquote>
  )
}
