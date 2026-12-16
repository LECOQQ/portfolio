import { defineConfig, globalIgnores } from 'eslint/config'
import js from '@eslint/js'
import nextVitals from 'eslint-config-next/core-web-vitals'

const eslintConfig = defineConfig([
  globalIgnores([
    '**/node_modules/**',
    '**/.next/**',
    '**/out/**',
    '**/build/**',
    'next-env.d.ts',
    // Local folders of coding agents, never tracked
    '.claude/**',
    '.codex/**',
    '.opencode/**',
  ]),
  js.configs.recommended,
  ...nextVitals,
  {
    // The public export the CI replays the suite in has no `.git`.
    files: ['tests/**/*.{ts,tsx,js,jsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[arguments.0.value=/^git(\\s|$)/]:not(:has(Property[key.name='cwd']))",
          message:
            'A test must not run git on the repository: the public export has no .git. Read the file system, or pass the cwd of a temporary repository the test created.',
        },
        {
          selector:
            "CallExpression[arguments.0.value='git'][arguments.1.elements.0.value='ls-files']",
          message:
            'git ls-files reads the repository, which the public export lacks. List the files with listFiles (tests/unit/support/source-tree.ts).',
        },
      ],
    },
  },
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    rules: {
      'no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'next/font/google',
              message:
                'next/font/google downloads the fonts at build time. Serve a local file with next/font/local (see ui/fonts).',
            },
          ],
        },
      ],
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/display-name': 'off',
    },
  },
])

export default eslintConfig
