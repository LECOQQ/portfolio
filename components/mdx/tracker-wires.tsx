import { useId } from 'react'

/** What a tracker is to the torrents: announced to, cut off, or not there. */
type Link = 'live' | 'cut' | 'none'

type WiresPanel = {
  title: string
  /** The title is a command: set in the code font. */
  command?: boolean
  old: Link
  next: Link
  /** One line under the drawing: what it means for the torrents. */
  note: string
}

type TrackerWiresProps = {
  panels: readonly WiresPanel[]
  oldLabel: string
  nextLabel: string
  alt: string
  description: string
}

/* Each panel is drawn on 400 × 300: seven torrents on the left, the tracker
 * they had above, the one that comes in below. */
const TORRENTS = Array.from({ length: 7 }, (_, index) => ({
  x: 46 + (index % 2) * 16,
  y: 42 + index * 36,
}))
const HUB_X = 300
const OLD_Y = 88
const NEXT_Y = 212
const HUB_RADIUS = 34

const wire = (from: { x: number; y: number }, y: number) =>
  `M ${from.x + 9} ${from.y} C ${from.x + 120} ${from.y}, ${HUB_X - 130} ${y}, ${HUB_X - HUB_RADIUS - 6} ${y}`

const TONE = {
  old: { ink: 'text-slate', y: OLD_Y },
  next: { ink: 'text-sage', y: NEXT_Y },
} as const

function Hub({
  tone,
  link,
  label,
  glow,
  dense,
}: {
  tone: keyof typeof TONE
  link: Link
  label: string
  glow: string
  /** Three panels share the width: the names are drawn larger. */
  dense: boolean
}) {
  if (link === 'none') return null
  const { ink, y } = TONE[tone]
  const live = link === 'live'
  return (
    <g className={live ? ink : 'text-terracotta'}>
      {TORRENTS.map((torrent) => (
        <path
          key={torrent.y}
          d={wire(torrent, y)}
          fill="none"
          stroke="currentColor"
          strokeWidth={live ? 1.8 : 1.4}
          strokeDasharray={live ? undefined : '2 7'}
          strokeLinecap="round"
          opacity={live ? 0.6 : 0.45}
        />
      ))}
      {live ? (
        <circle cx={HUB_X} cy={y} r={HUB_RADIUS * 2.1} fill={`url(#${glow})`} />
      ) : null}
      <circle
        cx={HUB_X}
        cy={y}
        r={HUB_RADIUS}
        className="fill-site-background"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray={live ? undefined : '4 6'}
      />
      {/* A mast and its waves, or the mast alone once nobody announces. */}
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={live ? 1 : 0.7}
      >
        <path
          d={`M ${HUB_X - 8} ${y + 16} L ${HUB_X} ${y - 3} L ${HUB_X + 8} ${y + 16} M ${HUB_X - 5} ${y + 9} H ${HUB_X + 5}`}
        />
        <circle cx={HUB_X} cy={y - 6} r={2.6} fill="currentColor" />
        {live ? (
          <path
            d={`M ${HUB_X - 8} ${y + 1} a 10 10 0 0 1 0 -14 M ${HUB_X + 8} ${y + 1} a 10 10 0 0 0 0 -14 M ${HUB_X - 14} ${y + 6} a 18 18 0 0 1 0 -24 M ${HUB_X + 14} ${y + 6} a 18 18 0 0 0 0 -24`}
          />
        ) : (
          <path d={`M ${HUB_X - 14} ${y - 14} L ${HUB_X + 14} ${y + 14}`} />
        )}
      </g>
      <text
        x={HUB_X}
        y={y + HUB_RADIUS + (dense ? 24 : 20)}
        textAnchor="middle"
        fill="currentColor"
        textDecoration={live ? undefined : 'line-through'}
        className={`font-identity font-medium ${dense ? 'text-[21px]' : 'text-[16px]'}`}
      >
        {label}
      </text>
    </g>
  )
}

/**
 * Torrents and the trackers they announce to, side by side in a few states:
 * a wire runs from each torrent to each tracker it still knows, a broken one
 * to a tracker it lost. Shows what adding, replacing or removing one does.
 */
export function TrackerWires({
  panels,
  oldLabel,
  nextLabel,
  alt,
  description,
}: TrackerWiresProps) {
  const id = useId()
  return (
    <figure className="not-prose my-10 lg:-mx-14">
      <div
        role="img"
        aria-label={alt}
        className="overflow-hidden rounded-2xl border border-white/8 bg-white/3 bg-[radial-gradient(55%_90%_at_12%_0%,color-mix(in_oklab,var(--color-slate)_16%,transparent),transparent),radial-gradient(60%_90%_at_95%_100%,color-mix(in_oklab,var(--color-sage)_16%,transparent),transparent)]"
      >
        <div
          aria-hidden="true"
          className={`grid divide-y divide-white/8 sm:divide-x sm:divide-y-0 ${panels.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}
        >
          {panels.map((panel, index) => (
            <div key={panel.title} className="flex flex-col px-5 py-6">
              <p
                className={
                  panel.command
                    ? 'text-site-foreground font-mono text-sm'
                    : 'font-identity text-site-foreground text-base font-semibold tracking-tight'
                }
              >
                {panel.title}
              </p>
              <svg
                viewBox="0 0 400 300"
                className="mt-3 w-full max-sm:mx-auto max-sm:max-w-80"
              >
                <defs>
                  {(['old', 'next'] as const).map((tone) => (
                    <radialGradient
                      key={tone}
                      id={`${id}-${index}-${tone}`}
                      className={TONE[tone].ink}
                    >
                      <stop
                        offset="0.4"
                        stopColor="currentColor"
                        stopOpacity="0.28"
                      />
                      <stop
                        offset="1"
                        stopColor="currentColor"
                        stopOpacity="0"
                      />
                    </radialGradient>
                  ))}
                </defs>
                <Hub
                  tone="old"
                  link={panel.old}
                  label={oldLabel}
                  glow={`${id}-${index}-old`}
                  dense={panels.length > 2}
                />
                <Hub
                  tone="next"
                  link={panel.next}
                  label={nextLabel}
                  glow={`${id}-${index}-next`}
                  dense={panels.length > 2}
                />
                {TORRENTS.map((torrent) => (
                  <g key={torrent.y}>
                    <circle
                      cx={torrent.x}
                      cy={torrent.y}
                      r={9}
                      className="fill-site-background stroke-site-foreground/70"
                      strokeWidth={1.8}
                    />
                    <path
                      d={`M ${torrent.x} ${torrent.y - 4} v 7 m -3 -3 l 3 3 l 3 -3`}
                      fill="none"
                      className="stroke-site-foreground/80"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
              </svg>
              <p className="text-site-foreground/60 mt-3 text-sm leading-relaxed text-pretty">
                {panel.note}
              </p>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="text-site-foreground/40 mt-3 text-center font-mono text-xs leading-relaxed text-balance">
        {description}
      </figcaption>
    </figure>
  )
}
