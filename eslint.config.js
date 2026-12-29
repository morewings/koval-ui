// @ts-check

import {defineConfig, globalIgnores} from 'eslint/config';
import {fixupConfigRules, fixupPluginRules} from '@eslint/compat';
import eslint from '@eslint/js';
import eslintTS from 'typescript-eslint';
import {importX} from 'eslint-plugin-import-x';
import pluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import pluginReact from 'eslint-plugin-react';
import pluginReactHooks from 'eslint-plugin-react-hooks';
import pluginReactRefresh from 'eslint-plugin-react-refresh';
// @ts-expect-error eslint-plugin-ssr-friendly does not ship TypeScript declarations
import pluginSSRFriendly from 'eslint-plugin-ssr-friendly';
import pluginStorybook from 'eslint-plugin-storybook';

export default defineConfig([
    globalIgnores(['**/*.snap', 'dist/**', 'coverage/**', 'storybook-static/**', '!.storybook']),
    eslint.configs.recommended,
    ...eslintTS.configs.recommended,
    ...eslintTS.configs.stylistic,
    ...fixupConfigRules([
        pluginReact.configs.flat.recommended,
        pluginReact.configs.flat['jsx-runtime'],
    ]),
    pluginReactHooks.configs.flat.recommended,
    {
        files: ['**/*.{js,ts,tsx,cjs,mjs}'],
        linterOptions: {
            reportUnusedDisableDirectives: 'error',
        },
        languageOptions: {
            parser: eslintTS.parser,
            parserOptions: {
                ecmaFeatures: {modules: true},
                ecmaVersion: 'latest',
                project: './tsconfig.linter.json',
            },
        },
        settings: {
            react: {
                version: 'detect',
            },
        },
        plugins: {
            'import-x': importX,
            'react-refresh': pluginReactRefresh,
            'ssr-friendly': fixupPluginRules(pluginSSRFriendly),
        },
        rules: {
            ...pluginSSRFriendly.configs.recommended.rules,
            /**
             * Allow empty arrow functions `() => {}`, while keeping other empty functions restricted
             * @see https://eslint.org/docs/latest/rules/no-empty-function#allow-arrowfunctions
             */
            '@typescript-eslint/no-empty-function': ['error', {allow: ['arrowFunctions']}],
            '@typescript-eslint/ban-ts-comment': 1,
            'no-const-assign': 'error',
            /** Restrict imports from devDependencies since they are not included in library build. peerDependencies are ok */
            'import-x/no-extraneous-dependencies': [
                'error',
                {
                    devDependencies: false,
                    peerDependencies: true,
                },
            ],
            /**
             * Enforce import order with empty lines between import group
             * @see https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/order.md
             */
            'import-x/order': [
                'error',
                {
                    groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
                    pathGroups: [
                        {
                            pattern: '@/**',
                            group: 'internal',
                        },
                    ],
                    'newlines-between': 'always',
                },
            ],
            /**
             * Disallow combined module and type imports like this `import React, {FC} from 'react'`.
             * Eslint will try to split into type and module imports instead
             * @see https://typescript-eslint.io/rules/consistent-type-imports/
             */
            '@typescript-eslint/consistent-type-imports': 'error',
            'import-x/no-cycle': 'error',
            /* Required by vite */
            'react-refresh/only-export-components': ['warn', {allowConstantExport: true}],
            '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
            /**
             * Allow unused variables with names stating with '_'
             * @see https://eslint.org/docs/latest/rules/no-unused-vars
             * @see https://typescript-eslint.io/rules/no-unused-vars/
             */
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_',
                    ignoreRestSiblings: true,
                    args: 'after-used',
                },
            ],
            /**
             * Disabled because of the bug.
             * TODO: check if it's working
             */
            'react/prop-types': 'off',
            '@typescript-eslint/no-unused-expressions': 'off',
        },
    },
    /* Allow devDependencies imports for tests, stories, env playground, and config/build files */
    {
        files: [
            '**/*.spec.*',
            '**/*.test.*',
            '**/testUtils/*.{js,jsx,ts,tsx}',
            '**/libraryAPITestCase.tsx',
            '**/mocks/**/*.{ts,tsx}',
            '**/mockActions.ts',
            '**/*.stories.*',
            '*.config.{js,ts,cjs,mjs}',
            'convertTheme.ts',
            'wrapInLayerPlugin.ts',
            '.storybook/**/*.{js,jsx,ts,tsx}',
            'src/main.tsx',
            'src/env/**/*.{ts,tsx}',
            'src/storybook-pages/**/*.{ts,tsx}',
        ],
        rules: {
            'import-x/no-extraneous-dependencies': [
                'error',
                {
                    devDependencies: true,
                    peerDependencies: true,
                },
            ],
        },
    },
    /* Disable `src/env` directory imports for library files */
    {
        files: ['src/lib/**/*.{js,jsx,ts,tsx}'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: ['@/env', '@/env/**', '**/env/**'],
                            message:
                                'Imports from src/env directory are forbidden in library files.',
                        },
                    ],
                },
            ],
        },
    },
    ...pluginStorybook.configs['flat/recommended'],
    pluginPrettierRecommended,
    {
        rules: {
            'prettier/prettier': [
                'error',
                {
                    semi: true,
                    singleQuote: true,
                    jsxSingleQuote: false,
                    trailingComma: 'es5',
                    bracketSpacing: false,
                    bracketSameLine: true,
                    arrowParens: 'avoid',
                },
            ],
        },
    },
]);
