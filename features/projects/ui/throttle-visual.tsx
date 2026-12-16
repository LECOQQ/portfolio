import { Turtle } from 'lucide-react'
import type { IconType } from 'react-icons'
import { SiJellyfin, SiQbittorrent, SiRaspberrypi } from 'react-icons/si'
import { AmbientMotion } from '@/features/projects/ui/ambient-motion'

/* The drawing is 1600 × 900, as the agents visual: shapes in SVG, the HTML
 * pieces placed by percentages and sized with the container (`cqw`). Below
 * 28rem (a card) the names step aside and the picture speaks alone. */
const WIDTH = 1600
const HEIGHT = 900

const BACKDROP = [
  'radial-gradient(45% 60% at 12% 18%, rgb(170 92 195 / 0.30), transparent 70%)',
  'radial-gradient(45% 60% at 88% 18%, rgb(47 103 186 / 0.30), transparent 70%)',
  'radial-gradient(60% 45% at 50% 100%, rgb(180 188 114 / 0.18), transparent 70%)',
  'linear-gradient(160deg, #11131c, #0a0b10)',
].join(', ')

type Logo = {
  name: string
  Icon: IconType
  x: number
  color: string
  glow: string
}

const LOGO_Y = 230
const LOGO_SIZE = 150
const LOGOS: readonly Logo[] = [
  {
    name: 'Jellyfin',
    Icon: SiJellyfin,
    x: 300,
    color: '#b47fd9',
    glow: '170 92 195',
  },
  {
    name: 'Raspberry Pi',
    Icon: SiRaspberrypi,
    x: 800,
    color: '#e0245e',
    glow: '197 26 74',
  },
  {
    name: 'qBittorrent',
    Icon: SiQbittorrent,
    x: 1300,
    color: '#5b93ea',
    glow: '47 103 186',
  },
]

/** The player tells the box a film plays; the box slows the client down. */
const WIRES = [
  { from: 300 + 85, to: 800 - 85 },
  { from: 800 + 85, to: 1300 - 85 },
] as const

/* An evening of seeding, bar by bar: full speed, a film starts and the
 * bars sink without stopping, the film ends and they rise again. */
const BARS = { from: 180, to: 1420, count: 50, width: 14, base: 815 }
const FILM = { from: 560, to: 1040 }
const HIGH = 200
const LOW = 42

function barHeight(x: number, index: number): number {
  // A steady wobble, the same on every render, so the bars look alive.
  const wobble = 0.82 + 0.18 * Math.abs(Math.sin(index * 1.7 + 0.4))
  const ramp = 40
  let level: number
  if (x < FILM.from - ramp) level = HIGH
  else if (x < FILM.from)
    level = HIGH - ((x - (FILM.from - ramp)) / ramp) * (HIGH - LOW)
  else if (x < FILM.to) level = LOW
  else if (x < FILM.to + ramp)
    level = LOW + ((x - FILM.to) / ramp) * (HIGH - LOW)
  else level = HIGH
  return level * wobble
}

const STEP = (BARS.to - BARS.from) / BARS.count
const BAR_LIST = Array.from({ length: BARS.count }, (_, index) => {
  const x = BARS.from + index * STEP + (STEP - BARS.width) / 2
  const centre = x + BARS.width / 2
  return {
    x,
    height: barHeight(centre, index),
    duringFilm: centre >= FILM.from && centre < FILM.to,
  }
})

/* The film itself, as a strip of film over the sunken bars. */
const STRIP = {
  x: FILM.from + 10,
  y: 560,
  width: FILM.to - FILM.from - 20,
  height: 150,
}
const FRAME_COUNT = 5
const HOLE_STEP = 30

const percent = (value: number, of: number) => `${(value / of) * 100}%`

/* Motion in CSS, so a reader who asks for less gets a still picture. */
const STYLE = `
@keyframes throttle-reel { to { transform: translateX(-${STRIP.width / FRAME_COUNT}px); } }
@keyframes throttle-sweep { from { transform: translateX(0); } to { transform: translateX(${BARS.to - BARS.from}px); } }
.throttle-reel { animation: throttle-reel 2.4s linear infinite; }
.throttle-sweep { animation: throttle-sweep 9s linear infinite; }
@media (prefers-reduced-motion: reduce) {
  .throttle-reel, .throttle-sweep { animation: none; }
  .throttle-sweep, .throttle-pulse { display: none; }
}
`

