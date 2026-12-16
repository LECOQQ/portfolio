import { TechIcon } from '@/features/projects/ui/tech-icon'

// ~7 size-7 icons (28px + 1.5 gap) fit across a narrow card's icon row
// before overflowing. Up to this many icons keep the plain single-line layout.
const STACK_ICONS_PER_LINE = 7

const MORE_SIZE_CLASSES = {
  sm: 'h-7 min-w-7',
  md: 'h-9 min-w-9',
} as const

type TechIconStackProps = {
  stack: string[]
  size?: 'sm' | 'md'
  /** Force a single row (icons wrap via flex-wrap instead of splitting into
   * two stacked rows) - for cards wide enough that the stack never needs
   * the two-row layout. */
  singleLine?: boolean
  /** At most this many icons, then a "+N" chip whose name lists the others:
   * a card stays quiet, the project page shows the whole stack. A single
   * extra icon shows itself: a "+1" chip would take its place for nothing. */
  limit?: number
}

function MoreTech({ names, size }: { names: string[]; size: 'sm' | 'md' }) {
  return (
    <span
      role="img"
      aria-label={`+${names.length} (${names.join(', ')})`}
      title={names.join(', ')}
      className={`font-identity text-site-foreground/55 relative z-20 flex ${MORE_SIZE_CLASSES[size]} items-center justify-center rounded-md border border-white/8 bg-white/4 px-1.5 text-xs font-semibold`}
    >
      +{names.length}
    </span>
  )
}

/**
 * Beyond one line, the (already category-sorted) stack splits into two full
 * rows instead of wrapping icon-by-icon: the bottom row gets the first half
 * (ceil, so it's never shorter than the top one), the top row gets the
 * rest - both read left to right, continuing the same order across the
 * break like wrapped text. This keeps same-category icons running together
 * within a row instead of two unrelated categories ending up stacked on top
 * of each other at an arbitrary cut point.
 */
export function TechIconStack({
  stack,
  size = 'sm',
  singleLine = false,
  limit,
}: TechIconStackProps) {
  const shown =
    limit === undefined || stack.length <= limit + 1
      ? stack
      : stack.slice(0, limit)
  const hidden = stack.slice(shown.length)
  const more =
    hidden.length > 0 ? <MoreTech names={hidden} size={size} /> : null

  if (singleLine || shown.length <= STACK_ICONS_PER_LINE) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {shown.map((name) => (
          <TechIcon key={name} name={name} size={size} />
        ))}
        {more}
      </div>
    )
  }

  const bottomCount = Math.ceil(shown.length / 2)
  const bottomRow = shown.slice(0, bottomCount)
  const topRow = shown.slice(bottomCount)

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        {topRow.map((name) => (
          <TechIcon key={name} name={name} size={size} />
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        {bottomRow.map((name) => (
          <TechIcon key={name} name={name} size={size} />
        ))}
        {more}
      </div>
    </div>
  )
}
