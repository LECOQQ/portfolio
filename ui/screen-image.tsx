import responsiveImageLoader from '@/lib/responsive-image-loader'

type ScreenImageProps = {
  src: string
  alt: string
  width: number
  height: number
  sizes: string
  className?: string
}

/**
 * The capture of an application, whose small text needs every pixel: the
 * widest responsive variant up to its width, the file itself above it. The
 * file is thus served as it is, and held to the byte budget of a variant.
 */
export function ScreenImage({
  src,
  alt,
  width,
  height,
  sizes,
  className,
}: ScreenImageProps) {
  return (
    // The loader stops at the variants of the build, under this width.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={responsiveImageLoader({ src, width: 960 })}
      srcSet={`${responsiveImageLoader({ src, width: 960 })} 960w, ${src} ${width}w`}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      className={className}
    />
  )
}
