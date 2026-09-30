// // web/eslint.config.js
// import js from '@eslint/js'
// import globals from 'globals'
// import reactHooks from 'eslint-plugin-react-hooks'
// import reactRefresh from 'eslint-plugin-react-refresh'
// import jsxA11y from 'eslint-plugin-jsx-a11y'
// import tseslint from 'typescript-eslint'
// import { defineConfig, globalIgnores } from 'eslint/config'

// export default defineConfig([
//   globalIgnores(['dist', 'coverage']),
//   {
//     files: ['**/*.{ts,tsx}'],
//     extends: [
//       js.configs.recommended,
//       tseslint.configs.strictTypeChecked,
//       tseslint.configs.stylisticTypeChecked,
//       reactHooks.configs.flat.recommended,
//       reactRefresh.configs.vite,
//       jsxA11y.flatConfigs.recommended,
//     ],
//     languageOptions: {
//       ecmaVersion: 2023,
//       globals: globals.browser,
//       parserOptions: {
//         // "Project Service": resuelve solo cuál tsconfig (app/node) le toca a cada
//         // archivo, soportando el tsconfig.json "solution style" (solo referencias)
//         // sin tener que listar tsconfig.app.json/tsconfig.node.json a mano.
//         //
//         // allowDefaultProject: SOLO vitest.config.ts — vive en la raíz de `web/`
//         // y ningún tsconfig lo incluye en su `include`. OJO: no usar un glob
//         // como '*.config.ts' acá — eso matchea también vite.config.ts, que YA
//         // está cubierto por tsconfig.node.json, y el doble match revienta con
//         // "was included by allowDefaultProject but also was found in the
//         // project service".
//         projectService: {
//           allowDefaultProject: ['vitest.config.ts'],
//         },
//         tsconfigRootDir: import.meta.dirname,
//       },
//     },
//     rules: {
//       '@typescript-eslint/no-unused-vars': [
//         'error',
//         { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
//       ],
//       '@typescript-eslint/consistent-type-imports': [
//         'warn',
//         { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
//       ],
//       '@typescript-eslint/no-import-type-side-effects': 'error',
//       '@typescript-eslint/explicit-function-return-type': 'off',
//       '@typescript-eslint/no-misused-promises': [
//         'error',
//         { checksVoidReturn: { attributes: false } },
//       ],
//       // Paridad con el backend: permite los casos comunes y seguros en
//       // template strings (contadores de caracteres, ids numéricos, etc.);
//       // sigue marcando lo realmente riesgoso (objetos, arrays, `any`).
//       '@typescript-eslint/restrict-template-expressions': [
//         'error',
//         { allowNumber: true, allowBoolean: true, allowNullish: true },
//       ],
//       'no-console': ['warn', { allow: ['warn', 'error'] }],
//     },
//   },
//   {
//     files: ['**/*.test.{ts,tsx}'],
//     rules: {
//       '@typescript-eslint/no-unsafe-assignment': 'off',
//       '@typescript-eslint/no-non-null-assertion': 'off',
//     },
//   },
// ])

// web/eslint.config.js
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
      parserOptions: {
        // "Project Service": resuelve solo cuál tsconfig (app/node) le toca a cada
        // archivo, soportando el tsconfig.json "solution style" (solo referencias)
        // sin tener que listar tsconfig.app.json/tsconfig.node.json a mano.
        //
        // allowDefaultProject: SOLO vitest.config.ts — vive en la raíz de `web/`
        // y ningún tsconfig lo incluye en su `include`. OJO: no usar un glob
        // como '*.config.ts' acá — eso matchea también vite.config.ts, que YA
        // está cubierto por tsconfig.node.json, y el doble match revienta con
        // "was included by allowDefaultProject but also was found in the
        // project service".
        projectService: {
          allowDefaultProject: ['vitest.config.ts'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'warn',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      // Permite el patrón `onClick={() => void algo()}` en arrow shorthand —
      // es la forma idiomática de marcar una promesa como intencionalmente
      // no esperada dentro de un handler JSX, no algo que haya que envolver
      // en llaves cada vez.
      '@typescript-eslint/no-confusing-void-expression': [
        'error',
        { ignoreArrowShorthand: true },
      ],
      // Paridad con el backend: permite los casos comunes y seguros en
      // template strings (contadores de caracteres, ids numéricos, etc.);
      // sigue marcando lo realmente riesgoso (objetos, arrays, `any`).
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true, allowNullish: true },
      ],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
])