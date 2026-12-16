import Image from 'next/image'
import { getCoverObjectPosition } from '@/features/blog/application/cover'
import type { CoverFocus } from '@/lib/content-frontmatter'

type ProjectCoverProps = {
  src: string
  alt: string
  focus?: CoverFocus | undefined
  backdropSrc?: string | undefined
  sizes: string
  priority?: boolean
}

/** Proportional padding (`%`) so the inset reads right on every card size. */
const INSET_CLASSNAME = 'p-[8%]'

const FRAME_CLASSNAME =
  'rounded-lg border border-white/15 shadow-[0_10px_24px_rgb(0_0_0/0.45)]'

/**
 * Fills its parent (which owns the aspect ratio/height) with a project's
 * cover - either edge-to-edge, or floating inset over a decorative
 * `backdropSrc`, framed with a border and shadow. Shared by every card
 * surface (catalogue grid, spotlight, home) so they stay in sync.
 */
export function ProjectCover({
  src,
  alt,
  focus,
  backdropSrc,
  sizes,
  priority = false,
}: ProjectCoverProps) {
  if (!backdropSrc) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        className="object-cover"
        style={{ objectPosition: getCoverObjectPosition(focus) }}
        sizes={sizes}
      />
    )
  }

  return (
    <>
      <Image
        src={backdropSrc}
        alt=""
        aria-hidden="true"
        fill
        className="object-cover"
        sizes={sizes}
      />
      <div
        className={`absolute inset-0 flex items-center justify-center ${INSET_CLASSNAME}`}
      >
        <div
          className={`relative aspect-video w-full max-w-full overflow-hidden ${FRAME_CLASSNAME}`}
        >
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            className="object-cover"
            style={{ objectPosition: getCoverObjectPosition(focus) }}
            sizes={sizes}
          />
        </div>
      </div>
    </>
  )
}
