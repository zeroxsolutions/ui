import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// A config of its own, not a project of `vite.config.mts`: under a project the pool has Vite bundle each
// dependency, while here workerd loads the built package's dependencies as a product's worker suite does.
export default defineConfig({
  test: {
    watch: false,
    reporters: ['default'],
    include: ['src/**/*.workers.spec.ts'],
  },
  plugins: [cloudflareTest({ miniflare: { compatibilityDate: '2026-08-20' } })],
});
