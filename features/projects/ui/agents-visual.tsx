import { Lock } from 'lucide-react'
import Image from 'next/image'
import type { IconType } from 'react-icons'
import { RiGrokAiFill, RiOpenaiFill } from 'react-icons/ri'
import { SiClaude, SiCursor } from 'react-icons/si'
import { AmbientMotion } from '@/features/projects/ui/ambient-motion'
import type { ProjectGalleryItem } from '@/lib/content-frontmatter'

/* The drawing is 1600 × 900, the 16:9 of the other visuals: the wires are
 * drawn on it in SVG, the HTML pieces sit on it by percentages and size
 * with the container (`cqw`), so the whole scales as one picture. */
const WIDTH = 1600
const HEIGHT = 900
const HUB = { x: 800, y: 410, radius: 190 }
const TILE = 168

const DARK_TILE = 'bg-[linear-gradient(160deg,#2a2b33,#0d0e12)]'

type Client = {
  name: string
  Icon: IconType
  /** Centre of the tile, on the drawing. */
  x: number
  y: number
  /** Colour of the wire at the tile; it fades to the hub's blue. */
  color: string
  tileClassName: string
  iconClassName: string
}

const CLIENTS: readonly Client[] = [
  {
    name: 'Claude',
    Icon: SiClaude,
    x: 250,
    y: 230,
    color: '#e8957a',
    tileClassName: 'bg-[linear-gradient(160deg,#e3906f,#c25f3d)]',
    iconClassName: 'text-[#fff4ec]',
  },
  {
    name: 'Codex',
    Icon: RiOpenaiFill,
    x: 250,
    y: 640,
    color: '#dfe3ee',
    tileClassName: DARK_TILE,
    iconClassName: 'text-white',
  },
  {
    name: 'Cursor',
    Icon: SiCursor,
    x: 1350,
    y: 230,
    color: '#dfe3ee',
    tileClassName: DARK_TILE,
    iconClassName: 'text-white',
  },
  {
    name: 'Grok',
    Icon: RiGrokAiFill,
    x: 1350,
    y: 640,
    color: '#dfe3ee',
    tileClassName: DARK_TILE,
    iconClassName: 'text-white',
  },
]

const BACKDROP = [
  'radial-gradient(55% 75% at 50% 46%, rgb(64 120 255 / 0.32), transparent 70%)',
  'radial-gradient(45% 55% at 6% 10%, rgb(217 119 87 / 0.30), transparent 70%)',
  'radial-gradient(50% 60% at 96% 100%, rgb(124 92 255 / 0.26), transparent 70%)',
  'linear-gradient(160deg, #10141f, #0a0c12)',
].join(', ')

/** A wire from the tile to the hub's ring: out level from the tile, in
 * along the ring's radius. Its midpoint carries the tool's name. */
function wire(client: Client) {
  const side = client.x < HUB.x ? 1 : -1
  const start = { x: client.x + side * (TILE / 2 + 12), y: client.y }
  const dx = client.x - HUB.x
  const dy = client.y - HUB.y
  const length = Math.hypot(dx, dy)
  const end = {
    x: HUB.x + (dx / length) * (HUB.radius + 18),
    y: HUB.y + (dy / length) * (HUB.radius + 18),
  }
  const middle = (start.x + end.x) / 2
  return {
    path: `M ${start.x} ${start.y} C ${middle} ${start.y}, ${middle} ${end.y}, ${end.x} ${end.y}`,
    start,
    end,
    // The midpoint of this curve, worked out from its control points.
    label: { x: middle, y: (start.y + end.y) / 2 },
  }
}

const percent = (value: number, of: number) => `${(value / of) * 100}%`

/**
 * A visual composed for an MCP server: the project's logo at the hub, the
 * AI clients that can drive it around, and on each wire a tool of the
 * server, with requests running in and answers running out. They run while
 * the visual is on screen and for a reader who has not asked for less.
 */
