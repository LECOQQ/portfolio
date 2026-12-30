import { ScreenImage } from '@/ui/screen-image'

type ScreenFigureProps = {
  src: string
  alt: string
  description: string
  width: number
  height: number
}

/** The screen of an application in an article, wider than the text so that
 * its own text can be read. */
export function ScreenFigure({ description, ...image }: ScreenFigureProps) {
  return (
    <figure className="not-prose my-10 lg:-mx-14">
      <ScreenImage
        {...image}
        sizes="(min-width: 1024px) 50rem, calc(100vw - 3rem)"
        className="h-auto w-full rounded-2xl"
      />
      <figcaption className="text-site-foreground/40 mt-3 text-center font-mono text-xs leading-relaxed text-balance">
        {description}
      </figcaption>
    </figure>
  )
}
