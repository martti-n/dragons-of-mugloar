import { defineConfig } from 'eslint/config'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import prettier from 'eslint-config-prettier'
import stylistic from '@stylistic/eslint-plugin'

export default defineConfig(
  { ignores: ['**/dist/**'] },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  vue.configs['flat/recommended'],
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: ['.vue'],
      },
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
    // TypeScript already reports undefined names; typescript-eslint turns this off for .ts but not .vue.
    rules: { 'no-undef': 'off' },
  },
  // Fastify awaits the promise an async plugin returns, so an async plugin without `await` is the documented form.
  {
    files: ['server/src/plugins/**', 'server/src/routes/**'],
    rules: { '@typescript-eslint/require-await': 'off' },
  },
  // Plain JS config files are not part of any tsconfig, so they get no type information.
  { files: ['**/*.js'], extends: [tseslint.configs.disableTypeChecked] },
  prettier,
  {
    plugins: { '@stylistic': stylistic },
    rules: {
      eqeqeq: ['error', 'always'],
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: ['block-like', 'return'] },
        {
          blankLine: 'always',
          prev: ['block-like', 'multiline-expression', 'const', 'let'],
          next: '*',
        },
        { blankLine: 'any', prev: ['const', 'let'], next: ['const', 'let'] },
        { blankLine: 'always', prev: ['multiline-const', 'multiline-let'], next: '*' },
      ],
    },
  },
)