export function AgentsVisual({
  logo,
  alt,
  motionLabels,
  server,
  tools,
  className = '',
}: {
  logo?: ProjectGalleryItem | undefined
  alt: string
  motionLabels: { play: string; pause: string }
  /** The command that starts the MCP server, under the logo. */
  server: string
  /** Tools of the server, one per wire, in the clients' order. */
  tools: readonly string[]
  className?: string
}) {
  const wires = CLIENTS.map(wire)
  return (
    <AmbientMotion
      alt={alt}
      labels={motionLabels}
      className={`@container relative aspect-video overflow-hidden rounded-2xl ring-1 ring-white/8 ${className}`}
      style={{ backgroundImage: BACKDROP }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [mask-image:radial-gradient(70%_70%_at_50%_45%,black,transparent)] bg-[size:2.4cqw_2.4cqw]"
      />
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="absolute inset-0 size-full"
      >
        <defs>
          <radialGradient id="agents-hub-glow">
            <stop offset="0%" stopColor="#4f8cff" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#4f8cff" stopOpacity="0" />
          </radialGradient>
          {CLIENTS.map((client, index) => (
            <linearGradient
              key={client.name}
              id={`agents-wire-${index}`}
              gradientUnits="userSpaceOnUse"
              x1={wires[index]?.start.x}
              y1={wires[index]?.start.y}
              x2={wires[index]?.end.x}
              y2={wires[index]?.end.y}
            >
              <stop offset="0%" stopColor={client.color} stopOpacity="0.7" />
              <stop offset="100%" stopColor="#6c9dff" stopOpacity="0.7" />
            </linearGradient>
          ))}
        </defs>
        <circle cx={HUB.x} cy={HUB.y} r={330} fill="url(#agents-hub-glow)" />
        <circle
          cx={HUB.x}
          cy={HUB.y}
          r={HUB.radius + 18}
          fill="none"
          stroke="rgb(255 255 255 / 0.14)"
          strokeWidth="1.5"
        />
        <circle
          cx={HUB.x}
          cy={HUB.y}
          r={HUB.radius + 90}
          fill="none"
          stroke="rgb(255 255 255 / 0.06)"
          strokeWidth="1.5"
          strokeDasharray="3 9"
        />
        {wires.map((line, index) => (
          <path
            key={CLIENTS[index]?.name}
            d={line.path}
            fill="none"
            stroke={`url(#agents-wire-${index})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="1 11"
          />
        ))}
        <g className="motion-reduce:hidden">
          {wires.map((line, index) => {
            const client = CLIENTS[index]
            if (!client) return null
            const begin = `-${index * 0.85}s`
            return (
              <g key={client.name}>
                {/* The request, in the client's colour, runs to the hub. */}
                <g>
                  <circle r="16" fill={client.color} opacity="0.22" />
                  <circle r="6" fill={client.color} />
                  <animateMotion
                    dur="3.4s"
                    begin={begin}
                    repeatCount="indefinite"
                    path={line.path}
                  />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0"
                    keyTimes="0;0.15;0.8;1"
                    dur="3.4s"
                    begin={begin}
                    repeatCount="indefinite"
                  />
                </g>
                {/* The answer, in the site's accent, runs back. */}
                <g>
                  <circle r="14" fill="#b4bc72" opacity="0.22" />
                  <circle r="5" fill="#d6dc9c" />
                  <animateMotion
                    dur="3.4s"
                    begin={`-${index * 0.85 + 1.7}s`}
                    repeatCount="indefinite"
                    path={line.path}
                    keyPoints="1;0"
                    keyTimes="0;1"
                    calcMode="linear"
                  />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0"
                    keyTimes="0;0.15;0.8;1"
                    dur="3.4s"
                    begin={`-${index * 0.85 + 1.7}s`}
                    repeatCount="indefinite"
                  />
                </g>
              </g>
            )
          })}
        </g>
      </svg>

      {wires.map((line, index) =>
        tools[index] ? (
          <span
            key={tools[index]}
            aria-hidden="true"
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0d111b]/85 px-[1.1cqw] py-[0.4cqw] font-mono text-[1.35cqw] whitespace-nowrap text-white/70 ring-1 ring-white/12 backdrop-blur-sm"
            style={{
              left: percent(line.label.x, WIDTH),
              top: percent(line.label.y, HEIGHT),
            }}
          >
            {tools[index]}
          </span>
        ) : null,
      )}

      {CLIENTS.map(({ name, Icon, x, y, tileClassName, iconClassName }) => (
        <div
          key={name}
          aria-hidden="true"
          className={`absolute flex aspect-square -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[24%] shadow-[0_1.4cqw_3cqw_rgb(0_0_0/0.5),inset_0_1px_0_rgb(255_255_255/0.22)] ring-1 ring-white/10 ${tileClassName}`}
          style={{
            left: percent(x, WIDTH),
            top: percent(y, HEIGHT),
            width: percent(TILE, WIDTH),
          }}
        >
          <Icon className={`size-[52%] ${iconClassName}`} />
          <span className="absolute top-full left-1/2 mt-[1cqw] -translate-x-1/2 text-[1.5cqw] font-medium whitespace-nowrap text-white/75">
            {name}
          </span>
        </div>
      ))}

      {logo ? (
        <div
          aria-hidden="true"
          className="absolute -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_1.6cqw_2.4cqw_rgb(0_0_0/0.5)]"
          style={{
            left: percent(HUB.x, WIDTH),
            top: percent(HUB.y, HEIGHT),
            width: percent(HUB.radius * 1.75, WIDTH),
          }}
        >
          <Image
            src={logo.src}
            alt=""
            width={480}
            height={480}
            sizes="(min-width: 1024px) 8rem, 22vw"
            className="h-auto w-full"
          />
        </div>
      ) : null}

      <span
        aria-hidden="true"
        className="absolute flex -translate-x-1/2 items-center gap-[0.6cqw] rounded-full bg-white/8 px-[1.4cqw] py-[0.55cqw] font-mono text-[1.6cqw] whitespace-nowrap text-white/85 ring-1 ring-white/15 backdrop-blur-sm"
        style={{
          left: percent(HUB.x, WIDTH),
          top: percent(HUB.y + HUB.radius + 48, HEIGHT),
        }}
      >
        <Lock className="text-site-accent size-[1.6cqw]" />
        {server}
      </span>
    </AmbientMotion>
  )
}
