import type { ComponentPropsWithoutRef } from 'react'
import { LocalizedText } from '@/components/mdx/localized-text'

type KeyTakeawaysProps = ComponentPropsWithoutRef<'aside'>

/** Editorial emphasis for concise conclusions and arguments, not quotations. */
export function KeyTakeaways({
  className,
  children,
  ...props
}: KeyTakeawaysProps) {
  return (
    <aside
      className={`my-7 rounded-xl bg-white/4 px-5 py-4 ${className ?? ''}`.trim()}
      {...props}
    >
      <p className="not-prose font-identity text-site-label mb-2 text-xs font-semibold tracking-widest uppercase">
        <LocalizedText text={(messages) => messages.editorial.keyTakeaways} />
      </p>
      <div className="text-site-foreground/90 leading-relaxed font-medium [&>p]:m-0">
        {children}
      </div>
    </aside>
  )
}
