import { getImageProps } from 'next/image'
import type { ComponentPropsWithoutRef } from 'react'

type MdxImageProps = ComponentPropsWithoutRef<'img'>

/** The image fills the prose column (65ch), inside the page padding. */
const MDX_IMAGE_SIZES = '(min-width: 640px) 66ch, calc(100vw - 3rem)'

/**
 * Image primitive for MDX content, served through the responsive variants the
 * custom loader maps. `getImageProps` gives a plain <img> with its srcset,
 * without shipping the next/image runtime. A markdown image carries no
 * dimensions: only the ones the author wrote are kept on the element.
 */
export function MdxImage({
  alt,
  src,
  className,
  width,
  height,
  ...props
}: MdxImageProps) {
  const { props: image } = getImageProps({
    src: String(src),
    alt: alt ?? '',
    width: Number(width) || 768,
    height: Number(height) || 432,
    sizes: MDX_IMAGE_SIZES,
    loading: 'lazy',
    className:
      `my-6 w-full rounded-2xl border border-white/7 ${className ?? ''}`.trim(),
    ...props,
  })

  return (
    // `getImageProps` already built the srcset, and `alt` travels in `image`.
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img {...image} width={width} height={height} />
  )
}
