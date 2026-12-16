import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import path from 'path'
import { remarkPlugins, rehypePlugins } from './mdx.config'

export default defineConfig({
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins,
        rehypePlugins,
        providerImportSource: path.resolve(__dirname, 'mdx-components.tsx'),
      }),
    },
    react(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
  test: {
    globals: true,
    passWithNoTests: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          testTimeout: 10_000,
          setupFiles: ['./vitest.setup.ts'],
          include: ['tests/**/*.{test,spec}.{tsx,jsx}'],
        },
      },
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          // Some tests run git or rsync or load ESLint, which is slow when cold on a shared machine.
          testTimeout: 30_000,
          setupFiles: ['./vitest.setup.ts'],
          include: ['tests/**/*.{test,spec}.{ts,js}'],
          // Playwright runs tests/e2e/ against a real browser: make e2e.
          exclude: [...configDefaults.exclude, 'tests/e2e/**'],
        },
      },
    ],
  },
})
