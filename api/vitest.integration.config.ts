// Pruebas contra PostgreSQL y Redis reales. Requiere una base cuyo nombre termine en _test.
import { defineConfig } from 'vitest/config';
import base from './vitest.config.js';

export default defineConfig({
    test: {
        environment: 'node',
        globals: true,
        alias: base.test?.alias ?? {},
        include: ['test/integration/**/*.int.test.ts'],
        fileParallelism: false,
        testTimeout: 20_000,
    },
});
