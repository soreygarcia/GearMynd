import { defineConfig } from 'vitest/config';

// Relative base: works at https://<user>.github.io/<repo>/ and anywhere else.
export default defineConfig({ base: './', test: { include: ['src/**/*.test.ts'] } });
