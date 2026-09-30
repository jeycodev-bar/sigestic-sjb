// web/vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: [], // se agregará './src/test/setup.ts' cuando testeemos componentes
        coverage: {
            provider: 'v8',
            reporter: ['text', 'html'],
        },
    },
});