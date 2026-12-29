// api/vitest.config.ts
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        globals: true,
        // Sin esto Vitest también ejecuta las pruebas compiladas de dist/ (las duplicaba)
        exclude: [...configDefaults.exclude, 'dist/**', 'test/integration/**'],
        // Espeja el alias `#*` que ya usas en tsconfig.json / package.json
        // "imports" — sin esto, Vitest no resolvería tus imports #shared/...
        alias: {
            '#shared': new URL('./src/shared', import.meta.url).pathname,
            '#modules': new URL('./src/modules', import.meta.url).pathname,
            '#generated': new URL('./src/generated', import.meta.url).pathname,
        },
        coverage: {
            provider: 'v8',
            reporter: ['text', 'html'],
            exclude: ['**/*.config.ts', 'src/generated/**', 'src/server.ts', 'dist/**'],
        },
    },
});
