import type { NextConfig } from 'next'
import createMDX from '@next/mdx'
import { remarkPluginSpecifiers, rehypePluginSpecifiers } from './mdx.config'
import { responsiveImageConfig } from './config/responsive-images.mjs'

// Files named page.dev.tsx (the UI state gallery) are routes under next dev
// only: the static export never sees them.
const isDevelopment = process.env.NODE_ENV === 'development'

const nextConfig: NextConfig = {
  pageExtensions: isDevelopment
    ? ['dev.tsx', 'tsx', 'ts', 'jsx', 'js']
    : ['tsx', 'ts', 'jsx', 'js'],
  devIndicators: false,
  // Keeps next dev from writing agent instructions into the repository.
  agentRules: false,
  output: 'export',
  trailingSlash: true,
  images: {
    loader: 'custom',
    loaderFile: './lib/responsive-image-loader.ts',
    deviceSizes: responsiveImageConfig.deviceSizes,
    imageSizes: responsiveImageConfig.imageSizes,
  },
  experimental: {
    agentUpgrade: false,
    globalNotFound: true,
  },
}

// Plugins are declared as module-specifier strings (not function
// references) because Turbopack requires JSON-serializable loader options.
// See mdx.config.ts for the full rationale.
const withMDX = createMDX({
  options: {
    remarkPlugins: remarkPluginSpecifiers,
    rehypePlugins: rehypePluginSpecifiers,
  },
})

export default withMDX(nextConfig)
