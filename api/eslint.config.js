// api/eslint.config.js
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
    globalIgnores([
        'dist',
        'src/generated', // cliente Prisma generado — no lintear
        'uploads',
        'coverage',
    ]),
    {
        // Acotar a .ts es lo que evita que este mismo eslint.config.js (un .js)
        // termine pasando por el parser type-aware de TypeScript.
        files: ['**/*.ts'],
        extends: [
            js.configs.recommended,
            tseslint.configs.strictTypeChecked,
            tseslint.configs.stylisticTypeChecked,
        ],
        languageOptions: {
            ecmaVersion: 2023,
            sourceType: 'module',
            globals: {
                ...globals.node,
            },
            parserOptions: {
                // "Project Service": además de resolver el tsconfig.json automáticamente,
                // permite lintear archivos fuera de su include (prisma.config.ts y
                // prisma/seed.ts viven fuera de "src").
                projectService: {
                    // allowDefaultProject: ['*.config.ts', 'prisma/seed.ts'],
                    allowDefaultProject: ['*.config.ts'],
                },
                tsconfigRootDir: import.meta.dirname,
            },
        },
        rules: {
            // TS ya cubre variables/tipos no declarados — evita falsos positivos
            'no-undef': 'off',

            '@typescript-eslint/no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
            ],

            // Enterprise: manejo explícito de promesas (crítico en middlewares/controllers Express)
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/no-misused-promises': [
                'error',
                { checksVoidReturn: { attributes: false } },
            ],

            '@typescript-eslint/consistent-type-imports': [
                'warn',
                { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
            ],
            // Requerido junto a "verbatimModuleSyntax": true en tsconfig
            '@typescript-eslint/no-import-type-side-effects': 'error',

            '@typescript-eslint/explicit-function-return-type': 'off',

            'no-console': ['warn', { allow: ['warn', 'error'] }],

            // ── Ajustes tras la primera pasada de lint sobre el código existente ──

            // Patrón intencional: controllers/services como clases de solo métodos
            // estáticos (agrupar funciones relacionadas, sin estado de instancia).
            // No es el "utility class" anti-pattern que esta regla busca evitar.
            '@typescript-eslint/no-extraneous-class': 'off',

            // ignoreStatic:true elimina los falsos positivos en métodos estáticos
            // (no dependen de `this` de instancia, no hay riesgo real de perderlo).
            // Si en algún punto pasas un método de INSTANCIA como callback sin bind
            // (ej. router.get('/', instancia.metodo)), esto SÍ lo seguirá marcando
            // — y ahí sí hay riesgo real de un `this` undefined en runtime.
            '@typescript-eslint/unbound-method': ['error', { ignoreStatic: true }],

            // Pendiente de identificar la API concreta deprecada antes de decidir
            // error/warn definitivo — probablemente una sola función repetida.
            '@typescript-eslint/no-deprecated': 'warn',

            // Seguridad de tipos real, pero bajarlo de 33 a 0 de golpe implica
            // refactor amplio (optional chaining / type guards). Queda visible,
            // no bloqueante, mientras se limpia de forma incremental.
            '@typescript-eslint/no-non-null-assertion': 'warn',

            // Permite los casos comunes y seguros en template strings de logs y
            // mensajes de error (number/boolean/null/undefined); sigue marcando
            // lo realmente riesgoso (objetos, arrays, `any`).
            '@typescript-eslint/restrict-template-expressions': [
                'warn',
                { allowNumber: true, allowBoolean: true, allowNullish: true },
            ],

            // Muy común en callbacks de Express que no retornan nada explícitamente
            '@typescript-eslint/no-confusing-void-expression': [
                'warn',
                { ignoreArrowShorthand: true },
            ],
        },
    },

    // Reglas más permisivas en archivos de test
    {
        files: ['**/*.test.ts'],
        rules: {
            '@typescript-eslint/no-unsafe-assignment': 'off',
            '@typescript-eslint/no-non-null-assertion': 'off',
            '@typescript-eslint/no-floating-promises': 'off',
        },
    },

    // Script de fixtures/demo: los const de áreas/activos existen para
    // encadenar relaciones y documentar el organigrama completo, aunque
    // secciones enteras (mantenimientos/traslados/tickets/notificaciones)
    // estén comentadas temporalmente — no aplica la misma exigencia de
    // "todo lo declarado se usa" que en código de aplicación. El feedback
    // por consola es además el propósito de un script de seed, no un
    // descuido de logging en producción.
    {
        files: ['prisma/seed.ts'],
        rules: {
            '@typescript-eslint/no-unused-vars': 'off',
            'no-console': 'off',
        },
    },

    // logger.util.ts es el único archivo de la app con permiso para llamar a
    // console.* directo — es la implementación del logger; todo lo demás debe
    // importar crearLogger() en vez de tocar console.
    {
        files: ['src/shared/utils/logger.util.ts'],
        rules: {
            'no-console': 'off',
        },
    },
]);