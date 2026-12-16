import { Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { LocalizedText } from '@/components/mdx/localized-text'
import type { UiMessages } from '@/lib/i18n-messages'

type CalloutStyle = {
  Icon: typeof Info
  label: (_messages: UiMessages) => string
  className: string
  labelClassName: string
}

export const CALLOUTS = {
  note: {
    Icon: Info,
    label: (messages) => messages.editorial.note,
    className: 'border-slate/70 bg-slate/5',
    labelClassName: 'text-slate',
  },
  warning: {
    Icon: TriangleAlert,
    label: (messages) => messages.editorial.warning,
    className: 'border-ochre/70 bg-ochre/5',
    labelClassName: 'text-ochre',
  },
} satisfies Record<string, CalloutStyle>

export type CalloutKind = keyof typeof CALLOUTS

export function isCalloutKind(value: unknown): value is CalloutKind {
  return typeof value === 'string' && Object.hasOwn(CALLOUTS, value)
}

/**
 * A note or a warning set apart from the text. Written in Markdown as a
 * GitHub alert (`> [!NOTE]`, `> [!WARNING]`), which lib/remark-callouts.mjs
 * turns into a blockquote that components/mdx/blockquote.tsx hands here: a
 * callout is not a quotation, so it renders as a note, not a blockquote.
 */
export function Callout({
  kind,
  children,
}: {
  kind: CalloutKind
  children: ReactNode
}) {
  const { Icon, label, className, labelClassName } = CALLOUTS[kind]

  return (
    <div
      role="note"
      data-callout={kind}
      className={`not-prose text-site-foreground/80 [&_strong]:text-site-foreground my-6 rounded-r-xl border-l-2 px-5 py-4 leading-relaxed [&_strong]:font-semibold [&>p]:m-0 [&>p+p]:mt-3 ${className}`}
    >
      <p
        className={`font-identity mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-widest uppercase ${labelClassName}`}
      >
        <Icon aria-hidden="true" size={14} strokeWidth={2} />
        <LocalizedText text={label} />
      </p>
      {children}
    </div>
  )
}
