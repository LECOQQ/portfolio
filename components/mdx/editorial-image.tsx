import Image from 'next/image'

type EditorialImageProps = {
  src: string
  alt: string
  description: string
  width: number
  height: number
}

/**
 * Optimized editorial figure that breaks out to the right on wide screens.
 * Half of its width remains in the reading column so following prose can wrap
 * alongside it; smaller viewports center it at its own width, a portrait no
 * taller than 36rem. The caption wraps to the image's width.
 */
export function EditorialImage({
  src,
  alt,
  description,
  width,
  height,
}: EditorialImageProps) {
  return (
    <figure className="not-prose mx-auto my-7 w-fit max-w-full xl:float-right xl:clear-right xl:my-2 xl:mr-[-14rem] xl:mb-6 xl:ml-7 xl:w-[28rem]">
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(min-width: 1280px) 448px, (min-width: 640px) 66ch, calc(100vw - 3rem)"
        className="h-auto max-h-[36rem] w-auto rounded-xl border border-white/7 object-cover xl:max-h-none xl:w-full"
      />
      <figcaption className="text-site-foreground/40 mt-2 text-center font-mono text-xs leading-relaxed text-balance contain-inline-size">
        {description}
      </figcaption>
    </figure>
  )
}
