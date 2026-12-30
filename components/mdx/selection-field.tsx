type SelectionFieldProps = {
  /** Every torrent of the library, one dot each. */
  total: number
  /** Those the command designates, lit. */
  selected: number
  totalLabel: string
  selectedLabel: string
  alt: string
  description: string
}

const COLUMNS = 60
const STEP = 18
const RADIUS = 5

/* The same spread on every render: a scramble of the index, so the dots lit
 * look picked here and there, as a filter picks them. */
function scramble(index: number): number {
  let mixed = Math.imul(index + 1, 0x9e3779b1)
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x85ebca77)
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae3d)
  return (mixed ^ (mixed >>> 16)) >>> 0
}

/**
 * A library drawn to scale, one dot per torrent, with those a command
 * designates lit: the number it prints, seen before anything is applied.
 */
export function SelectionField({
  total,
  selected,
  totalLabel,
  selectedLabel,
  alt,
  description,
}: SelectionFieldProps) {
  const lit = new Set(
    Array.from({ length: total }, (_, index) => index)
      .sort((a, b) => scramble(a) - scramble(b))
      .slice(0, selected),
  )
  const rows = Math.ceil(total / COLUMNS)
  const dots = (on: boolean) =>
    Array.from({ length: total }, (_, index) => index)
      .filter((index) => lit.has(index) === on)
      .map((index) => {
        const x = (index % COLUMNS) * STEP + STEP / 2
        const y = Math.floor(index / COLUMNS) * STEP + STEP / 2
        // A dot is a line with no length and round ends: one path for all.
        return `M${x} ${y}h0`
      })
      .join('')

  return (
    <figure className="not-prose my-10 lg:-mx-14">
      <div
        role="img"
        aria-label={alt}
        className="rounded-2xl border border-white/8 bg-white/3 bg-[radial-gradient(70%_110%_at_50%_120%,color-mix(in_oklab,var(--color-ochre)_20%,transparent),transparent)] px-5 py-6 sm:px-8 sm:py-8"
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${COLUMNS * STEP} ${rows * STEP}`}
          className="w-full"
          fill="none"
          strokeLinecap="round"
          strokeWidth={RADIUS * 2}
        >
          <path d={dots(false)} className="stroke-white/14" />
          <path
            d={dots(true)}
            className="stroke-ochre"
            strokeWidth={RADIUS * 2 + 2}
          />
        </svg>
        <div
          aria-hidden="true"
          className="font-identity mt-6 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 text-sm"
        >
          <p className="text-site-foreground/50">{totalLabel}</p>
          <p className="text-ochre font-semibold">{selectedLabel}</p>
        </div>
      </div>
      <figcaption className="text-site-foreground/40 mt-3 text-center font-mono text-xs leading-relaxed text-balance">
        {description}
      </figcaption>
    </figure>
  )
}
