import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(root, 'src'),
      '@payload-config': path.resolve(root, 'src/payload.config.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      reportsDirectory: 'coverage',
      include: [
        'src/lib/community-model.ts',
        'src/lib/make-site-settings.ts',
        'src/lib/make-custom-code.tsx',
        'src/lib/app-auth.ts',
        'src/app/(frontend)/api/community/route.ts',
        'src/collections/**/*.ts',
      ],
      exclude: ['src/payload-types.ts'],
      thresholds: {
        statements: 95,
        branches: 90,
        functions: 95,
        lines: 95,
      },
    },
  },
})
