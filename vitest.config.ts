import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {defineConfig} from 'vitest/config';
import {playwright} from '@vitest/browser-playwright';
import react from '@vitejs/plugin-react';
import {kitchen} from 'alias-kitchen';
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin';
import svgr from 'vite-plugin-svgr';
import postcssPresetEnv from 'postcss-preset-env';

import {wrapInLayerPlugin} from './wrapInLayerPlugin';

const dirname =
    typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
    css: {
        modules: {
            localsConvention: 'camelCase',
        },
        postcss: {
            plugins: [
                postcssPresetEnv({
                    stage: 1,
                    features: {
                        'cascade-layers': false,
                        'all-property': false,
                    },
                }),
                wrapInLayerPlugin(),
            ],
        },
    },
    plugins: [
        svgr({
            svgrOptions: {
                typescript: true,
            },
            oxcOptions: {
                lang: 'tsx',
            },
            include: '**/*.svg?react',
        }),
        react(),
    ],
    resolve: {
        alias: kitchen({
            recipe: 'vite',
        }),
    },
    optimizeDeps: {
        include: [
            '@floating-ui/react-dom',
            '@tanstack/react-table',
            '@tanstack/react-virtual',
            'awesome-debounce-promise',
            'classnames',
            'css-vars-hook',
            'react-dom/client',
            'storybook/test',
            'use-debounce',
            'vitest-browser-react',
        ],
    },
    test: {
        passWithNoTests: true,
        coverage: {
            provider: 'v8',
            include: ['src/lib/**/*.{ts,tsx}', 'src/internal/**/*.{ts,tsx}'],
            exclude: [
                '**/*.d.ts',
                '**/index.{ts,tsx}',
                '**/*.stories.{ts,tsx}',
                '**/*.test.{ts,tsx}',
                '**/mocks/**',
                '**/demoComponents/**',
                'src/internal/testUtils/**',
                'src/internal/LibraryAPI/libraryAPITestCase.tsx',
                'src/internal/inputs/storybook/**',
                'src/internal/locale/localeControl.ts',
                'src/internal/Actions/mockActions.ts',
                'src/internal/inputs/validatorMocks.ts',
            ],
            reporter: ['text', 'json-summary', 'json', 'html'],
            reportOnFailure: true,
        },
        browser: {
            screenshotFailures: false,
            headless: true,
            enabled: true,
            provider: playwright({
                launchOptions: {
                    channel: 'chromium',
                },
            }),
            // https://vitest.dev/guide/browser/playwright
            instances: [
                {
                    browser: 'chromium',
                },
            ],
        },
        projects: [
            {
                extends: true,
                test: {
                    name: 'unit',
                    globals: true,
                    setupFiles: ['./src/internal/testUtils/setupVitest.tsx'],
                },
            },
            {
                extends: true,
                optimizeDeps: {
                    include: ['unique-names-generator'],
                },
                plugins: [
                    // The plugin will run tests for the stories defined in your Storybook config
                    // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
                    storybookTest({
                        configDir: path.join(dirname, '.storybook'),
                        storybookScript: 'pnpm run start:docs',
                    }),
                ],
                test: {
                    name: 'storybook',
                },
            },
        ],
    },
});