/**
 * What Waitarr does, drawn for a project that has no screen: Jellyfin
 * plays a film, the Raspberry Pi Waitarr runs on hears it and slows
 * qBittorrent down, the seeding sinks without stopping while the film
 * plays, then comes back. With the names of its pause button it moves,
 * while on screen and for a reader who has not asked for less; without
 * them, on a card, it is the still picture.
 */
export function ThrottleVisual({
  alt,
  motionLabels,
  className = '',
}: {
  alt: string
  motionLabels?: { play: string; pause: string }
  className?: string
}) {
  const moving = motionLabels !== undefined
  return (
    <AmbientMotion
      alt={alt}
      labels={motionLabels}
      className={`@container relative aspect-video overflow-hidden ${className}`}
      style={{ backgroundImage: BACKDROP }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [mask-image:radial-gradient(75%_70%_at_50%_40%,black,transparent)] bg-[size:2.4cqw_2.4cqw]"
      />
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="absolute inset-0 size-full"
      >
        {moving ? <style>{STYLE}</style> : null}
        <defs>
          <linearGradient id="throttle-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eef2b8" />
            <stop offset="45%" stopColor="#b4bc72" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#b4bc72" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="throttle-wire" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c99be0" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#7fa8ec" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient id="throttle-frame" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5b3a7a" />
            <stop offset="55%" stopColor="#2b4f8a" />
            <stop offset="100%" stopColor="#1a2240" />
          </linearGradient>
          <linearGradient id="throttle-sweep-fill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#eef2b8" stopOpacity="0" />
            <stop offset="100%" stopColor="#eef2b8" stopOpacity="0.18" />
          </linearGradient>
          <filter
            id="throttle-glow"
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <clipPath id="throttle-strip">
            <rect
              x={STRIP.x + 14}
              y={STRIP.y + 26}
              width={STRIP.width - 28}
              height={STRIP.height - 52}
              rx="6"
            />
          </clipPath>
        </defs>

        {/* The logos glow in their own colours. */}
        {LOGOS.map((logo) => (
          <circle
            key={logo.name}
            cx={logo.x}
            cy={LOGO_Y}
            r="120"
            fill={`rgb(${logo.glow} / 0.14)`}
            filter="url(#throttle-glow)"
          />
        ))}

        {WIRES.map((wire) => (
          <path
            key={wire.from}
            d={`M ${wire.from} ${LOGO_Y} L ${wire.to} ${LOGO_Y}`}
            stroke="url(#throttle-wire)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="1 11"
          />
        ))}
        {moving ? (
          <>
            {/* A film starts: a play sign runs from Jellyfin to the box. */}
            <g className="throttle-pulse">
              <circle r="22" fill="#c99be0" opacity="0.25" />
              <path d="M -8 -11 L 12 0 L -8 11 Z" fill="#f3e6fa" />
              <animateMotion
                dur="2.6s"
                repeatCount="indefinite"
                path={`M ${WIRES[0].from} ${LOGO_Y} L ${WIRES[0].to} ${LOGO_Y}`}
              />
              <animate
                attributeName="opacity"
                values="0;1;1;0"
                keyTimes="0;0.12;0.85;1"
                dur="2.6s"
                repeatCount="indefinite"
              />
            </g>
            {/* The box slows the client: the turtle walks to qBittorrent,
                fades on arrival and sets off again unseen. */}
            <g className="throttle-pulse">
              <circle r="24" fill="#b4bc72" opacity="0.22" />
              <Turtle
                x={-15}
                y={-15}
                width={30}
                height={30}
                color="#e3e8a8"
                strokeWidth={2.2}
              />
              <animateMotion
                dur="5.2s"
                repeatCount="indefinite"
                path={`M ${WIRES[1].from} ${LOGO_Y} L ${WIRES[1].to} ${LOGO_Y}`}
              />
              <animate
                attributeName="opacity"
                values="0;1;1;0"
                keyTimes="0;0.12;0.85;1"
                dur="5.2s"
                repeatCount="indefinite"
              />
            </g>
          </>
        ) : null}

        {/* The seeding: glow first, crisp bars over it. */}
        <g filter="url(#throttle-glow)" opacity="0.55">
          {BAR_LIST.map((bar) => (
            <rect
              key={bar.x}
              x={bar.x}
              y={BARS.base - bar.height}
              width={BARS.width}
              height={bar.height}
              rx="4"
              fill="#b4bc72"
            />
          ))}
        </g>
        {BAR_LIST.map((bar) => (
          <rect
            key={bar.x}
            x={bar.x}
            y={BARS.base - bar.height}
            width={BARS.width}
            height={bar.height}
            rx="4"
            fill="url(#throttle-bar)"
            opacity={bar.duringFilm ? 0.75 : 1}
          />
        ))}
        <line
          x1={BARS.from}
          y1={BARS.base + 1}
          x2={BARS.to}
          y2={BARS.base + 1}
          stroke="rgb(255 255 255 / 0.14)"
          strokeWidth="1.5"
        />
        {/* Now, sweeping along the evening. */}
        {moving ? (
          <rect
            className="throttle-sweep"
            x={BARS.from - 90}
            y={BARS.base - HIGH - 30}
            width="90"
            height={HIGH + 30}
            fill="url(#throttle-sweep-fill)"
          />
        ) : null}

        {/* The film plays over the sunken bars. */}
        <rect
          x={FILM.from - 20}
          y={STRIP.y - 30}
          width={FILM.to - FILM.from + 40}
          height={STRIP.height + 60}
          rx="40"
          fill="rgb(170 92 195 / 0.28)"
          filter="url(#throttle-glow)"
        />
        <rect
          x={STRIP.x}
          y={STRIP.y}
          width={STRIP.width}
          height={STRIP.height}
          rx="12"
          fill="#15121d"
          stroke="rgb(201 155 224 / 0.45)"
          strokeWidth="2"
        />
        {Array.from(
          { length: Math.floor((STRIP.width - 20) / HOLE_STEP) },
          (_, index) => STRIP.x + 16 + index * HOLE_STEP,
        ).map((x) => (
          <g key={x} fill="rgb(255 255 255 / 0.16)">
            <rect x={x} y={STRIP.y + 8} width="14" height="10" rx="2.5" />
            <rect
              x={x}
              y={STRIP.y + STRIP.height - 18}
              width="14"
              height="10"
              rx="2.5"
            />
          </g>
        ))}
        <g clipPath="url(#throttle-strip)">
          <g className={moving ? 'throttle-reel' : undefined}>
            {Array.from({ length: FRAME_COUNT + 1 }, (_, index) => {
              const frameWidth = STRIP.width / FRAME_COUNT
              return (
                <rect
                  key={index}
                  x={STRIP.x + 14 + index * frameWidth + 4}
                  y={STRIP.y + 26}
                  width={frameWidth - 8}
                  height={STRIP.height - 52}
                  rx="5"
                  fill="url(#throttle-frame)"
                  opacity={0.8}
                />
              )
            })}
          </g>
        </g>
        <circle
          cx={STRIP.x + STRIP.width / 2}
          cy={STRIP.y + STRIP.height / 2}
          r="30"
          fill="rgb(255 255 255 / 0.14)"
          stroke="rgb(255 255 255 / 0.5)"
          strokeWidth="2"
        />
        <path
          d={`M ${STRIP.x + STRIP.width / 2 - 9} ${STRIP.y + STRIP.height / 2 - 13} L ${STRIP.x + STRIP.width / 2 + 14} ${STRIP.y + STRIP.height / 2} L ${STRIP.x + STRIP.width / 2 - 9} ${STRIP.y + STRIP.height / 2 + 13} Z`}
          fill="#ffffff"
        />
      </svg>

      {LOGOS.map(({ name, Icon, x, color }) => (
        <div
          key={name}
          aria-hidden="true"
          className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
          style={{ left: percent(x, WIDTH), top: percent(LOGO_Y, HEIGHT) }}
        >
          <Icon
            className="drop-shadow-[0_0.6cqw_1.4cqw_rgb(0_0_0/0.45)]"
            style={{
              color,
              width: `${(LOGO_SIZE / WIDTH) * 100}cqw`,
              height: `${(LOGO_SIZE / WIDTH) * 100}cqw`,
            }}
          />
        </div>
      ))}
      <span
        aria-hidden="true"
        className="absolute flex -translate-x-1/2 items-center gap-[0.6cqw] rounded-full bg-white/8 px-[1.4cqw] py-[0.55cqw] font-mono text-[1.6cqw] whitespace-nowrap text-white/85 ring-1 ring-white/15 backdrop-blur-sm @max-md:hidden"
        style={{
          left: percent(800, WIDTH),
          top: percent(LOGO_Y + LOGO_SIZE / 2 + 44, HEIGHT),
        }}
      >
        waitarr
      </span>
    </AmbientMotion>
  )
}
